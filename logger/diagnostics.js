const log = require("./log.js");

function sanitize(value) {
  let raw;
  if (value instanceof Error) raw = value.stack || value.message;
  else if (typeof value === "string") raw = value;
  else {
    try { raw = JSON.stringify(value); }
    catch (_) { raw = String(value); }
  }
  raw = String(raw ?? "Unknown error");
  return raw
    .replace(/(["']?(?:cookie|token|password|secret|appstate|authorization|access_token|session_key|c_user|xs|datr|fr|sb|wd|dpr|spin|presence)["']?\s*[:=]\s*)(["']?)([^"'\\s,;\]}]+)(["']?)/gi, "$1[REDACTED]")
    .replace(/EA[A-Za-z0-9]{20,}/g, "[REDACTED]")
    .slice(0, 8000);
}

module.exports = function installDiagnostics() {
  process.on("unhandledRejection", (reason) => {
    log.error("PROCESS", "Unhandled rejection: " + sanitize(reason));
  });

  process.on("warning", (warning) => {
    log.warn("PROCESS", sanitize(warning));
  });

  log.info("DIAGNOSTICS", "Redacted diagnostics enabled.");
};
