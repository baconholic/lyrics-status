# LyricsStatus V3 — playerctl fork (no Spotify Premium needed)

This is a fork of [OvalQuilter/lyrics-status](https://github.com/OvalQuilter/lyrics-status) (v3) for **Linux**.

LyricsStatus changes your Discord custom status to the lyrics of the song you're playing on Spotify. Upstream v3 reads what you're playing through the Spotify Web API, which now needs a Spotify **Premium** developer app. This fork reads it from the **Spotify desktop app** through `playerctl` (MPRIS) instead, so it works on **Spotify Free** and needs no Spotify developer app at all.

The patched code is on the **`mpris-patch`** branch.

## What changed

- **Playback source:** the current song, artist, position and play/pause state now come from `playerctl -p spotify metadata` instead of `https://api.spotify.com/v1/me/player`.
- **No Spotify credentials needed:** leave the Spotify client ID, client secret and redirect URI empty.
- **Fallback kept:** if a Spotify refresh token *is* configured (you authorised a Spotify app in the panel), the original Web API path is used instead, exactly as upstream.
- **Everything else is unchanged:** the lyrics sources (LrcLib, NetEase, QQ Music, Spotify), the timing and autooffset logic, the settings panel and the way the Discord status is set.

## Setup (Linux)

Tested on CachyOS / Arch with KDE Plasma (Wayland). Other distros work too; install the same packages with your package manager.

1. **Install the requirements:**
   ```sh
   sudo pacman -S --needed nodejs npm git playerctl spotify-launcher
   ```
   Skip `spotify-launcher` if you already have the Spotify desktop app (e.g. the Flatpak). The **browser web player won't work**: it has to be the desktop app.

2. **Download this fork and install its dependencies:**
   ```sh
   git clone --branch mpris-patch https://github.com/baconholic/lyrics-status
   cd lyrics-status
   npm install
   ```

3. **Check that playerctl can see Spotify.** Play a song in the Spotify desktop app, then run:
   ```sh
   playerctl -p spotify metadata title
   ```
   It should print the song name.

4. **Start LyricsStatus:**
   ```sh
   npm run start
   ```
   Keep this terminal open while you listen. Press `Ctrl+C` to stop; your status clears by itself about a minute later.

5. **Configure it** at http://localhost:8999 using the table below.

### What to put in the settings panel

| Setting | Value |
| --- | --- |
| Discord token | Your Discord user token (see below). Paste it, click away from the box, then click **Check**. |
| Spotify client ID | **Leave empty** |
| Spotify client secret | **Leave empty** |
| Redirect URI | **Leave empty** |
| Authorize Spotify | **Don't click it.** Authorising switches the app back to the Web API (Premium) path. |
| Use external auth server | **Leave unticked** |
| Status preview / Timing | Optional; the defaults are fine |
| Enable automatic update checks | **Untick this.** The built-in updater downloads upstream v3 and overwrites this fork's patch. Update with git instead (see below). |

**Getting your Discord token:** open https://discord.com/app in your browser, press F12 and go to the **Network** tab. Filter by `api`, click any request, and copy the **Authorization** value from **Request Headers**. Anyone with this token has full access to your account: never share it or post a screenshot of it. Changing your Discord password resets it.

Your token and settings are saved locally in `settings.json`. That file is listed in `.gitignore` and is never committed.

### Updating

```sh
git pull                  # get this fork's latest changes
git fetch https://github.com/OvalQuilter/lyrics-status v3
git rebase FETCH_HEAD     # optional: pull in upstream v3 changes under the patch
npm install
```

## Code changes in detail

The only file changed is **`dist/PlaybackStateUpdater.js`** (the compiled JavaScript that `npm run start` runs).

- **New `readMpris()` helper:** runs `playerctl -p spotify metadata --format ...` via `child_process.execFile` with a 3-second timeout and parses one line containing status, position, track ID, title, artist and length. playerctl reports times in microseconds, so they're converted to milliseconds. Only the first artist is used, matching upstream. If playerctl isn't installed, a single hint is printed (`sudo pacman -S playerctl`). If Spotify isn't running or nothing is playing, it returns nothing and LyricsStatus treats playback as paused.
- **`update()` simplified:** it now gets a normalised `{ isPlaying, progressMs, id, name, artist, durationMs }` object from either `readMpris()` or the Web API, then runs the same logic as upstream: update progress, detect song changes by track ID, strip `(…)` from titles, fetch lyrics and re-check for stale lyrics.
- **New `readWebApi()` method:** the original Spotify Web API request, including token refresh and external-auth-server handling, moved into its own method. It's only used when `Settings.credentials.refreshToken` is set.
- **Plain async/await:** the TypeScript compiler's `__awaiter`/generator boilerplate was replaced with native `async`/`await` (Node 17+ is already required).

**Note:** `src/PlaybackStateUpdater.ts` has not been updated. If you rebuild `dist/` from the TypeScript source with `tsc`, the patch is lost; re-apply it or port it to the `.ts` file first.

---

# Original README (upstream)

The rest of this file is upstream's README, kept for reference. Upstream's setup steps mention Spotify cookies and the Spotify Web API; with this fork, follow the setup above instead.


## What is it?

LyricsStatus is a tool that changes your Discord status to lyrics of songs you listen to on Spotify!

It is written in TypeScript and runs on Node.js.

## Precautions

Before you proceed to [Setup](#Setup) please read those precautions.

This tool is provided "AS IS" and doesn't have any warranty that it will work on your machine.

I, creator of the LyricsStatus, am not responsible for any consequences that LyricsStatus can lead to.

By using it, you agree with the statements above.

## Setup

### Node.js

Firstly, you need to [download](https://nodejs.org/en) Node.js.

LyricsStatus needs version 17.x.x or higher.

### Downloading LyricsStatus

You can download it using Git or going to [Releases](https://github.com/OvalQuilter/lyrics-status/releases) and downloading source code archive. Then unpack it to the place you want.

For Git, use this command:

```
git clone --single-branch --branch v3 https://github.com/OvalQuilter/lyrics-status
```

### Locating to LyricsStatus

#### Windows & Linux

Copy the path to the LyricsStatus folder, often found on top of your File Explorer (`C:\Users\your_profile_name\path\to\LyricsStatus` or `/usr/name/path/to/LyricsStatus` for example).

For Windows, press `Win + R` and type `cmd`, then press `Run`.

For Linux, you need to manually open Terminal from your start menu.

In the opened window type `cd paste_path_you_copied` and press `Enter`.

### Installing modules

Now, you need to install modules. In the command prompt, run the following command:

```
npm install
```

Then wait for modules to install.

### Running and configuring

Run `npm run start` to start LyricsStatus.

Now you need to configure it. Open `localhost:8999` in your browser, you should see a menu with various settings.

First, you need to get your Discord token. [Here's](https://www.youtube.com/watch?v=LnBnm_tZlyU) a nice video on how to do it.

After getting your token you need to paste it, head back to the menu and paste it in the `Token` input field. Remove quotes if there are any.

Second, you need to get your Spotify cookies. Open [Spotify](https://open.spotify.com/) in your browser, then press `F12` or `Ctrl + Alt + I`, depending on your browser.

Head to the `Network` tab or similar, you should see something like this:

![Network Tab](res/network_tab.png)

Now reload the page, wait for it to load, and search for something like `open.spotify.com` (often it's appear on top):

![Request](res/request.png)

Click on it, in the opened window search for `Cookie:`, it's your cookies. Copy and paste them in `Cookie` input field in the menu.

Start some song in Spotify, if it has lyrics, you should see current lyrics in your command prompt as well as in your Discord status.

### Troubleshooting

#### Windows

Try running command line with administrator privileges or disabling your firewall.

#### Linux

Try running Terminal from `su` user.

