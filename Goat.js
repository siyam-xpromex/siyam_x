
/**
 * @author NTKhang
 * Official source: https://github.com/ntkhang03/Goat-Bot-V2
 */

process.on("unhandledRejection", error => console.error("[UNHANDLED REJECTION]", error));

const axios = require("axios");
const fs = require("fs-extra");
const nodemailer = require("nodemailer");
const log = require("./logger/log.js");
const path = require("path");

process.env.BLUEBIRD_W_FORGOTTEN_RETURN = 0;

function validJSON(filePath) {
	try {
		if (!fs.existsSync(filePath))
			throw new Error(`File "${filePath}" not found`);

		JSON.parse(fs.readFileSync(filePath, "utf8"));
		return true;
	}
	catch (err) {
		throw new Error(err.message);
	}
}

const { NODE_ENV } = process.env;

const dirConfig = path.normalize(
	`${__dirname}/config${["production", "development"].includes(NODE_ENV) ? ".dev.json" : ".json"}`
);

const dirConfigCommands = path.normalize(
	`${__dirname}/configCommands${["production", "development"].includes(NODE_ENV) ? ".dev.json" : ".json"}`
);

const dirAccount = path.normalize(
	`${__dirname}/account${["production", "development"].includes(NODE_ENV) ? ".dev.txt" : ".txt"}`
);

for (const filePath of [dirConfig, dirConfigCommands]) {
	try {
		validJSON(filePath);
	}
	catch (err) {
		log.error(
			"CONFIG",
			`Invalid JSON file "${filePath.replace(__dirname, "")}":\n${err.message}\nPlease fix it and restart bot`
		);
		process.exit(1);
	}
}

const config = require(dirConfig);

// Load secrets from the deployment environment; never commit live credentials.
const gmail = config.credentials?.gmailAccount || (config.credentials.gmailAccount = {});
gmail.email = process.env.GMAIL_EMAIL || gmail.email || "";
gmail.clientId = process.env.GOOGLE_CLIENT_ID || gmail.clientId || "";
gmail.clientSecret = process.env.GOOGLE_CLIENT_SECRET || gmail.clientSecret || "";
gmail.refreshToken = process.env.GOOGLE_REFRESH_TOKEN || gmail.refreshToken || "";
gmail.apiKey = process.env.GOOGLE_API_KEY || gmail.apiKey || "";

const recaptcha = config.credentials?.gRecaptcha || (config.credentials.gRecaptcha = {});
recaptcha.siteKey = process.env.RECAPTCHA_SITE_KEY || recaptcha.siteKey || "";
recaptcha.secretKey = process.env.RECAPTCHA_SECRET_KEY || recaptcha.secretKey || "";

if (config.whiteListMode?.whiteListIds && Array.isArray(config.whiteListMode.whiteListIds)) {
	config.whiteListMode.whiteListIds =
		config.whiteListMode.whiteListIds.map(id => id.toString());
}

const configCommands = require(dirConfigCommands);
configCommands.envGlobal = configCommands.envGlobal || {};
configCommands.envGlobal.weatherApiKey = process.env.WEATHER_API_KEY || configCommands.envGlobal.weatherApiKey || "";

global.GoatBot = {
	startTime: Date.now() - process.uptime() * 1000,
	commands: new Map(),
	eventCommands: new Map(),
	commandFilesPath: [],
	eventCommandsFilesPath: [],
	aliases: new Map(),
	onFirstChat: [],
	onChat: [],
	onEvent: [],
	onReply: new Map(),
	onReaction: new Map(),
	onAnyEvent: [],
	config,
	configCommands,
	envCommands: {},
	envEvents: {},
	envGlobal: {},
	reLoginBot: function () {},
	Listening: null,
	oldListening: [],
	callbackListenTime: {},
	storage5Message: [],
	fcaApi: null,
	botID: null
};

global.db = {
	allThreadData: [],
	allUserData: [],
	allDashBoardData: [],
	allGlobalData: [],
	threadModel: null,
	userModel: null,
	dashboardModel: null,
	globalModel: null,
	threadsData: null,
	usersData: null,
	dashBoardData: null,
	globalData: null,
	receivedTheFirstMessage: {}
};

global.client = {
	dirConfig,
	dirConfigCommands,
	dirAccount,
	countDown: {},
	cache: {},
	database: {
		creatingThreadData: [],
		creatingUserData: [],
		creatingDashBoardData: [],
		creatingGlobalData: []
	},
	commandBanned: configCommands.commandBanned
};

const utils = require("./utils.js");
global.utils = utils;
const { colors } = utils;

global.temp = {
	createThreadData: [],
	createUserData: [],
	createThreadDataError: [],
	filesOfGoogleDrive: {
		arraybuffer: {},
		stream: {},
		fileNames: {}
	},
	contentScripts: {
		cmds: {},
		events: {}
	}
};

// Config watchers with debounce and cleanup
const configWatchers = [];
const reloadTimers = new Map();

function watchAndReloadConfig(filePath, prop, logName) {
	let lastModified = fs.statSync(filePath).mtimeMs;
	let initialEvent = true;

	const watcher = fs.watch(filePath, (eventType) => {
		if (eventType !== "change")
			return;

		if (initialEvent) {
			initialEvent = false;
			return;
		}

		if (reloadTimers.has(filePath))
			clearTimeout(reloadTimers.get(filePath));

		const timer = setTimeout(() => {
			try {
				const stats = fs.statSync(filePath);

				if (stats.mtimeMs === lastModified)
					return;

				const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));

				global.GoatBot[prop] = parsed;
				lastModified = stats.mtimeMs;

				log.success(logName, `Reloaded ${filePath.replace(process.cwd(), "")}`);
			}
			catch (err) {
				log.warn(logName, `Can't reload ${filePath.replace(process.cwd(), "")}: ${err.message}`);
			}
			finally {
				reloadTimers.delete(filePath);
			}
		}, 300);

		reloadTimers.set(filePath, timer);
	});

	watcher.on("error", err => {
		log.error(logName, `Watcher error: ${err.message}`);
	});

	configWatchers.push(watcher);
}

watchAndReloadConfig(dirConfigCommands, "configCommands", "CONFIG COMMANDS");
watchAndReloadConfig(dirConfig, "config", "CONFIG");

global.GoatBot.envGlobal = global.GoatBot.configCommands.envGlobal;
global.GoatBot.envCommands = global.GoatBot.configCommands.envCommands;
global.GoatBot.envEvents = global.GoatBot.configCommands.envEvents;

// LOAD LANGUAGE
const getText = global.utils.getText;

// AUTO RESTART
if (config.autoRestart) {
	const time = config.autoRestart.time;

	if (!isNaN(time) && time > 0) {
		utils.log.info(
			"AUTO RESTART",
			getText("Goat", "autoRestart1", utils.convertTime(time, true))
		);

		setTimeout(() => {
			utils.log.info("AUTO RESTART", "Restarting...");
			process.exit(2);
		}, time);
	}
	else if (
		typeof time === "string" &&
		time.match(/^((((\d+,)+\d+|(\d+(\/|-|#)\d+)|\d+L?|\*(\/\d+)?|L(-\d+)?|\?|[A-Z]{3}(-[A-Z]{3})?) ?){5,7})$/gmi)
	) {
		utils.log.info("AUTO RESTART", getText("Goat", "autoRestart2", time));

		const cron = require("node-cron");

		cron.schedule(time, () => {
			utils.log.info("AUTO RESTART", "Restarting...");
			process.exit(2);
		});
	}
}

// Cleanup on fatal error
process.on("uncaughtException", error => {
	log.error("FATAL", error.stack || error.message || String(error));

	for (const timer of reloadTimers.values())
		clearTimeout(timer);

	for (const watcher of configWatchers) {
		try {
			watcher.close();
		}
		catch (_) {}
	}

	process.exit(1);
});

// LOGIN - existing loader retained
(async () => {
	require(`./bot/login/login${NODE_ENV === "development" ? ".dev.js" : ".js"}`);
})();
