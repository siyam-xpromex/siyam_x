
const axios = require("axios");

/**
 * Check whether a Facebook cookie still represents an authenticated session.
 * Network failures are retried and are never treated as proof that the
 * Facebook session itself has expired.
 *
 * @param {string} cookie Cookie string
 * @param {string} userAgent Browser user agent
 * @returns {Promise<boolean>} Whether the session is authenticated
 */
module.exports = async function (cookie, userAgent) {
	const headers = {
		cookie,
		"user-agent": userAgent || "Mozilla/5.0 (Linux; Android 12; M2102J20SG) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/101.0.0.0 Mobile Safari/537.36",
		"accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8",
		"accept-language": "en-US,en;q=0.9",
		"upgrade-insecure-requests": "1"
	};

	for (let attempt = 0; attempt < 3; attempt++) {
		try {
			const response = await axios({
				url: "https://mbasic.facebook.com/settings",
				method: "GET",
				headers,
				timeout: 12000,
				maxRedirects: 5,
				validateStatus: status => status >= 200 && status < 500
			});

			const html = typeof response.data === "string" ? response.data : "";
			const finalUrl = response.request?.res?.responseUrl || "";
			const redirectedToLogin = /\/login(?:\.php|\/|\?|$)/i.test(finalUrl);
			const hasAuthenticatedMarker =
				html.includes("/privacy/xcs/action/logging/") ||
				html.includes("/notifications.php?") ||
				html.includes('href="/login/save-password-interstitial');

			if (response.status >= 500 || response.status === 429) {
				if (attempt < 2) {
					await new Promise(resolve => setTimeout(resolve, 1500 * (attempt + 1)));
					continue;
				}
				return false;
			}

			if (redirectedToLogin)
				return false;

			return hasAuthenticatedMarker;
		}
		catch (error) {
			const transient = !error.response || error.code === "ECONNABORTED" ||
				["ECONNRESET", "ETIMEDOUT", "EAI_AGAIN", "ENOTFOUND", "EHOSTUNREACH"].includes(error.code);

			if (!transient || attempt === 2)
				return false;

			await new Promise(resolve => setTimeout(resolve, 1500 * (attempt + 1)));
		}
	}

	return false;
};
