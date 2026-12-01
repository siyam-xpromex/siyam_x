
const { createCanvas, loadImage, registerFont } = require("canvas");
const GIFEncoder = require("gifencoder");
const axios = require("axios");
const fs = require("fs");
const path = require("path");

let designQueue = [];

module.exports = {
  config: {
    name: "love4",
    version: "4.0.0",
    author: "Siyam Hasan",
    countDown: 10,
    role: 0,
    shortDescription: "Animated Love Card",
    longDescription: "Create HD animated romantic GIF cards",
    category: "fun",
    guide: "{pn} [mention/reply/UID]"
  },

  onStart: async function ({ api, event, args }) {
    const { threadID, messageID, senderID } = event;

    const W = 900;
    const H = 600;

    const fontPath = path.join(
      __dirname,
      "fonts",
      "NotoSansBengali-Regular.ttf"
    );

    let banglaFont = false;

    if (fs.existsSync(fontPath)) {
      try {
        registerFont(fontPath, {
          family: "LoveBangla"
        });
        banglaFont = true;
      } catch (e) {}
    }

    const FONT = banglaFont ? "LoveBangla" : "Arial";

    const captions = [
      [
        "🥰 আরে বাহ! কী সুন্দর জুটি!",
        "তোমাদের দুজনকে একসাথে",
        "সত্যিই অনেক বেশি মানিয়েছে! ❤️"
      ],
      [
        "🤣 ঘটনা কী! প্রেমের গন্ধ পাচ্ছি!",
        "মনে হচ্ছে একজন আরেকজনকে",
        "মনে মনে অনেক আগেই ভালোবেসেছে! 🙈"
      ],
      [
        "👀 এই জুটি দেখে সন্দেহ হচ্ছে!",
        "মুখে কিছু না বললেও",
        "মনের মধ্যে অনেক কিছু চলছে! 😂"
      ],
      [
        "🌸 আহা! কী সুন্দর একটা জুটি!",
        "পাশাপাশি তোমাদের দুজনকে",
        "একদম পারফেক্ট লাগছে! 💗"
      ],
      [
        "💍 বিয়ের তারিখটা কবে জানাবে?",
        "আমরা কিন্তু দাওয়াতের অপেক্ষায়",
        "মিষ্টি খাওয়াতে ভুলে যেও না! 😂"
      ],
      [
        "🤫 গোপন খবর ফাঁস হয়ে গেল!",
        "তোমাদের চোখের ভাষা দেখে",
        "মনে হচ্ছে কিছু একটা চলছে! 👀"
      ],
      [
        "😭 আবারও একটা জুটি তৈরি হলো!",
        "তোমরা প্রেম করো আর আমরা",
        "সিঙ্গেলরা শুধু দেখি! 🤣"
      ],
      [
        "🎬 এই জুটি নিয়ে সিনেমা বানানো উচিত!",
        "নায়ক-নায়িকা দুজনকেই মানিয়েছে",
        "শুধু পরিচালক খুঁজে পাওয়া বাকি! 😂"
      ],
      [
        "❤️ তোমাদের জুটি একদম আগুন!",
        "একজন যদি হয় চাঁদ",
        "অন্যজন নিশ্চয়ই তার আলো! 🌙"
      ],
      [
        "😂 তোমাদের দুজনকে দেখে মনে হচ্ছে",
        "প্রেমের ক্লাসে ভর্তি হয়েছো",
        "আর স্যারও তোমাদের দুজন! 🤣"
      ],
      [
        "💘 Cupid আজকে খুশিতে পাগল!",
        "তোমাদের দুজনকে একসাথে দেখে",
        "তার কাজ সফল মনে হচ্ছে! 😍"
      ],
      [
        "🙈 এত লজ্জা কিসের বলো?",
        "নাম দুটো পাশাপাশি আসতেই",
        "প্রেমের নোটিফিকেশন চলে এলো! ❤️"
      ],
      [
        "🤣 একজন অনলাইন হলেই অন্যজন অনলাইন!",
        "এটা কি কাকতালীয় ঘটনা",
        "নাকি অন্য কোনো ব্যাপার আছে? 👀"
      ],
      [
        "🌹 ফুলের মতো সুন্দর জুটি!",
        "তোমাদের দুজনের গল্পটা",
        "এভাবেই সুন্দর থাকুক! 💗"
      ],
      [
        "😂 গ্রুপে আর লুকিয়ে লাভ নেই!",
        "তোমাদের দুজনের কেমিস্ট্রি",
        "সবাই বুঝে গেছে! 🤣"
      ],
      [
        "💞 একজনের হাসি অন্যজনের সুখ!",
        "তোমাদের এই মিষ্টি জুটিটা",
        "সারাজীবন এমনই থাকুক! 🥰"
      ],
      [
        "👀 Admin-এর চোখ এড়াবে না!",
        "তোমাদের দুজনের মধ্যে",
        "কিছু একটা তো আছেই! 😂"
      ],
      [
        "💍 আংটি কেনার প্রস্তুতি নাও!",
        "তোমাদের জুটি দেখে মনে হচ্ছে",
        "বিয়ের সময় খুব বেশি দূরে নয়! 🤣"
      ],
      [
        "🔥 এত সুন্দর ম্যাচিং কীভাবে?",
        "তোমাদের দুজনকে একসাথে দেখে",
        "মনটাই ভালো হয়ে গেল! ❤️"
      ],
      [
        "😂 একজনের নাম আরেকজনের পাশে!",
        "দেখতে দেখতে মনে হচ্ছে",
        "প্রেমের নতুন অধ্যায় শুরু! 💗"
      ],
      [
        "🥹 কী মায়াবী একটা জুটি!",
        "তোমাদের দুজনের হাসি যেন",
        "একই গল্পের দুটি পৃষ্ঠা! ❤️"
      ],
      [
        "🤣 প্রেমের বাজারে নতুন জুটি!",
        "এবার শুধু ঘোষণা দেওয়াটা বাকি",
        "আমরা কিন্তু সব বুঝে গেছি! 👀"
      ],
      [
        "💗 তোমাদের দুজনের ভাগ্য ভালো!",
        "এমন সুন্দর জুটি পেতে হলে",
        "ভাগ্যও একটু বেশি লাগে! 🌹"
      ],
      [
        "😂 একসাথে ছবি তুললে কেমন হয়?",
        "দুজনের জুটি এত সুন্দর",
        "ক্যামেরাও লজ্জা পাবে! 📸"
      ],
      [
        "🙈 কার মনে কার বসবাস?",
        "নাম দুটো পাশাপাশি আসতেই",
        "রহস্যটা আরও বেড়ে গেল! ❤️"
      ],
      [
        "🌙 চাঁদ আর তারার মতো জুটি!",
        "একজন ছাড়া অন্যজনকে",
        "একটু অসম্পূর্ণ লাগে! 💞"
      ],
      [
        "🤣 তোমাদের দেখে মনে হচ্ছে",
        "প্রেমের গল্পটা অনেক পুরোনো",
        "শুধু আমাদের জানানো হয়নি! 😂"
      ],
      [
        "❤️ এই জুটি ভাঙা নিষেধ!",
        "তোমাদের দুজনের হাসিখুশি",
        "মুহূর্তগুলো অটুট থাকুক! 🥰"
      ],
      [
        "💘 প্রেমের অ্যালার্ট চালু হয়েছে!",
        "তোমাদের দুজনের নাম দেখেই",
        "হার্টবিট বেড়ে গেল! 😂"
      ],
      [
        "😂 সিঙ্গেলদের জন্য দুঃসংবাদ!",
        "আরেকটা সুন্দর জুটি তৈরি হলো",
        "সবাই মিলে অভিনন্দন জানাও! ❤️"
      ],
      [
        "🌹 তোমাদের জুটি সত্যিই অসাধারণ!",
        "একসাথে তোমাদের দেখে",
        "ভালোবাসার গল্প মনে পড়ে! 💗"
      ],
      [
        "👑 গ্রুপের নতুন Love Birds!",
        "দুজনকে একসাথে মানিয়েছে",
        "একদম রাজা-রানির মতো! ❤️"
      ]
    ];

    const random = (a, b) =>
      Math.random() * (b - a) + a;

    const pick = arr =>
      arr[Math.floor(Math.random() * arr.length)];

    const send = text =>
      api.sendMessage(text, threadID, messageID);

    function getDesign() {
      if (designQueue.length === 0) {
        designQueue = [0, 1, 2].sort(
          () => Math.random() - 0.5
        );
      }

      return designQueue.shift();
    }

    function getUserInfo(uid) {
      return new Promise((resolve, reject) => {
        api.getUserInfo(uid, (err, result) => {
          if (err) return reject(err);

          const info =
            result?.[uid] ||
            result?.[String(uid)] ||
            null;

          if (!info) {
            return reject(
              new Error("User information unavailable: " + uid)
            );
          }

          resolve(info);
        });
      });
    }

    async function getHDProfile(info, uid) {
      const urls = [
        `https://graph.facebook.com/${uid}/picture?width=720&height=720`,
        `https://graph.facebook.com/${uid}/picture?type=large`,
        info?.profileUrl,
        info?.thumbSrc,
        info?.photoUrl
      ];

      const uniqueUrls = [...new Set(
        urls.filter(
          url => typeof url === "string" && url.startsWith("http")
        )
      )];

      for (const url of uniqueUrls) {
        try {
          const response = await axios.get(url, {
            responseType: "arraybuffer",
            timeout: 20000,
            maxRedirects: 8,
            headers: {
              "User-Agent": "Mozilla/5.0",
              "Accept": "image/avif,image/webp,image/apng,image/*,*/*"
            }
          });

          const contentType =
            response.headers["content-type"] || "";

          if (!contentType.startsWith("image/")) continue;

          const buffer = Buffer.from(response.data);

          if (buffer.length < 1000) continue;

          const image = await loadImage(buffer);

          if (image.width >= 100 && image.height >= 100) {
            return image;
          }
        } catch (error) {}
      }

      throw new Error(
        "HD profile image unavailable for UID: " + uid
      );
    }

    function getName(info, uid) {
      let name = info?.name || info?.firstName;

      if (!name) {
        name = "User " + String(uid).slice(-6);
      }

      if (!banglaFont && /[^\x00-\x7F]/.test(name)) {
        return "User " + String(uid).slice(-6);
      }

      return String(name).slice(0, 25);
    }

    function rounded(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
    }

    function fitText(ctx, text, maxWidth, size) {
      let s = size;

      while (s > 12) {
        ctx.font = `bold ${s}px "${FONT}"`;

        if (ctx.measureText(text).width <= maxWidth) {
          break;
        }

        s--;
      }

      return s;
    }

    function background(ctx, design, frame) {
      let g;

      if (design === 0) {
        g = ctx.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, "#16002d");
        g.addColorStop(0.5, "#50004d");
        g.addColorStop(1, "#100027");
      } else if (design === 1) {
        g = ctx.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, "#020b28");
        g.addColorStop(0.5, "#123b73");
        g.addColorStop(1, "#16002e");
      } else {
        g = ctx.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, "#3a0b20");
        g.addColorStop(0.5, "#82334d");
        g.addColorStop(1, "#18091d");
      }

      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      for (let i = 0; i < 14; i++) {
        const x = (i * 113 + frame * 0.7) % W;
        const y = (i * 79 + frame * 0.4) % H;

        ctx.fillStyle = design === 1
          ? "rgba(100,180,255,0.15)"
          : "rgba(255,120,200,0.12)";

        ctx.beginPath();
        ctx.arc(
          x,
          y,
          25 + Math.sin(frame * 0.08 + i) * 10,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }

    function drawBorder(ctx, design, frame) {
      ctx.save();

      rounded(ctx, 24, 24, 852, 552, 34);

      if (design === 0) {
        ctx.strokeStyle = "#ff31c8";
        ctx.shadowColor = "#ff00cc";
      } else if (design === 1) {
        ctx.strokeStyle = "#55dfff";
        ctx.shadowColor = "#168aff";
      } else {
        ctx.strokeStyle = "#ffd28c";
        ctx.shadowColor = "#ffb347";
      }

      ctx.lineWidth = 5;
      ctx.shadowBlur = 25;
      ctx.stroke();

      const colors = design === 1
        ? ["#00eaff", "#b18cff", "#ffffff"]
        : design === 2
          ? ["#ffd28c", "#ff78a9", "#ffffff"]
          : ["#ff00cc", "#00ffff", "#ffffff"];

      colors.forEach((color, i) => {
        const p = (frame * 12 + i * 290) % 700;

        ctx.beginPath();
        ctx.moveTo(60 + p, 27);
        ctx.lineTo(160 + p, 27);
        ctx.strokeStyle = color;
        ctx.shadowColor = color;
        ctx.lineWidth = 3;
        ctx.stroke();
      });

      ctx.restore();
    }

    function drawAvatar(ctx, image, x, y, radius, frame, color, design) {
      ctx.save();

      ctx.shadowColor = color;
      ctx.shadowBlur = 30;

      ctx.beginPath();
      ctx.arc(x, y, radius + 12, 0, Math.PI * 2);
      ctx.strokeStyle = color;
      ctx.lineWidth = 5;
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.translate(x, y);
      ctx.rotate(frame * 0.035);

      const ringColors = design === 1
        ? ["#00eaff", "#ffffff", "#718cff", "#b18cff"]
        : design === 2
          ? ["#ffd28c", "#fff1c8", "#ff78a9", "#ffffff"]
          : ["#ff00cc", "#00ffff", "#ffdd00", "#ff3366"];

      ringColors.forEach((c, i) => {
        ctx.beginPath();
        ctx.arc(
          0,
          0,
          radius + 7,
          i * Math.PI / 2,
          i * Math.PI / 2 + Math.PI * 0.8
        );

        ctx.strokeStyle = c;
        ctx.lineWidth = 4;
        ctx.stroke();
      });

      ctx.rotate(-frame * 0.035);

      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.clip();

      ctx.fillStyle = "#250035";
      ctx.fillRect(-radius, -radius, radius * 2, radius * 2);

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      const scale = Math.max(
        (radius * 2) / image.width,
        (radius * 2) / image.height
      );

      const iw = image.width * scale;
      const ih = image.height * scale;

      ctx.drawImage(
        image,
        -iw / 2,
        -ih / 2,
        iw,
        ih
      );

      ctx.restore();

      ctx.save();

      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 5;
      ctx.shadowColor = color;
      ctx.shadowBlur = 22;

      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }

    function drawName(ctx, name, x, y, color) {
      ctx.save();

      const size = fitText(ctx, name, 280, 34);

      ctx.font = `bold ${size}px "${FONT}"`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = color;
      ctx.shadowBlur = 22;

      ctx.fillText(name, x, y);

      ctx.restore();
    }

    function drawPetal(ctx, x, y, rotation, size, design) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);

      ctx.fillStyle = design === 2
        ? "rgba(255,205,150,0.85)"
        : "rgba(255,75,160,0.85)";

      ctx.beginPath();
      ctx.ellipse(
        0, 0, size, size * 0.55,
        0, 0, Math.PI * 2
      );

      ctx.fill();
      ctx.restore();
    }

    function drawFrame(ctx, data, frame, design) {
      background(ctx, design, frame);
      drawBorder(ctx, design, frame);

      const title = design === 0
        ? "LOVE CONNECTION"
        : design === 1
          ? "TWO HEARTS ONE STORY"
          : "ETERNAL LOVE";

      const subtitle = design === 0
        ? "A SPECIAL MOMENT FOR TWO HEARTS"
        : design === 1
          ? "WRITTEN IN THE STARS"
          : "A BEAUTIFUL ROMANTIC MOMENT";

      ctx.textAlign = "center";

      ctx.save();
      ctx.font = "bold 43px Arial";
      ctx.fillStyle = design === 2 ? "#ffe0ad" : "#ffffff";
      ctx.shadowColor = design === 1 ? "#00c8ff" : "#ff00bb";
      ctx.shadowBlur = 25;
      ctx.fillText(title, W / 2, 95);
      ctx.restore();

      ctx.save();
      ctx.font = "20px Arial";
      ctx.fillStyle = "#ffd3e9";
      ctx.fillText(subtitle, W / 2, 130);
      ctx.restore();

      ctx.save();

      const lines = data.caption;

      lines.forEach((line, i) => {
        const size = fitText(ctx, line, 810, 25);

        ctx.font = `bold ${size}px "${FONT}"`;
        ctx.fillStyle = "#ffffff";
        ctx.shadowColor = design === 1 ? "#00d9ff" : "#ff00cc";
        ctx.shadowBlur = 16;

        ctx.fillText(line, W / 2, 180 + i * 34);
      });

      ctx.restore();

      const leftX = 280;
      const rightX = 620;
      const avatarY = 345;

      const leftColor = design === 1
        ? "#00dfff"
        : design === 2
          ? "#ffd28c"
          : "#ff32c8";

      const rightColor = design === 1
        ? "#a18cff"
        : design === 2
          ? "#ff78a9"
          : "#00eaff";

      drawAvatar(
        ctx,
        data.image1,
        leftX,
        avatarY,
        88,
        frame,
        leftColor,
        design
      );

      drawAvatar(
        ctx,
        data.image2,
        rightX,
        avatarY,
        88,
        -frame,
        rightColor,
        design
      );

      ctx.save();

      const scale = 1 + Math.sin(frame * 0.2) * 0.12;

      ctx.translate(W / 2, avatarY);
      ctx.scale(scale, scale);

      ctx.font = "bold 65px Arial";
      ctx.fillStyle = design === 2 ? "#ffd28c" : "#ff4ebd";
      ctx.shadowColor = "#ff1493";
      ctx.shadowBlur = 25;
      ctx.fillText("♥", 0, 20);

      ctx.restore();

      drawName(ctx, data.name1, leftX, 465, leftColor);
      drawName(ctx, data.name2, rightX, 465, rightColor);

      ctx.save();

      const bar = ctx.createLinearGradient(190, 0, 710, 0);

      if (design === 0) {
        bar.addColorStop(0, "#ff1493");
        bar.addColorStop(0.5, "#a855f7");
        bar.addColorStop(1, "#00eaff");
      } else if (design === 1) {
        bar.addColorStop(0, "#00dfff");
        bar.addColorStop(0.5, "#718cff");
        bar.addColorStop(1, "#d5aaff");
      } else {
        bar.addColorStop(0, "#ffd28c");
        bar.addColorStop(0.5, "#ff78a9");
        bar.addColorStop(1, "#fff1c8");
      }

      rounded(ctx, 190, 505, 520, 13, 8);

      ctx.fillStyle = bar;
      ctx.shadowColor = design === 1 ? "#00dfff" : "#ff00cc";
      ctx.shadowBlur = 22;
      ctx.fill();

      ctx.restore();

      ctx.save();

      ctx.font = "bold 18px Arial";
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = "#ff00cc";
      ctx.shadowBlur = 15;

      ctx.fillText(
        "OWNER SIYAM HASAN",
        W / 2,
        555
      );

      ctx.restore();

      data.petals.forEach(p => {
        const y = (p.y + frame * p.speed) % H;

        drawPetal(
          ctx,
          p.x + Math.sin(frame * 0.08 + p.phase) * 35,
          y,
          frame * 0.05 + p.rotation,
          p.size,
          design
        );
      });

      for (let i = 0; i < 35; i++) {
        const x = (i * 137 + frame * 2) % W;
        const y = (i * 83 + frame * 3) % H;

        ctx.fillStyle = design === 1
          ? "rgba(160,210,255,0.7)"
          : "rgba(255,255,255,0.55)";

        ctx.beginPath();
        ctx.arc(
          x,
          y,
          1.5 + Math.sin(frame * 0.1 + i),
          0,
          Math.PI * 2
        );

        ctx.fill();
      }
    }

    try {
      let targetID;

      if (
        event.type === "message_reply" &&
        event.messageReply?.senderID
      ) {
        targetID = event.messageReply.senderID;
      } else if (
        event.mentions &&
        Object.keys(event.mentions).length
      ) {
        targetID = Object.keys(event.mentions)[0];
      } else {
        targetID = args.find(x => /^\d+$/.test(x));
      }

      if (!targetID) {
        return send(
          "💗 কাউকে Mention করো, UID দাও অথবা তার মেসেজে Reply দিয়ে love4 লেখো!"
        );
      }

      if (String(targetID) === String(senderID)) {
        return send(
          "😂 নিজের সাথে নিজের Love বানানো যায় না!"
        );
      }

      const [user1, user2] = await Promise.all([
        getUserInfo(senderID),
        getUserInfo(targetID)
      ]);

      const [image1, image2] = await Promise.all([
        getHDProfile(user1, senderID),
        getHDProfile(user2, targetID)
      ]);

      const name1 = getName(user1, senderID);
      const name2 = getName(user2, targetID);

      const caption = pick(captions);
      const design = getDesign();

      const data = {
        name1,
        name2,
        image1,
        image2,
        caption,
        petals: Array.from({ length: 45 }, () => ({
          x: random(20, W - 20),
          y: random(0, H),
          speed: random(2, 6),
          phase: random(0, 10),
          rotation: random(0, 6),
          size: random(5, 11)
        }))
      };

      const output = path.join(
        __dirname,
        `love4_${Date.now()}.gif`
      );

      await send(
        "💞 তোমাদের দুজনের HD Love Card তৈরি হচ্ছে..."
      );

      const canvas = createCanvas(W, H);
      const ctx = canvas.getContext("2d");

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      const encoder = new GIFEncoder(W, H);
      const writeStream = fs.createWriteStream(output);

      encoder.createReadStream().pipe(writeStream);

      encoder.start();
      encoder.setRepeat(0);
      encoder.setDelay(75);
      encoder.setQuality(1);

      for (let frame = 0; frame < 45; frame++) {
        drawFrame(ctx, data, frame, design);
        encoder.addFrame(ctx);
      }

      encoder.finish();

      await new Promise((resolve, reject) => {
        writeStream.on("finish", resolve);
        writeStream.on("error", reject);
      });

      const messageBody =
        `💗 ${name1} ❤️ ${name2}\n\n` +
        caption.join("\n") +
        "\n\n👑 OWNER SIYAM HASAN";

      await new Promise((resolve, reject) => {
        const attachment = fs.createReadStream(output);

        attachment.on("error", reject);

        api.sendMessage(
          {
            body: messageBody,
            attachment
          },
          threadID,
          err => {
            fs.unlink(output, () => {});

            if (err) reject(err);
            else resolve();
          },
          messageID
        );
      });

    } catch (error) {
      console.error("LOVE4 ERROR:", error);

      return send("❌ Love Card তৈরি করা যায়নি। আবার চেষ্টা করো।");
    }
  }
};
