import { bindings, defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "emc-lens-shop",
		compatibilityDate: "2025-01-01",
		entrypoint: "src/index.js",
		placement: {
			mode: "smart",
		},
		assets: {
			notFoundHandling: "single-page-application",
			runWorkerFirst: [
				"/api/*",
				"/g/*",
			],
		},
		domains: [
			"shop.emc-art.com",
		],
		env: {
			MAIL_FROM: bindings.text("EMC 團購小幫手 <shop@emc-art.com>"),
			REPLY_TO: bindings.text("machi.chen@emctaipei.com"),
			SITE_URL: bindings.text("https://shop.emc-art.com"),
			DB: bindings.d1({
				name: "emc-lens-shop",
				id: "49d89c5b-6e38-4a75-b1ff-daaef7c3a147",
			}),
			ASSETS: bindings.assets(),
		},
	},
});
