"use strict";
// Patched: reads what's playing from the Spotify desktop app over MPRIS (playerctl),
// so no Spotify Web API / Premium is needed. Falls back to the Web API only if a
// Spotify refresh token has been set up in the panel.
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlaybackStateUpdater = void 0;
const { execFile } = require("node:child_process");
const SpotifyService_1 = require("./SpotifyService");
const Settings_1 = require("./Settings");
const ExternalAuthServerAPI_1 = require("./ExternalAuthServerAPI");

const SEP = "\u001f";
const FORMAT = ["{{status}}", "{{position}}", "{{mpris:trackid}}", "{{title}}", "{{artist}}", "{{mpris:length}}"].join(SEP);

function readMpris() {
    return new Promise((resolve) => {
        execFile("playerctl", ["-p", "spotify", "metadata", "--format", FORMAT], { timeout: 3000 }, (err, stdout) => {
            if (err) {
                if (err.code === "ENOENT" && !readMpris.warned) {
                    readMpris.warned = true;
                    console.error("playerctl is not installed. Run: sudo pacman -S playerctl");
                }
                return resolve(null);
            }
            const [status, position, trackId, title, artist, length] = stdout.trim().split(SEP);
            if (!title) return resolve(null);
            resolve({
                isPlaying: status === "Playing",
                progressMs: Math.round((Number(position) || 0) / 1000),
                id: trackId || (title + artist),
                name: title,
                artist: (artist || "").split(",")[0].trim(),
                durationMs: Math.round((Number(length) || 0) / 1000)
            });
        });
    });
}

class PlaybackStateUpdater {
    constructor(playbackState, lyricsFetcher) {
        this.playbackState = playbackState;
        this.lyricsFetcher = lyricsFetcher;
    }

    async update() {
        const start = Date.now();
        const track = Settings_1.Settings.credentials.refreshToken ? await this.readWebApi() : await readMpris();
        const ps = this.playbackState;

        if (!track) {
            ps.isPlaying = false;
            return;
        }

        ps.songProgress = track.progressMs + (Date.now() - start);
        ps.isPlaying = track.isPlaying;

        if (ps.songId !== track.id) {
            ps.songName = track.name.replace(/ \(.+\)/, "");
            ps.songAuthor = track.artist;
            ps.oldSongId = ps.songId;
            ps.songId = track.id;
            ps.songDuration = track.durationMs;
            ps.lyrics = await this.lyricsFetcher.fetchLyrics(ps.songName, ps.songAuthor);
            ps.currentLine = null;
            ps.hasLyrics = !!ps.lyrics;
        }
        if (this.lyricsFetcher.lastFetchedFor !== (ps.songName + ps.songAuthor)) {
            ps.lyrics = await this.lyricsFetcher.fetchLyrics(ps.songName, ps.songAuthor);
        }
    }

    async readWebApi() {
        const request = await fetch("https://api.spotify.com/v1/me/player", {
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + SpotifyService_1.SpotifyService.token
            }
        });
        if (request.status === 401 || request.status === 400) {
            if (Settings_1.Settings.credentials.useExternalAuthServer) {
                SpotifyService_1.SpotifyService.token = (await ExternalAuthServerAPI_1.ExternalAuthServerAPI.getToken()) || "";
            } else {
                await SpotifyService_1.SpotifyService.refresh();
            }
            return null;
        }
        if (request.status !== 200) return null;
        const json = await request.json();
        if (!json.item) return null;
        return {
            isPlaying: json.is_playing,
            progressMs: json.progress_ms,
            id: json.item.id,
            name: json.item.name,
            artist: json.item.artists[0].name,
            durationMs: json.item.duration_ms
        };
    }
}
exports.PlaybackStateUpdater = PlaybackStateUpdater;
