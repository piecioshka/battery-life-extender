// Runs in the renderer sandbox: only the `electron` module is available here.
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("api", {
  appInfo: () => ipcRenderer.invoke("settings:appInfo"),
  locations: () => ipcRenderer.invoke("settings:locations"),
  revealLocation: (target) =>
    ipcRenderer.invoke("settings:revealLocation", target),
  openAtLogin: () => ipcRenderer.invoke("settings:openAtLogin"),
  setOpenAtLogin: (enabled) =>
    ipcRenderer.invoke("settings:setOpenAtLogin", enabled),
  uninstall: () => ipcRenderer.invoke("settings:uninstall"),
});
