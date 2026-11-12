// Writes the commit and commit date into src/build-info.json, so the packaged
// app can show its build in the settings (it has no git to ask).
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const [commit, date] = execFileSync("git", ["log", "-1", "--format=%h%n%cI"], {
  cwd: root,
  encoding: "utf8",
})
  .trim()
  .split("\n");
writeFileSync(
  path.join(root, "src", "build-info.json"),
  `${JSON.stringify({ commit, date }, null, 2)}\n`,
);
console.log(`Build info: ${commit} (${date})`);
