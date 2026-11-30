# Run Richdos Gaming on a Raspberry Pi 3 Model B

This guide turns your Pi into a local gaming computer using a monitor, keyboard
and mouse. You flash the operating system to a microSD card; the website
and launcher are copied onto the Pi afterwards. The launcher does not need
extra Python packages.

## What you need

- Raspberry Pi 3 Model B, a monitor or TV with HDMI, an HDMI cable, a USB
  keyboard and mouse.
- A good-quality 5 V, 2.5 A **micro-USB** power supply for the Pi 3.
- A microSD card (16 GB or larger recommended) and a card reader for your
  Windows computer.
- A USB flash drive to transfer the project. Wi-Fi or Ethernet is useful for
  setup and updates.

## 1. Flash Raspberry Pi OS

1. On your Windows computer, download and install
   [Raspberry Pi Imager](https://www.raspberrypi.com/software/).
2. Insert the microSD card in the card reader and open Imager.
3. Select **Raspberry Pi 3** as the device. Choose **Raspberry Pi OS with
   desktop**, not the Lite version. If offered a choice, the 32-bit desktop
   version is suitable for the Pi 3.
4. Select the microSD card as the storage device. **Everything on the selected
   card will be erased**: double-check that you selected the correct drive.
5. In OS customisation, set a username and password, your Wi-Fi and country,
   and your locale and keyboard layout if prompted. Remember the credentials.
   The exact screens can vary between Imager versions.
6. Write the card and wait for Imager to finish verifying it. Eject the card
   safely from Windows.

## 2. Start the Pi

1. With the Pi unplugged, insert the microSD card, then connect the monitor,
   HDMI cable, keyboard and mouse.
2. Turn on the monitor and select its HDMI input. Connect the Pi's micro-USB
   power supply last.
3. Wait for the desktop and finish a ny setup prompts. The first boot may take
   a few minutes. Connect to Wi-Fi if you did not set it in Imager.

## 3. Copy the website to the Pi

1. On Windows, copy the **whole project folder**, including `start-pi.py`,
   `index.html`, the CSS and JavaScript files, and the `games` folder, onto
   your USB flash drive. Do not copy just the existing ZIP files: they may not
   contain the new launcher or your latest changes.
2. Safely eject the flash drive, plug it into the Pi, and open it in the Pi's
   file manager.
3. Copy the project folder to your Pi's home folder and rename the copied
   folder to `RichdosGaming`. Confirm that `start-pi.py` and `index.html` are
   directly inside `RichdosGaming`, not inside another nested folder.

## 4. Play

Open Terminal on the Pi and enter:

```bash
cd ~/RichdosGaming
python3 start-pi.py
```

Leave that terminal open. Open the Pi's web browser and visit
**http://127.0.0.1:5501/**. Pick a game from the home page. To stop the
website, go back to the terminal and press **Ctrl+C**. Repeat the two commands
above whenever you want to play again.

This launcher listens only on the Pi itself; it does not expose the site to
other devices. It serves the static website, not the Windows PowerShell
backend. Shared leaderboards, multiplayer rooms, moderation and other
server-backed features will not work as a shared service in this mode. Browser
storage remains local to the Pi's browser; some games or features may also
require an internet connection or run slowly on this older hardware.

## Troubleshooting

- **No picture:** check the monitor's HDMI input and connect the monitor before
  powering the Pi. Check the power supply and that Imager finished successfully.
- **`python3: command not found`:** connect to the internet, then run
  `sudo apt update` followed by `sudo apt install python3`.
- **Address already in use:** another program is using port 5501. Stop the
  other program or a previously started copy of the launcher, then try again.
- **Page not found or launcher missing:** check the copied folder contains
  `start-pi.py` and `index.html` together, and run the commands from step 4.
- **Slow games:** close other browser tabs and try simpler 2D games.

When finished, use the desktop menu's shutdown option and wait for the Pi to
shut down before unplugging power. Removing power while it is running can
corrupt the microSD card.
