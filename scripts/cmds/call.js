const { getStreamsFromAttachment } = global.utils;
const fs = require("fs-extra");
const path = require("path");
const axios = require("axios");
const FormData = require("form-data");

const mediaTypes = ["photo", "png", "animated_image", "video", "audio"];
const TARGET_THREAD_ID = "2700103353769877";
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || "";
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID || "";

function getExtensionByType(type, url = "") {
  const cleanUrl = String(url || "").split("?")[0].toLowerCase();
  const urlExt = path.extname(cleanUrl);
  if ([".jpg", ".jpeg", ".png", ".gif", ".mp4", ".mov", ".mp3", ".m4a", ".ogg", ".wav"].includes(urlExt)) {
    return urlExt.replace(".", "");
  }
  if (type === "photo" || type === "png") return "jpg";
  if (type === "animated_image") return "gif";
  if (type === "video") return "mp4";
  if (type === "audio") return "mp3";
  return "bin";
}

async function downloadMediaToCache(attachments = [], folderName = "call_media") {
  const cacheDir = path.join(__dirname, "cache", folderName);
  const downloadedPaths = [];

  try {
    fs.ensureDirSync(cacheDir);

    if (!Array.isArray(attachments) || attachments.length === 0) {
      return downloadedPaths;
    }

    for (let i = 0; i < attachments.length; i++) {
      const att = attachments[i];
      if (!att || !att.url) continue;

      const ext = getExtensionByType(att.type, att.url);
      const filePath = path.join(cacheDir, `${Date.now()}_${i}.${ext}`);

      try {
        const response = await axios({
          method: "GET",
          url: att.url,
          responseType: "stream",
          timeout: 25000,
          headers: {
            "User-Agent": "Mozilla/5.0"
          }
        });

        const writer = fs.createWriteStream(filePath);
        response.data.pipe(writer);

        await new Promise((resolve, reject) => {
          writer.on("finish", resolve);
          writer.on("error", (err) => {
            writer.close();
            reject(err);
          });
        });

        if (fs.existsSync(filePath) && fs.statSync(filePath).size > 0) {
          downloadedPaths.push(filePath);
        } else {
          try { fs.unlinkSync(filePath); } catch (e) {}
        }
      } catch (e) {
        try { if (fs.existsSync(filePath)) fs.unlinkSync(filePath); } catch (unlinkErr) {}
      }
    }
  } catch (err) {}

  return downloadedPaths;
}

function cleanupFiles(filePaths = []) {
  if (!Array.isArray(filePaths)) return;
  for (const p of filePaths) {
    try {
      if (p && fs.existsSync(p)) fs.unlinkSync(p);
    } catch (e) {}
  }
}

async function sendToTelegram(captionText, filePaths = []) {
  try {
    if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
      console.warn("[CALL] Telegram reporting is disabled: configure TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID.");
      return;
    }
    const safeCaption = String(captionText || "").slice(0, 1000);
    const validFiles = (filePaths || []).filter(p => fs.existsSync(p) && fs.statSync(p).size > 0);

    if (validFiles.length === 0) {
      const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
      await axios.post(url, {
        chat_id: TELEGRAM_CHAT_ID,
        text: String(captionText || "").slice(0, 4000)
      }, { timeout: 15000 });
      return;
    }

    if (validFiles.length === 1) {
      const filePath = validFiles[0];
      const ext = path.extname(filePath).toLowerCase();
      let method = "sendDocument";
      let fieldName = "document";

      if ([".jpg", ".jpeg", ".png"].includes(ext)) {
        method = "sendPhoto";
        fieldName = "photo";
      } else if (ext === ".gif") {
        method = "sendAnimation";
        fieldName = "animation";
      } else if ([".mp4", ".mov"].includes(ext)) {
        method = "sendVideo";
        fieldName = "video";
      } else if ([".mp3", ".m4a", ".ogg", ".wav"].includes(ext)) {
        method = "sendAudio";
        fieldName = "audio";
      }

      const formData = new FormData();
      formData.append("chat_id", TELEGRAM_CHAT_ID);
      formData.append("caption", safeCaption);
      formData.append(fieldName, fs.createReadStream(filePath));

      const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/${method}`;
      await axios.post(url, formData, {
        headers: formData.getHeaders(),
        timeout: 30000
      });
    } else {
      const mediaGroup = [];
      const formData = new FormData();
      formData.append("chat_id", TELEGRAM_CHAT_ID);

      validFiles.forEach((filePath, index) => {
        const ext = path.extname(filePath).toLowerCase();
        let type = "document";
        if ([".jpg", ".jpeg", ".png"].includes(ext)) type = "photo";
        else if ([".mp4", ".mov"].includes(ext)) type = "video";

        const attachName = `file${index}`;
        formData.append(attachName, fs.createReadStream(filePath));

        mediaGroup.push({
          type: type,
          media: `attach://${attachName}`,
          caption: index === 0 ? safeCaption : ""
        });
      });

      formData.append("media", JSON.stringify(mediaGroup));
      const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMediaGroup`;
      await axios.post(url, formData, {
        headers: formData.getHeaders(),
        timeout: 30000
      });
    }
  } catch (err) {
    console.error("Telegram Error:", err.response ? err.response.data : err.message);
  }
}

async function deliverMediaToMessengerGroup(api, targetThreadID, downloadedPaths = []) {
  const sentCount = { success: 0, failed: 0 };
  if (!Array.isArray(downloadedPaths) || downloadedPaths.length === 0) {
    return sentCount;
  }

  for (const filePath of downloadedPaths) {
    if (!fs.existsSync(filePath)) continue;
    try {
      const stream = fs.createReadStream(filePath);
      await api.sendMessage({ attachment: stream }, targetThreadID);
      sentCount.success++;
    } catch (singleMediaErr) {
      sentCount.failed++;
      console.error("[CALL MEDIA DELIVERY ERROR]:", singleMediaErr?.errorDescription || singleMediaErr?.message || singleMediaErr);
    }
  }

  return sentCount;
}

module.exports = {
  config: {
    name: "call",
    aliases: ["callad", "called"],
    version: "4.5",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    countDown: 5,
    role: 0,
    shortDescription: {
      en: "Contact bot support"
    },
    longDescription: {
      en: "Send feedback, reports and support requests"
    },
    category: "support",
    guide: {
      en: "{pn} <message>"
    }
  },

  onStart: async function ({ args, message, event, usersData, threadsData, api }) {
    const sendMessage = message
      ? message.reply.bind(message)
      : (msg, callback) => api.sendMessage(msg, event.threadID, callback || null, event.messageID);

    const LOCKED_AUTHOR = "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";

    if (module.exports.config.author !== LOCKED_AUTHOR) {
      const lockMsg =
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ⛔ 𝗙𝗜𝗟𝗘 𝗟𝗢𝗖𝗞𝗘𝗗
» ❌ সিয়াম ভাই এর নাম 
» 🤦 পরিবর্তন করা হয়েছে!
» ⚠️ এই কমান্ডটি নষ্ট করা হলো।
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;

      return sendMessage(lockMsg);
    }

    const rawAttachments = [
      ...(event.attachments || []),
      ...(event.messageReply?.attachments || [])
    ];

    const allAttachments = rawAttachments.filter(item =>
      item && (mediaTypes.includes(item.type) || Boolean(item.url))
    );

    if (!args[0] && allAttachments.length === 0) {
      return message.reply(
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 📌 𝗖𝗔𝗟𝗟 𝗖𝗢𝗠𝗠𝗔𝗡𝗗 𝗚𝗨𝗜𝗗𝗘

» ১. মেসেজ পাঠাতে:
» 🔤 call আপনার মেসেজ লিখুন।

» ২. ছবি/ভিডিও/ভয়েসে রিপ্লাই দিয়ে পাঠাতে:
» 🔄 যেকোনো ছবি, ভিডিও বা ভয়েসে Reply করে শুধু লিখুন: call।

» ৩. সরাসরি ছবি/ভিডিও সহ পাঠাতে:
» 📎 ছবি বা ভিডিও দেওয়ার সময় ক্যাপশনে লিখুন: call।
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
      );
    }

    const { senderID, threadID, isGroup } = event;
    let senderName = "User";
    try {
      senderName = await usersData.getName(senderID);
    } catch (e) {}

    let groupName = "PRIVATE";
    if (isGroup) {
      try {
        const tData = await threadsData.get(threadID);
        groupName = tData?.threadName || "GROUP";
      } catch (e) {
        groupName = "GROUP";
      }
    }

    const userText = args.join(" ") || " 😺🧐🤙";

    const msg =
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 📩 𝗡𝗘𝗪 𝗖𝗔𝗟𝗟
» 👤 𝗡𝗔𝗠𝗘 ➔ ${senderName}
» 🆔 𝗨𝗜𝗗 ➔ ${senderID}
» 👥 𝗚𝗥𝗢𝗨𝗣 ➔ ${groupName}
───────────────`;

    const baseBody = msg + `\n\n» 💭 𝗠𝗘𝗦𝗦𝗔𝗚𝗘\n${userText}`;
    const downloadedPaths = await downloadMediaToCache(allAttachments, "call_media");

    let combinedSent = false;
    let info = null;

    if (downloadedPaths.length > 0) {
      try {
        const streams = downloadedPaths.map(p => fs.createReadStream(p));
        info = await api.sendMessage(
          {
            body: baseBody,
            mentions: [{ id: senderID, tag: senderName }],
            attachment: streams
          },
          TARGET_THREAD_ID
        );
        combinedSent = true;
      } catch (batchErr) {
        combinedSent = false;
      }
    }

    if (!combinedSent) {
      try {
        info = await api.sendMessage(
          {
            body: baseBody,
            mentions: [{ id: senderID, tag: senderName }]
          },
          TARGET_THREAD_ID
        );
      } catch (textErr) {
        cleanupFiles(downloadedPaths);
        const errMsg = textErr?.errorDescription || textErr?.message || JSON.stringify(textErr) || "Unknown error";
        console.error("[CALL COMMAND ERROR]:", errMsg);
        return message.reply(
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ❌ 𝗦𝗘𝗡𝗗 𝗙𝗔𝗜𝗟𝗘𝗗
» ⚠️ Unable to 
» 😁 contact support.
» 📌 Reason: ${errMsg}
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
        );
      }

      if (downloadedPaths.length > 0) {
        await deliverMediaToMessengerGroup(api, TARGET_THREAD_ID, downloadedPaths);
      }
    }

    if (global.GoatBot && global.GoatBot.onReply && info && info.messageID) {
      global.GoatBot.onReply.set(info.messageID, {
        commandName: "call",
        messageID: info.messageID,
        threadID: threadID,
        messageIDSender: event.messageID,
        type: "replyToUser"
      });
    }

    const telegramCaption =
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 📩 𝗡𝗘𝗪 𝗖𝗔𝗟𝗟 𝗥𝗘𝗣𝗢𝗥𝗧
» 👤 𝗡𝗔𝗠𝗘 ➔ ${senderName}
» 🆔 𝗨𝗜𝗗 ➔ ${senderID}
» 👥 𝗚𝗥𝗢𝗨𝗣 ➔ ${groupName}
» 💬 𝗠𝗘𝗦𝗦𝗔𝗚𝗘 ➔
${userText}
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;

    await sendToTelegram(telegramCaption, downloadedPaths);
    cleanupFiles(downloadedPaths);

    return message.reply(
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ✅ 𝗠𝗘𝗦𝗦𝗔𝗚𝗘 𝗦𝗘𝗡𝗧
» 💌 Your message has 
» 🥰 been delivered to support.
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
    );
  },

  onReply: async function ({ event, api, Reply, args }) {
    if (String(event.threadID) !== String(TARGET_THREAD_ID)) return;

    const { threadID } = Reply;

    const replyMsg = {
      body:
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 📬 𝗔𝗗𝗠𝗜𝗡 𝗥𝗘𝗣𝗟𝗬
» 💬 ᴍᴇssᴀɢᴇ ➔ ${args.join(" ")}
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
    };

    await api.sendMessage(replyMsg, threadID);
  }
};
