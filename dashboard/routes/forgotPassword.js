
const bcrypt = require("bcrypt");
const express = require("express");
const router = express.Router();

module.exports = function ({
	unAuthenticated,
	validateEmail,
	randomNumberApikey,
	transporter,
	generateEmailVerificationCode,
	expireVerifyCode,
	dashBoardData
}) {
	router.get("/", unAuthenticated, (req, res) => {
		res.render("forgot-password");
	});

	router.get("/submit-code", unAuthenticated, (req, res) => {
		const reset = req.session.resetPassword;

		if (!reset || Date.now() > reset.expiresAt)
			return res.redirect("/forgot-password");

		res.render("forgot-password-submit-code");
	});

	router.get("/new-password", unAuthenticated, (req, res) => {
		const reset = req.session.resetPassword;

		if (!reset || !reset.verified || Date.now() > reset.expiresAt)
			return res.redirect("/forgot-password");

		res.render("forgot-password-new-password");
	});

	router.post("/", unAuthenticated, async (req, res, next) => {
		try {
			const email = req.body.email;

			if (typeof email !== "string" || !validateEmail(email)) {
				req.flash("errors", { msg: "Địa chỉ email không hợp lệ" });
				return res.redirect("/forgot-password");
			}

			const user = await dashBoardData.get(email);

			if (!user) {
				req.flash("errors", { msg: "Không tìm thấy email này" });
				return res.redirect("/forgot-password");
			}

			const code = randomNumberApikey(6);

			if (!transporter)
				return res.status(503).send({ status: "error", message: "Email delivery is not configured." });

			await transporter.sendMail({
				from: "SIYAM HASAN Messenger Bot",
				to: email,
				subject: "Reset your password",
				html: generateEmailVerificationCode(
					code,
					"Xin chào, bạn đã yêu cầu reset mật khẩu tại Goat-Bot. Bên dưới là mã xác nhận của bạn."
				)
			});

			req.session.resetPassword = {
				email,
				code,
				verified: false,
				expiresAt: Date.now() + expireVerifyCode
			};

			req.session.save(err => {
				if (err)
					return next(err);

				res.redirect("/forgot-password/submit-code");
			});
		}
		catch (err) {
			next(err);
		}
	});

	router.post("/submit-code", unAuthenticated, async (req, res, next) => {
		try {
			const reset = req.session.resetPassword;
			const code = req.body.code;

			if (!reset || Date.now() > reset.expiresAt) {
				delete req.session.resetPassword;
				return res.redirect("/forgot-password");
			}

			if (typeof code !== "string" || code !== reset.code) {
				req.flash("errors", { msg: "Mã xác nhận không chính xác" });
				return res.redirect("/forgot-password/submit-code");
			}

			reset.verified = true;
			delete reset.code;

			req.session.save(err => {
				if (err)
					return next(err);

				res.redirect("/forgot-password/new-password");
			});
		}
		catch (err) {
			next(err);
		}
	});

	router.post("/new-password", unAuthenticated, async (req, res, next) => {
		try {
			const reset = req.session.resetPassword;

			if (!reset || !reset.verified || Date.now() > reset.expiresAt) {
				delete req.session.resetPassword;
				return res.redirect("/forgot-password");
			}

			const { password, password_confirmation } = req.body;

			if (
				typeof password !== "string" ||
				typeof password_confirmation !== "string"
			) {
				req.flash("errors", { msg: "Thông tin không hợp lệ" });
				return res.redirect("/forgot-password/new-password");
			}

			if (password !== password_confirmation) {
				req.flash("errors", { msg: "Mật khẩu không khớp" });
				return res.redirect("/forgot-password/new-password");
			}

			if (password.length < 6 || password.length > 128) {
				req.flash("errors", { msg: "Mật khẩu phải có ít nhất 6 ký tự" });
				return res.redirect("/forgot-password/new-password");
			}

			const hashPassword = await bcrypt.hash(password, 10);

			await dashBoardData.set(reset.email, {
				password: hashPassword
			});

			delete req.session.resetPassword;

			req.flash("success", {
				msg: "Đã thay đổi mật khẩu thành công"
			});

			req.session.save(err => {
				if (err)
					return next(err);

				res.redirect("/login");
			});
		}
		catch (err) {
			next(err);
		}
	});

	return router;
};
