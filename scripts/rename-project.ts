#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const name = process.argv[2];

if (name === undefined || !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(name)) {
  process.stderr.write("Usage: pnpm rename <kebab-case-name>\n");
  process.exit(1);
}

const title = name
  .split("-")
  .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
  .join(" ");

// Changing the Turbo `teamId` gives the new project its own remote cache
// namespace instead of sharing the starter's cached outputs.
const replacements = [
  ["expo-uniwind-starter", name],
  ["expouniwindstarter", name.replaceAll("-", "")],
  ["team_expo_uniwind_starter", `team_${name.replaceAll("-", "_")}`],
  ["Expo Uniwind Starter", title],
] as const;

const self = relative(root, import.meta.filename);

const files = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], {
  cwd: root,
  encoding: "utf8",
})
  .split("\0")
  .filter((file) => file !== "" && file !== self && !file.startsWith(".repos/"));

const renamed: string[] = [];

for (const file of files) {
  const path = join(root, file);

  // Skips symlinks, such as the skill links in .claude/skills, and tracked
  // files deleted from the working tree.
  if (lstatSync(path, { throwIfNoEntry: false })?.isFile() !== true) {
    continue;
  }

  const source = readFileSync(path, "utf8");
  const result = replacements.reduce((text, [from, to]) => text.replaceAll(from, to), source);

  if (result !== source) {
    writeFileSync(path, result);
    renamed.push(file);
  }
}

if (renamed.length === 0) {
  process.stderr.write("No file mentions the starter's name. The project is already renamed.\n");
  process.exit(1);
}

process.stdout.write(`Renamed the project to ${name} in:\n${renamed.map((file) => `  ${file}\n`).join("")}`);
