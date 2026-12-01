const { spawn } = require("child_process");
const express = require("express");
const log = require("./logger/log.js");
require("./logger/diagnostics.js")();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const MAX_RESTARTS = 8;
const BASE_DELAY_MS = 3000;
const MAX_DELAY_MS = 60000;
const RESET_AFTER_MS = 10 * 60 * 1000;

let child = null;
let shuttingDown = false;
let server = null;
let restartCount = 0;
let restartTimer = null;
let lastExit = null;
let supervisorState = "starting";

function scheduleRestart() {
  if (shuttingDown || restartTimer || restartCount >= MAX_RESTARTS) {
    if (restartCount >= MAX_RESTARTS) {
      supervisorState = "restart-limit";
      log.error("SUPERVISOR", "Restart limit reached; manual intervention required.");
    }
    return;
  }

  const delay = Math.min(BASE_DELAY_MS * (2 ** restartCount), MAX_DELAY_MS);
  restartCount += 1;
  supervisorState = "restarting";
  log.warn("SUPERVISOR", `Restart ${restartCount}/${MAX_RESTARTS} scheduled in ${delay}ms.`);

  restartTimer = setTimeout(() => {
    restartTimer = null;
    startProject();
  }, delay);
  restartTimer.unref();
}

function startProject() {
  if (shuttingDown || child) return;

  supervisorState = "starting";
  log.info("PROCESS", "Starting child application.");

  const startedAt = Date.now();
  child = spawn(process.execPath, ["Goat.js"], {
    cwd: __dirname,
    stdio: "inherit",
    shell: false,
    env: process.env
  });

  const currentChild = child;
  currentChild.once("spawn", () => {
    if (child === currentChild && !shuttingDown) supervisorState = "running";
  });
  const resetTimer = setTimeout(() => {
    if (child === currentChild && !shuttingDown) {
      restartCount = 0;
      log.info("SUPERVISOR", "Restart counter reset after stable runtime.");
    }
  }, RESET_AFTER_MS);
  resetTimer.unref();

  currentChild.on("error", (error) => {
    if (child === currentChild) supervisorState = "degraded";
    log.error("PROCESS", "Child spawn error: " + error.message);
  });

  currentChild.on("close", (code, signal) => {
    clearTimeout(resetTimer);
    if (child !== currentChild) return;
    child = null;
    lastExit = { code, signal, at: new Date().toISOString(), runtimeMs: Date.now() - startedAt };
    log.warn("PROCESS", `Child exited: code=${code}, signal=${signal}, runtimeMs=${lastExit.runtimeMs}`);

    if (shuttingDown) {
      supervisorState = "stopped";
      return;
    }
    scheduleRestart();
  });
}

app.get("/", (req, res) => {
  res.status(200).send("SIYAM HASAN Messenger Bot runtime supervisor.");
});

app.get("/health", (req, res) => {
  const healthy = Boolean(child) && child.pid !== undefined && supervisorState === "running";
  res.status(healthy ? 200 : 503).json({
    status: healthy ? "OK" : "DEGRADED",
    uptimeSeconds: Math.floor(process.uptime()),
    child: child ? "running" : "stopped",
    supervisor: supervisorState,
    restartCount,
    maxRestarts: MAX_RESTARTS,
    lastExit
  });
});

require("./bot/login/custom_login.js");

server = app.listen(PORT, "0.0.0.0", () => {
  log.info("SERVER", "Runtime health server listening on port " + PORT);
  startProject();
});

function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  supervisorState = "shutting-down";
  if (restartTimer) clearTimeout(restartTimer);

  if (child && child.exitCode === null) child.kill("SIGTERM");

  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
