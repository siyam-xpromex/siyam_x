"use strict";

const fs = require("fs");
const path = require("path");

// Load simple KEY=VALUE pairs from the ignored local .env file.
// Variables supplied by the host environment always take precedence.
const envPath = path.join(__dirname, ".env");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\\r?\\n/)) {
    const match = line.match(/^\\s*(?:export\\s+)?([A-Za-z_][A-Za-z0-9_]*)\\s*=\\s*(.*)\\s*$/);
    if (!match || Object.prototype.hasOwnProperty.call(process.env, match[1])) continue;
    let value = match[2].trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    } else {
      value = value.replace(/\\s+#.*$/, "");
    }
    process.env[match[1]] = value;
  }
}

const { spawn } = require("child_process");
const express = require("express");
const log = require("./logger/log.js");
require("./logger/diagnostics.js")();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

let child = null;
let restarting = false;
let shuttingDown = false;
let server = null;

function startProject() {
  if (shuttingDown || child) return;

  log.info("MESSENGER", "Starting SIYAM CHAT BOT...");

  child = spawn(process.execPath, ["Goat.js"], {
    cwd: __dirname,
    stdio: "inherit",
    shell: false,
    env: process.env
  });

  child.on("error", (error) => {
    log.error("MESSENGER", "Process error: " + error.message);
  });

  child.on("close", (code, signal) => {
    log.warn("MESSENGER", "Bot process exited. code=" + code + " signal=" + signal);
    child = null;

    if (shuttingDown) return;

    if (code === 2 && !restarting) {
      restarting = true;
      setTimeout(() => {
        restarting = false;
        startProject();
      }, 3000);
    }
  });
}

app.get("/", (req, res) => {
  res.status(200).send("SIYAM HASAN Messenger GoatBot is running!");
});

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    uptime: process.uptime(),
    messenger: child ? "running" : "stopped"
  });
});

require("./bot/login/custom_login.js");

server = app.listen(PORT, "0.0.0.0", () => {
  log.info("SERVER", "Uptime server running on port " + PORT);
  startProject();
});

function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;

  if (child && child.exitCode === null) {
    child.kill("SIGTERM");
  }

  server.close(() => {
    process.exit(0);
  });

  setTimeout(() => {
    process.exit(1);
  }, 5000).unref();
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
