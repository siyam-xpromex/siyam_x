"use strict";

// The legacy updater downloaded and overwrote project files from an archived
// upstream repository. Keep this entry point fail-closed to protect custom code.
console.error(
  "[SIYAM HASAN] This legacy updater is disabled. " +
  "Use reviewed GitHub pull requests for controlled updates."
);
process.exitCode = 1;
