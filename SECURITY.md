# Security and deployment notes

Use the Node.js 24 LTS runtime for deployments. Node.js 20 is end-of-life; the Docker and Replit configurations target Node.js 24.

## Secrets

Do not commit Facebook session cookies, appstate files, Facebook request tokens, Google OAuth credentials, reCAPTCHA secrets, email credentials, or API keys. Keep them in deployment environment variables or a local `.env` file (which is ignored by Git). Start from `.env.example`.

Any credential that was committed previously must be revoked or rotated. Removing it from the latest commit does not remove it from Git history, forks, clones, caches, or release artifacts.

## Dashboard

Set `DASHBOARD_SESSION_SECRET` to a cryptographically random value of at least 32 characters. Email verification and password-reset email require all Google OAuth/Gmail variables in `.env.example`. The dashboard can run without email configured, but those email workflows return HTTP 503 until configured.

## Facebook sessions

The bot uses `ws3-fca` 3.5.2, an unofficial personal-account transport. Facebook controls session expiry, checkpoints, device verification, and account restrictions. Reconnect options can recover transient network/MQTT disconnects; they cannot extend or override Facebook-issued session validity. Do not automate checkpoint or security-verification bypasses.

For supported business messaging, migrate to Meta's official Messenger Platform with a Facebook Page, app, permissions, and Page access token. It is not a drop-in replacement for personal-account automation.

## HTTP compatibility

Legacy modules that call `require("request")` are backed by the maintained `@cypress/request` 4.x compatibility fork, so the existing command/event source files do not need API changes.

## Updates

The legacy updater executed remote JavaScript and downloaded files from an archived upstream repository. Those entry points are disabled. Review changes in GitHub pull requests before deploying.
