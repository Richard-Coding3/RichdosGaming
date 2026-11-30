# Richdos Gaming Website - How To Run

For a Raspberry Pi 3 with a monitor, see [the Raspberry Pi setup guide](./RASPBERRY-PI.md).

## Languages

The language selector provides partial offline translations. Spanish and French
cover common homepage controls and parts of both arcade galleries; Chinese and Hindi cover some navigation. Other
listed languages are not translated yet, and untranslated text stays in English.
Embedded third-party games control their own language. No text is sent to a
translation service.

## Finding games

On the homepage, use **Find a game** or the game finder near the top to search
by name. Choose **Show all games** to browse the full list and **Clear search**
to start again. Genre links are below the featured games.

The player and music controls appear after the page content instead of
covering it. Ocean Rescue, Sky Hop, Minecraft Parkour, Minecraft Skyblock,
Mine Crafter Survival and Stealth Heist scale their playfields to the available
width; keyboard-based games still need a keyboard.
The numbered page links and quick links also appear after the content, wrap on
small screens, and no longer float over controls.

## Account and email limitations

On a Netlify site with Identity enabled, the Account page also has a separate
online account form. It supports email sign-in, signup (when enabled),
invitations, and password recovery through Netlify Identity. Confirmation and
recovery links return to the site and are handled on the Account page. Online
accounts do not currently synchronize game profiles or grant owner/admin
permissions in the local game. The Account page's online owner tool lists up to
100 Identity users via a Netlify Function that checks the Owner role server-side.
The online staff panel on the Account page explains when sign-in is required,
and shows controls for the signed-in online role. It checks Identity roles on the server: Owner, Admin and
Moderator can view up to 100 registered accounts and review staff requests; only Owner and
Admin receive email addresses. Helper and Judge can submit requests for staff
review but cannot view the user list or other requests. Requests are stored in
Netlify Blobs, not emailed; reviewers must open the panel. Do not include
passwords or sensitive details. The newest 100 requests are displayed.
Assign roles in the Netlify Identity dashboard. Role changes take effect on the
target's next login or token refresh.
The leaderboard includes all game roles and shows shiny game-role badges. These
roles come from local or LAN profiles and are not verified Identity roles. Online
Identity accounts are not linked to game profiles or leaderboard entries.
When an online Owner is signed in, the Account page shows the Owner crown in
the profile preview. This is only an online account display; it does not change
the local game avatar or grant game privileges. Signing out restores the local
avatar in the preview.
Existing local owner operations remain disabled until separately implemented and
authorized on the server. Identity and this function are not available on the
LAN server or GitHub Pages without a Netlify backend.

The current profile and email-label controls are local conveniences, not secure
online authentication or Google sign-in. Email addresses are not verified and
there is no recovery email service. Do not enter an email or Google password;
use a unique game-only password. A real recovery system requires a configured
authentication provider and email delivery.

The exposed hard-coded owner password has been removed. Owner sign-in and the
password-protected owner operations are disabled until server-side authentication
is set up. Existing local profiles remain on the device. Historical copies may
still contain the old password; change it anywhere else it was used. The
remaining browser-only role checks and LAN API are not secure authentication;
do not expose them publicly or use them to protect sensitive information.

## Help and support

The help assistant uses preset answers locally; it is not a live AI or person.
Help notes and reports are stored in the current browser and are not sent to
staff or synchronized between devices. Do not include passwords or private
information.

## Multiplayer

The two multiplayer games use room scoreboards, not shared live characters.
Both players need to join the same room and open the same game through the
same LAN server URL. GitHub Pages does not run the room server. A scoreboard
shows an error when it cannot sync; the last score is sent at the end of a run.
The LAN server is not secure authentication and should not be exposed publicly.

## Online Arcade

Open **Action arcade** from the homepage to play Bubble Shooter, Brick Breaker
or 2048 hosted by [Tibo Games](https://tibogames.com/free-games-for-websites/).
Choose a game and press **Load game**. Internet is required; switching games
ends the current session. A new-tab link is provided if embedding fails.

Open **Online arcade** from the homepage to play Chess, Checkers, Falling
Cubes, Othello Reversi, Word Puzzle, Solitaire or Sudoku hosted by
[Playpager](https://playpager.com/embed-games/). Choose a game and press
**Load game**. These external games require internet; changing games
restarts the embedded session. Falling Cubes may require landscape orientation
on a phone. Use the new-tab link if an embed cannot load.

## Discord community

The [community page](./community.html) has a proposed channel and role layout
and an original emblem for a Richdos Gaming Discord. No server or invite is
connected yet: create the server in Discord and supply its invite before adding
a join link. Export the SVG emblem to PNG to upload it as a Discord server icon.

## Miniblox

Choose **Play Miniblox** on the homepage to open the official game in its
own embedded page. It requires internet and runs on a separate website.
If the embedded game does not load, use **Open Miniblox in a new tab**; the
game provider or browser may restrict embedding. Performance on a Raspberry
Pi 3 depends on the game and browser.

## Music

The music bar plays generated instrumental themes, including the original
**Phonk Beat** option in the theme selector. Open **Song player**, select a
track under **Recorded music**, and press **Play recording** to hear one of the
included recordings without video. These are independent artists, not Taylor
Swift or Dua Lipa songs. Use the local web server described below rather
than opening the page directly as `file://`:

- [At the heart of it is just me and you](https://freemusicarchive.org/music/amarent/free-soft-pop/at-the-heart-of-it-is-just-me-and-you/)
  by Amarent, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/),
  unchanged (vocal pop).
- [Eternal Light](https://freemusicarchive.org/music/soundwave-sphere/single/eternal-lightmp3/)
  by Soundwave Sphere, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/),
  unchanged (vocal dance).
- [Afterglow](https://freemusicarchive.org/music/Josh_Woodward/The_Simple_Life_Part_2_1667/JoshWoodward-TheSimpleLife-211-Afterglow/)
  by Josh Woodward, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/),
  unchanged (pop / folk).
- [Dancing Through the Balkans](https://freemusicarchive.org/music/soundwave-sphere/single/dancing-through-the-balkansmp3/)
  and [Love and Liberation Anthem](https://freemusicarchive.org/music/soundwave-sphere/single/love-and-liberation-anthemmp3/)
  by [Soundwave Sphere](https://freemusicarchive.org/music/soundwave-sphere/),
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), unchanged (vocal dance).
- [Phonk Beat](https://freemusicarchive.org/music/vibedepot/phonk/phonk-beat/) by
  VibeDepot, [CC BY-ND 4.0](https://creativecommons.org/licenses/by-nd/4.0/),
  unchanged.
- [Dance Dance](https://freemusicarchive.org/music/1000-handz/cc-by-free-to-use-dancehouse-instrumentals/dance-dance/)
  by [1000 Handz](https://1000handz.com/),
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), unchanged.

To play your own song, open
**Song player**, choose an audio file you have permission to use, and press
**Play file**. Major-label hits are not included. The file stays on your device
and is not uploaded. Supported formats depend on your browser.

Alternatively, choose a song and press **Play video** to use a visible YouTube
player. This requires internet and an HTTP(S) address, not `file://`. On Windows,
start `start-lan-server.bat` and open `http://127.0.0.1:5501/`; on a Pi, use the
launcher in the [Raspberry Pi guide](./RASPBERRY-PI.md). Press play in the video
if autoplay is blocked. Some tracks are explicit. Videos can be unavailable or
have ads, depending on YouTube and the rights holders; in testing, some did
not play.

The generated beats pause while a file or video is loaded. Use that player's
controls for volume and pause; the music bar's volume controls the generated
beats only. Closing the song panel or leaving the page stops playback.

## Fastest local run (this PC only)
Use this when only your own computer needs to play.

```powershell
Start-Process "D:\simple-shooter\index.html"
```

Or double-click `start-local-game.bat`.

## LAN run (other people in your house)
Use this when phones/laptops on the same Wi-Fi should connect and share leaderboard data.

1. Start the LAN server:

```powershell
Set-Location D:\simple-shooter
.\run-lan-server.ps1 -Port 5501
```

2. Keep that terminal open.
3. Open this URL on other devices:

`http://192.168.5.155:5501/`

4. Everyone should use a different player name.
5. Open `Leaderboard` from the site menu to see shared rankings.
6. Open `Weekly Competition` to view this week's event details shared from the server.

## Important: Windows Firewall step
If other devices cannot connect, add the firewall allow rule once.

Run PowerShell as **Administrator**, then run:

```powershell
Set-Location D:\simple-shooter
.\enable-lan-firewall.ps1
```

One-click option (recommended):

- Double-click `enable-lan-firewall-admin.bat`
- Click **Yes** on the Windows admin popup

Manual command (admin):

```powershell
New-NetFirewallRule -DisplayName "Richdos Gaming LAN 5501" -Direction Inbound -Action Allow -Protocol TCP -LocalPort 5501 -Profile Private
```

## Notes
- Direct file launch is local-only and does not share leaderboard across devices.
- Shared leaderboard works when everyone is using the LAN URL from the same running server.
- `run-lan-server.ps1` serves the folder where the script is located, so it is path-portable.

## Smoke Test (Localhost + LAN)
Run these to verify pages and APIs on both your PC and your LAN IP.

Test localhost only:

```powershell
Set-Location D:\simple-shooter
.\smoke-tests.ps1
```

Test localhost and detected LAN IP:

```powershell
Set-Location D:\simple-shooter
.\smoke-tests.ps1 -IncludeLan
```

Test a specific LAN URL:

```powershell
Set-Location D:\simple-shooter
.\smoke-tests.ps1 -BaseUrl "http://192.168.5.155:5501"
```

## Roles, Titles, and Weekly Competition
- Player titles are shown as stacked labels (role, rank, streak/tag) on the account bar and leaderboard.
- Owner can set roles in Account -> Owner Controls -> Set Role.
- Helper+ can grant/remove the `Judge` role in Account -> Staff Admin Panel.
- Weekly competition is published from Owner Controls and shown on `weekly-competition.html`.

## Finish Everything In One Click
If you want to complete all remaining setup checks quickly:

- Double-click `finish-setup.bat`

This will:
- start the LAN server if needed,
- request admin permission for firewall setup,
- print your current LAN URL to share.

## Public HTTPS Link (outside your house)
If you want people anywhere to use your site with HTTPS:

1. Keep LAN server running:

```powershell
Set-Location D:\simple-shooter
.\run-lan-server.ps1 -Port 5501
```

2. Install Cloudflare tunnel tool one time:

```powershell
winget install --id Cloudflare.cloudflared -e
```

3. Start secure public link:

```powershell
Set-Location D:\simple-shooter
.\start-public-https.ps1
```

4. Share the `https://...trycloudflare.com` link printed in terminal.

Notes:
- Keep both terminals open while people are connected.
- This is secure HTTPS and works globally.
- Language selector is available in Account page for international users.

## Permanent Free Website (GitHub Pages)
Use this if you want a stable public website URL that stays online.

1. Create a GitHub repository and upload this full folder.
2. Keep the workflow file in this project:

	`.github/workflows/deploy-pages.yml`

3. Push to branch `main`.
4. In GitHub, open your repo:
	- `Settings -> Pages`
	- Source: `GitHub Actions`
5. Wait for the deploy workflow to finish.
6. Your site URL will be:

	`https://YOUR_USERNAME.github.io/YOUR_REPO_NAME/`

### Important backend note
GitHub Pages is static hosting.

- Pages/UI/music/game links work.
- PowerShell API features from `run-lan-server.ps1` do not run on GitHub Pages.

Features like shared LAN leaderboard, moderation API, room APIs, and server-side resets require a real backend (for example Cloudflare Workers, Supabase, or Firebase).
