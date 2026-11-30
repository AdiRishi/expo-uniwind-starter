#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const git = (cwd: string, args: ReadonlyArray<string>): string => execFileSync("git", args, { cwd, encoding: "utf8" });

const worktree = git(resolve(import.meta.dirname, ".."), ["rev-parse", "--show-toplevel"]).trim();

// `git worktree list` prints the main checkout first.
const main = /^worktree (.+)$/m.exec(git(worktree, ["worktree", "list", "--porcelain"]))?.[1];

if (main === undefined || main === worktree) {
  process.exit(0);
}

const files = git(main, [
  "ls-files",
  "-z",
  "--others",
  "--ignored",
  `--exclude-from=${join(worktree, ".worktreeinclude")}`,
])
  .split("\0")
  .filter((file) => file !== "" && !existsSync(join(worktree, file)));

for (const file of files) {
  mkdirSync(dirname(join(worktree, file)), { recursive: true });
  copyFileSync(join(main, file), join(worktree, file));
}

process.stdout.write(`Copied ${files.length} local file(s) from ${main}.\n`);
