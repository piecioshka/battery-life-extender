# Contributing

## Requirements

- macOS: the battery level and the power source come from `pmset -g batt`
- Node.js from `.nvmrc`

## Setup

```bash
npm install
npm start
```

`npm start` runs the app from the terminal with debug logs (the battery is checked every 60 seconds).

> [!NOTE]
> Since Electron 42 macOS shows notifications only from a signed app. The Electron binary behind `npm start` is unsigned, so its notifications fail silently. To see them, build the app and open the ad-hoc signed `dist/mac-arm64/Battery Life Extender.app`. The first launch of the packaged app turns on Open at login: turn it off in the settings when you are done.

## Scripts

| Command                | What it does                                                                                        |
| ---------------------- | --------------------------------------------------------------------------------------------------- |
| `npm start`            | Runs the app from source with debug logs                                                            |
| `npm run build:mac`    | Builds `*.dmg` and `*.zip` for Apple silicon and Intel into `dist/` (`npm run build` does the same) |
| `npm run install:app`  | Builds the app for this Mac, quits a running copy, replaces it in `/Applications` and opens it      |
| `npm test`             | Unit tests                                                                                          |
| `npm run e2e`          | End-to-end tests, headless                                                                          |
| `npm run ci`           | Everything the CI workflow runs: format check, unit tests, end-to-end tests                         |
| `npm run format`       | Prettier                                                                                            |
| `npm run format:check` | Checks formatting without writing                                                                   |

## Project structure

| Path                   | What it does                                                                                    |
| ---------------------- | ----------------------------------------------------------------------------------------------- |
| `index.js`             | Electron entry point: starts the tray and checks the battery on an interval                     |
| `src/settings.js`      | Settings window: Open at login, locations on disk, Show in Finder, Uninstall, version and build |
| `src/login-item.js`    | Open at login: on at the first launch of the packaged app, then as the user set it              |
| `src/app-info.js`      | Pure helpers behind the settings: locations, build info, trash layout                           |
| `src/preload.js`       | Bridge between the settings page and the main process                                           |
| `src/renderer/`        | Settings page                                                                                   |
| `src/env.js`           | Environment switches for tests: headless mode and an isolated data folder                       |
| `scripts/`             | Build info written before packaging and the local install script                                |
| `e2e/`                 | End-to-end tests                                                                                |
| `src/battery.js`       | Reads and parses `pmset -g batt`                                                                |
| `src/rules.js`         | Decides which notification, if any, the battery state deserves                                  |
| `src/limits.js`        | Thresholds: 15% (plug in) and 97% (unplug)                                                      |
| `src/logic.js`         | Ties the battery reading, the rules and the notifications together                              |
| `src/notification.js`  | Native notifications                                                                            |
| `src/tray.js`          | Menu bar icon and its menu                                                                      |
| `src/auto-launcher.js` | Registers the app as a login item                                                               |
| `src/config.js`        | App name, check interval and icon paths                                                         |

## Tests

```bash
npm test
npm run e2e
```

Unit tests use the built-in `node:test` runner and do not start Electron.

End-to-end tests start the app with Playwright (`_electron`) and are always headless: `BATTERY_LIFE_EXTENDER_HEADLESS=1` keeps the settings window hidden, creates no tray icon, never reads the battery and never shows a notification. `BATTERY_LIFE_EXTENDER_DATA_DIR` moves the data folder into `tmp/e2e/`, so the tests never see the real one. Finder, the Trash, native dialogs and login items are replaced with recorders (`e2e/helpers.js`).

When you start the app from a script, use `env -u ELECTRON_RUN_AS_NODE`: a terminal inside an Electron-based editor passes that variable on and the app exits at once.

## Settings and uninstall

The tray menu opens the settings window. Its Data section lists every place the app leaves on disk and the main process reveals only paths from that list. Uninstall works only in the packaged app: it moves those places to the Trash in one dated folder, removes the login item and quits. With `BATTERY_LIFE_EXTENDER_DATA_DIR` set, the system locations of the real install are never touched.

The build shown in About comes from `src/build-info.json`, written by `scripts/build-info.mjs` before packaging (`prebuild:mac`); a run from source asks `git log -1`.

## CI

GitHub Actions workflow `.github/workflows/ci.yml` runs `npm run ci` on every push and pull request, under `xvfb-run` because Electron needs a display on Linux. The `pre-push` hook runs the same `npm run ci`.

`.github/workflows/release.yml` builds the installers on `macos-latest` with `npm run build:mac` and verifies the ad-hoc signature. Started by hand from the Actions tab, it only uploads the installers as workflow artifacts.

## Release

```bash
npm version patch
git push --follow-tags
```

`npm version` bumps `package.json` and creates the `vX.Y.Z` tag. A pushed tag runs the release workflow: the `release` job checks that the tag matches the `package.json` version and publishes the installers as a GitHub release.
