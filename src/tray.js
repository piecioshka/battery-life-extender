const { Menu, Tray } = require("electron");
const { trayIconPath, appName } = require("./config");
const { openSettings } = require("./settings");

// Module-level reference: a tray kept only in a local variable gets garbage
// collected and silently disappears from the menu bar.
let tray = null;

function setup() {
  tray = new Tray(trayIconPath);
  const contextMenu = Menu.buildFromTemplate([
    { label: "Settings…", click: openSettings },
    { type: "separator" },
    { role: "about" },
    { role: "quit" },
  ]);
  tray.setToolTip(appName);
  tray.setContextMenu(contextMenu);
}

module.exports = { setup };
