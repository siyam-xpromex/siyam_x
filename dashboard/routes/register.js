
const bcrypt = require("bcrypt");
const express = require("express");
const router = express.Router();

module.exports = function ({
	unAuthenticated,
	isWaitVerifyAccount,
	isVerifyRecaptcha,
	validateEmail,
	randomNumberApikey,
	transporter,
	generateEmailVerificationCode,
	dashBoardData,
	expireVerifyCode
}) {
	router.get("/", unAuthenticated, (req, res) => {
		res.render("register");
	});

	router.get("/submit-code", [unAuthenticated, isWaitVerifyAccount], (req, res) => {
		res.render("register-submit-code");
	});

	router.get("/resend-code", [unAuthenticated, isWaitVerifyAccount], (req, res) => {
		res.render("register-resend-code");
	});

	router.post("/", unAuthenticated, async (req, res, next) => {
		try {
			if (!await isVerifyRecaptcha(req.body["g-recaptcha-response"])) {
				return res.status(400).send({
					status: "error",
					message: "Captcha không hợp lệ"
				});
			}

			const { name, email, password, password_confirmation } = req.body;
			const errors = [];

			if (!name || !email || !password || !password_confirmation)
				errors.push({ msg: "Bạn chưa điền đủ thông tin" });

			if (typeof email !== "string" || !validateEmail(email))
				errors.push({ msg: "Địa chỉ email không hợp lệ" });

			if (typeof email === "string" && (email.length > 100 || email.length < 5))
				errors.push({ msg: "Địa chỉ email phải có độ dài từ 5 đến 100 ký tự" });

			if (typeof name === "string" && name.length > 100)
				errors.push({ msg: "Tên quá dài" });

			if (typeof password !== "string" || password.length < 6)
				errors.push({ msg: "Mật khẩu phải có ít nhất 6 ký tự" });

			if (password !== password_confirmation)
				errors.push({ msg: "Mật khẩu không khớp" });

			if (typeof email === "string" && await dashBoardData.get(email))
				errors.push({ msg: `Địa chỉ email ${email} đã được sử dụng` });

			if (errors.length) {
				return res.status(400).send({
					status: "error",
					errors
				});
			}

			const code = randomNumberApikey(6);

			if (!transporter)
				return res.status(503).send({ status: "error", message: "Email delivery is not configured." });

			await transporter.sendMail({
				from: "SIYAM HASAN Messenger Bot",
				to: email,
				subject: "Verify your account",
				html: generateEmailVerificationCode(code)
			});

			const hashPassword = await bcrypt.hash(password, 10);

			req.session.waitVerifyAccount = {
				email,
				name,
				password: hashPassword,
				code,
				expiresAt: Date.now() + expireVerifyCode
			};

			req.session.save(err => {
				if (err)
					return next(err);

				res.redirect("/register/submit-code");
			});
		}
		catch (err) {
			next(err);
		}
	});

	router.post("/resend-code", [unAuthenticated, isWaitVerifyAccount], async (req, res) => {
		try {
			const email = req.body.email;
			const pendingUser = req.session.waitVerifyAccount;

			if (!pendingUser)
				return res.redirect("/register");

			if (typeof email !== "string" || !validateEmail(email)) {
				req.flash("errors", { msg: "Địa chỉ email không hợp lệ" });
				return res.status(400).send({
					status: "error",
					message: "Địa chỉ email không hợp lệ"
				});
			}

			if (await dashBoardData.get(email)) {
				req.flash("errors", { msg: "Địa chỉ email này đã được sử dụng" });
				return res.redirect("/register/resend-code");
			}

			const code = randomNumberApikey(6);

			if (!transporter)
				return res.status(503).send({ status: "error", message: "Email delivery is not configured." });

			await transporter.sendMail({
				from: "SIYAM HASAN Messenger Bot",
				to: email,
				subject: "Verify your account",
				html: generateEmailVerificationCode(code)
			});

			pendingUser.email = email;
			pendingUser.code = code;
			pendingUser.expiresAt = Date.now() + expireVerifyCode;

			req.session.save(err => {
				if (err) {
					req.flash("errors", { msg: "Có lỗi xảy ra, vui lòng thử lại sau" });
					return res.redirect("/register/resend-code");
				}

				res.redirect("/register/submit-code");
			});
		}
		catch (err) {
			req.flash("errors", { msg: "Có lỗi xảy ra, vui lòng thử lại sau" });
			res.redirect("/register/resend-code");
		}
	});

	router.post("/submit-code", [unAuthenticated, isWaitVerifyAccount], async (req, res, next) => {
		try {
			const { code } = req.body;
			const { waitVerifyAccount } = req.session;

			if (!waitVerifyAccount)
				return res.redirect("/register");

			if (waitVerifyAccount.expiresAt && Date.now() > waitVerifyAccount.expiresAt) {
				delete req.session.waitVerifyAccount;
				req.flash("errors", { msg: "Verification code expired" });
				return res.redirect("/register");
			}

			if (typeof code !== "string" || code !== waitVerifyAccount.code) {
				req.flash("errors", { msg: "Code is not correct" });
				return res.redirect("/register/submit-code");
			}

			const userData = { ...waitVerifyAccount };
			delete userData.code;
			delete userData.expiresAt;

			delete req.session.waitVerifyAccount;

			const user = await dashBoardData.create(userData);
			const redirectLink = req.session.redirectTo || "/";

			req.logIn(user, err => {
				if (err)
					return next(err);

				delete req.session.redirectTo;
				req.flash("success", { msg: "Bạn đã đăng ký thành công" });

				req.session.save(sessionErr => {
					if (sessionErr)
						return next(sessionErr);

					res.redirect(redirectLink);
				});
			});
		}
		catch (err) {
			next(err);
		}
	});

	return router;
};
