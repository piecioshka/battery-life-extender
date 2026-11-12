const test = require("node:test");
const assert = require("node:assert/strict");

const {
  bundlePath,
  formatBuild,
  uninstallTargets,
  displayPath,
  appLocations,
  trashFolderName,
  trashLayout,
} = require("./app-info");

const HOME = "/Users/sample";
const BUNDLE = "/Applications/Battery Life Extender.app";
const DATA_DIR = `${HOME}/Library/Application Support/Battery Life Extender`;

test("finds the bundle that contains the executable", () => {
  assert.equal(
    bundlePath(`${BUNDLE}/Contents/MacOS/Battery Life Extender`),
    BUNDLE,
  );
  assert.equal(bundlePath("/usr/local/bin/electron"), null);
});

test("formats the build as a short hash with an ISO date", () => {
  const date = new Date(2026, 10, 9, 16, 5).toISOString();

  assert.equal(
    formatBuild({ commit: "b8c2f2c", date }),
    "b8c2f2c (2026-11-09 16:05)",
  );
  assert.equal(formatBuild({ commit: "b8c2f2c", date: null }), "b8c2f2c");
  assert.equal(formatBuild(null), null);
});

test("lists the bundle, the data folder and the system locations", () => {
  const targets = uninstallTargets({
    home: HOME,
    bundle: BUNDLE,
    dataDir: DATA_DIR,
    isolated: false,
  });

  assert.equal(targets[0], BUNDLE);
  assert.equal(targets[1], DATA_DIR);
  assert.ok(
    targets.includes(
      `${HOME}/Library/Preferences/pl.piecioshka.battery-life-extender.plist`,
    ),
  );
  assert.ok(
    targets.includes(
      `${HOME}/Library/Caches/pl.piecioshka.battery-life-extender`,
    ),
  );
});

test("leaves the system locations alone with an isolated data folder", () => {
  const targets = uninstallTargets({
    home: HOME,
    bundle: null,
    dataDir: "/work/tmp/user-data",
    isolated: true,
  });

  assert.deepEqual(targets, [null, "/work/tmp/user-data"]);
});

test("shortens paths inside the home folder", () => {
  assert.equal(displayPath(HOME, HOME), "~");
  assert.equal(displayPath(`${HOME}/Library`, HOME), "~/Library");
  assert.equal(displayPath(BUNDLE, HOME), BUNDLE);
  assert.equal(
    displayPath("/Users/sample-other/x", HOME),
    "/Users/sample-other/x",
  );
});

test("hides the locations that do not exist", () => {
  const locations = appLocations({
    home: HOME,
    bundle: null,
    dataDir: DATA_DIR,
    isolated: false,
    exists: (target) => target === DATA_DIR,
  });

  assert.deepEqual(locations, [
    {
      path: DATA_DIR,
      display: "~/Library/Application Support/Battery Life Extender",
    },
  ]);
});

test("names the trash folder with an ISO date", () => {
  assert.equal(
    trashFolderName(new Date(2026, 10, 2)),
    "Battery Life Extender 2026-11-02",
  );
});

test("keeps the place of every target inside the trash folder", () => {
  const layout = trashLayout([BUNDLE, DATA_DIR], HOME, "/staging/folder");

  assert.deepEqual(layout, [
    {
      source: BUNDLE,
      destination: "/staging/folder/Applications/Battery Life Extender.app",
    },
    {
      source: DATA_DIR,
      destination:
        "/staging/folder/Library/Application Support/Battery Life Extender",
    },
  ]);
});
