const { execFileSync } = require("node:child_process");
const { readFileSync } = require("node:fs");
const path = require("node:path");

const APP_NAME = "Battery Life Extender";
const BUNDLE_ID = "pl.piecioshka.battery-life-extender";
const BUILD_INFO_FILE = "build-info.json";

/**
 * The `.app` bundle that contains the executable, or null when the app does
 * not run from a bundle.
 *
 * @param {string} executable
 * @returns {string | null}
 */
function bundlePath(executable) {
  const marker = ".app/Contents/MacOS/";
  const index = executable.indexOf(marker);
  return index === -1 ? null : executable.slice(0, index + ".app".length);
}

/**
 * Commit and commit date of the build. The packaged app reads the file
 * written by scripts/build-info.mjs, a development run asks git.
 *
 * @param {string} srcDir
 * @returns {{ commit: string, date: string | null } | null}
 */
function readBuildInfo(srcDir) {
  try {
    const info = JSON.parse(
      readFileSync(path.join(srcDir, BUILD_INFO_FILE), "utf8"),
    );
    if (info && typeof info.commit === "string") {
      return {
        commit: info.commit,
        date: typeof info.date === "string" ? info.date : null,
      };
    }
  } catch {
    // No build file, so this is a development run.
  }
  try {
    const [commit, date] = execFileSync(
      "git",
      ["log", "-1", "--format=%h%n%cI"],
      { cwd: srcDir, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
    )
      .trim()
      .split("\n");
    return commit ? { commit, date: date ?? null } : null;
  } catch {
    return null;
  }
}

const pad = (n) => String(n).padStart(2, "0");

const isoDay = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/**
 * `b8c2f2c (2026-11-09 16:45)`, in local time; null without build info.
 *
 * @param {{ commit: string, date: string | null } | null} info
 * @returns {string | null}
 */
function formatBuild(info) {
  if (!info) {
    return null;
  }
  const date = info.date ? new Date(info.date) : null;
  if (!date || Number.isNaN(date.getTime())) {
    return info.commit;
  }
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  return `${info.commit} (${isoDay(date)} ${time})`;
}

/**
 * Everything the app leaves on disk, for the Uninstall action. With a data
 * folder moved elsewhere (tests) the system locations belong to the real
 * install and stay.
 *
 * @param {{ home: string, bundle: string | null, dataDir: string, isolated: boolean }} options
 * @returns {(string | null)[]}
 */
function uninstallTargets({ home, bundle, dataDir, isolated }) {
  const targets = [bundle, dataDir];
  if (isolated) {
    return targets;
  }
  const library = path.join(home, "Library");
  return [
    ...targets,
    path.join(library, "Preferences", `${BUNDLE_ID}.plist`),
    path.join(library, "Caches", BUNDLE_ID),
    path.join(library, "HTTPStorages", BUNDLE_ID),
    path.join(library, "Logs", APP_NAME),
    path.join(library, "Saved Application State", `${BUNDLE_ID}.savedState`),
  ];
}

/**
 * A path for people to read: inside the home folder it starts with `~`.
 *
 * @param {string} target
 * @param {string} home
 * @returns {string}
 */
function displayPath(target, home) {
  if (target === home) {
    return "~";
  }
  return target.startsWith(`${home}/`)
    ? `~${target.slice(home.length)}`
    : target;
}

/**
 * The places on disk that hold files of the app right now: the same list the
 * Uninstall action moves to the Trash, without the ones that do not exist.
 *
 * @param {{ home: string, bundle: string | null, dataDir: string, isolated: boolean, exists: (target: string) => boolean }} options
 * @returns {{ path: string, display: string }[]}
 */
function appLocations({ home, bundle, dataDir, isolated, exists }) {
  return uninstallTargets({ home, bundle, dataDir, isolated })
    .filter((target) => target !== null && exists(target))
    .map((target) => ({ path: target, display: displayPath(target, home) }));
}

/**
 * The single dated folder the Uninstall action leaves in the Trash, e.g.
 * `Battery Life Extender 2026-11-12`.
 *
 * @param {Date} date
 * @returns {string}
 */
function trashFolderName(date) {
  return `${APP_NAME} ${isoDay(date)}`;
}

/**
 * Where each target goes inside the trash folder. Paths keep their place
 * relative to the home folder (or to the disk root outside it), so
 * `Application Support/<name>` and `Logs/<name>` do not collide.
 *
 * @param {string[]} targets
 * @param {string} home
 * @param {string} folder
 * @returns {{ source: string, destination: string }[]}
 */
function trashLayout(targets, home, folder) {
  return targets.map((source) => {
    const fromHome = path.relative(home, source);
    const outsideHome = fromHome.startsWith("..") || path.isAbsolute(fromHome);
    const relative = outsideHome ? path.relative("/", source) : fromHome;
    return { source, destination: path.join(folder, relative) };
  });
}

module.exports = {
  APP_NAME,
  BUNDLE_ID,
  BUILD_INFO_FILE,
  bundlePath,
  readBuildInfo,
  formatBuild,
  uninstallTargets,
  displayPath,
  appLocations,
  trashFolderName,
  trashLayout,
};
