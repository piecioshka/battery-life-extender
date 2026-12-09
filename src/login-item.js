// "Open at login": the installed app starts with the system. A development
// run uses Electron's own bundle, so it never touches the login items.
const { existsSync, mkdirSync, writeFileSync } = require("node:fs");
const path = require("node:path");
const { app } = require("electron");

// Written once the first launch has turned "Open at login" on, so turning it
// off later sticks.
const MARKER_FILE = "login-item-initialized";

function isAvailable() {
  return app.isPackaged;
}

function isOpenAtLogin() {
  return isAvailable() && app.getLoginItemSettings().openAtLogin;
}

/** Returns the state the system reports after the change. */
function setOpenAtLogin(enabled) {
  if (isAvailable()) {
    app.setLoginItemSettings({ openAtLogin: enabled === true });
  }
  return isOpenAtLogin();
}

/** The first launch of the installed app turns "Open at login" on. */
function initLoginItem() {
  if (!isAvailable()) {
    return;
  }
  const marker = path.join(app.getPath("userData"), MARKER_FILE);
  if (existsSync(marker)) {
    return;
  }
  setOpenAtLogin(true);
  try {
    mkdirSync(path.dirname(marker), { recursive: true });
    writeFileSync(marker, "");
  } catch (error) {
    console.error("Cannot write the login item marker:", error);
  }
}

module.exports = { initLoginItem, isAvailable, isOpenAtLogin, setOpenAtLogin };
