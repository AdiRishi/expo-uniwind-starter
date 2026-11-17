#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";

interface ReferenceRepo {
  readonly prefix: string;
  readonly repository: string;
  readonly catalogPackage: string;
  readonly tagPrefix: string;
}

const referenceRepos: ReadonlyArray<ReferenceRepo> = [
  {
    prefix: ".repos/effect",
    repository: "https://github.com/Effect-TS/effect.git",
    catalogPackage: "effect",
    tagPrefix: "effect@",
  },
];

const repoRoot = resolve(import.meta.dirname, "..");
const dryRun = process.argv.includes("--dry-run");

const readCatalog = (): Array<[string, unknown]> => {
  const output = execFileSync("pnpm", ["config", "get", "catalog", "--json"], {
    cwd: repoRoot,
    encoding: "utf8",
  });
  const catalog: unknown = JSON.parse(output);
  return typeof catalog === "object" && catalog !== null ? Object.entries(catalog) : [];
};

const catalog = readCatalog();

for (const repo of referenceRepos) {
  const version = catalog.find(([name]) => name === repo.catalogPackage)?.[1];

  if (typeof version !== "string") {
    throw new Error(`catalog.${repo.catalogPackage} is missing from pnpm-workspace.yaml.`);
  }

  const action = existsSync(join(repoRoot, repo.prefix)) ? "pull" : "add";
  const ref = `${repo.tagPrefix}${version}`;
  const args = [
    "subtree",
    action,
    `--prefix=${repo.prefix}`,
    `--message=chore: sync ${repo.prefix} to ${ref}`,
    "--squash",
    repo.repository,
    ref,
  ];
  process.stdout.write(`[sync:repos] git ${args.join(" ")}\n`);

  if (!dryRun) {
    execFileSync("git", args, { cwd: repoRoot, stdio: "inherit" });
  }
}
