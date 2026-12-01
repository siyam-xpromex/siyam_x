"use strict";

const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const root = path.resolve(__dirname, "..");
const ignored = new Set([".git", "node_modules"]);
const files = [];

function collect(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.isSymbolicLink()) continue;
    if (entry.isDirectory()) {
      if (ignored.has(entry.name)) continue;
      const relative = path.relative(root, path.join(directory, entry.name)).split(path.sep).join("/");
      if (relative === "scripts/cmds" || relative === "scripts/events") continue;
      collect(path.join(directory, entry.name));
      continue;
    }
    if (entry.isFile() && entry.name.endsWith(".js")) {
      files.push(path.join(directory, entry.name));
    }
  }
}

collect(root);
let failed = 0;

for (const file of files) {
  const result = spawnSync(process.execPath, ["--check", file], {
    encoding: "utf8",
    timeout: 15000
  });
  if (result.status !== 0) {
    failed++;
    process.stderr.write("\n[SYNTAX ERROR] " + path.relative(root, file) + "\n");
    process.stderr.write(result.stderr || (result.error && result.error.message) || "Unknown syntax error\n");
  }
}

console.log("Checked " + files.length + " JavaScript files; " + failed + " failed.");
if (failed) process.exitCode = 1;
