"use strict";

// The legacy updater executed remote JavaScript with eval().
// Automatic updates from the archived upstream project are intentionally disabled.
console.error(
  "[SIYAM HASAN] The legacy remote updater is disabled for security. " +
  "Review and merge verified repository updates through GitHub instead."
);
process.exitCode = 1;
