const bridge = window.api;

const byId = (id) => document.getElementById(id);

// A desktop app does not walk its controls with Tab like a web page.
function disableTabNavigation() {
  document.addEventListener("keydown", (event) => {
    if (event.key === "Tab") {
      event.preventDefault();
    }
  });
}

function renderLocation(location) {
  const row = document.createElement("li");
  row.className = "location";

  const label = document.createElement("span");
  label.className = "location-path";
  label.textContent = location.display;
  label.title = location.display;

  const button = document.createElement("button");
  button.type = "button";
  button.className = "button";
  button.textContent = "Show in Finder";
  button.addEventListener("click", () => bridge.revealLocation(location.path));

  row.append(label, button);
  return row;
}

async function renderLocations() {
  const locations = await bridge.locations();
  byId("locations").replaceChildren(...locations.map(renderLocation));
}

function renderInfo(info) {
  // The version always carries the `v` prefix, e.g. `v1.2.3`.
  const version = `v${info.version}`;
  byId("app-version").textContent = version;
  byId("about-version").textContent = version;
  byId("about-build").textContent = info.build ?? "unknown";
  byId("uninstall-button").disabled = !info.canUninstall;
  byId("uninstall-hint").hidden = info.canUninstall;
}

async function init() {
  disableTabNavigation();
  byId("uninstall-button").addEventListener("click", () => bridge.uninstall());
  // The list can change while the window stays in the background.
  window.addEventListener("focus", renderLocations);
  renderInfo(await bridge.appInfo());
  await renderLocations();
  document.body.dataset.ready = "true";
}

init();
