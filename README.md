<div align="center">

<img src="./icons/app-icon.png" alt="Battery Life Extender icon" width="160" height="160">

# Battery Life Extender 🔋

**Know when to plug the charger in and when to pull it out.**

A macOS menu bar app that notifies you about battery health: when the level drops below 15% and when it is almost full.

<!-- prettier-ignore-start -->
[![github-ci](https://github.com/piecioshka/battery-life-extender/actions/workflows/ci.yml/badge.svg)](https://github.com/piecioshka/battery-life-extender/actions/workflows/ci.yml)
[![release](https://github.com/piecioshka/battery-life-extender/actions/workflows/release.yml/badge.svg)](https://github.com/piecioshka/battery-life-extender/actions/workflows/release.yml)
[![Release](https://img.shields.io/github/v/release/piecioshka/battery-life-extender)](https://github.com/piecioshka/battery-life-extender/releases/latest)
[![Platforms](https://img.shields.io/badge/platforms-macOS-lightgrey?logo=apple)](#requirements-)
[![Electron](https://img.shields.io/badge/Electron-44-47848F?logo=electron&logoColor=white)](https://www.electronjs.org/)
[![Menu bar](https://img.shields.io/badge/lives%20in-menu%20bar-blue)](#features-)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](https://piecioshka.mit-license.org)
<!-- prettier-ignore-end -->

</div>

![Battery Life Extender: know when to plug in and when to pull out](docs/banner.png)

![Battery Life Extender in the menu bar with a low battery notification](./docs/screenshots/menu-bar.png)

## Features ✨

- 🪫 Notifies you to plug the charger in when the battery drops below 15%
- 🔌 Notifies you to unplug it when the battery is almost full (97%)
- 📍 Lives in the menu bar, no Dock icon, with a small settings window
- 🚀 Starts automatically after you log in _(turn off "Open at login" in the settings)_
- 📂 Shows every place it leaves on disk, with a Show in Finder button
- 🗑️ Uninstalls itself to the Trash, in one dated folder

## Screenshots 📸

![Notification about a low battery](./docs/screenshots/notification-low.png)

![Notification about a full battery](./docs/screenshots/notification-full.png)

## Requirements 💻

- macOS on Apple Silicon or Intel

## Installation 📦

Download the `*.dmg` for your Mac (`arm64` for Apple Silicon, the one without an architecture for Intel) from the [latest release](https://github.com/piecioshka/battery-life-extender/releases/latest), open it and drag **Battery Life Extender** to Applications.

The app starts automatically after you log in.

### Opening on macOS

The app is not notarized by Apple, so macOS blocks the first launch:

1. Open **Battery Life Extender** from Applications, then close the warning.
2. Open **System Settings** > **Privacy & Security**, scroll down and click **Open Anyway** next to Battery Life Extender.
3. Confirm with **Open**.

Or, from the Terminal:

```bash
xattr -dr com.apple.quarantine "/Applications/Battery Life Extender.app"
```

macOS remembers the choice, so later launches start normally.

## Contributing 🛠️

Building from source, tests and releases are described in [CONTRIBUTING.md](CONTRIBUTING.md).

## License 📄

[The MIT License](https://piecioshka.mit-license.org) @ 2026
