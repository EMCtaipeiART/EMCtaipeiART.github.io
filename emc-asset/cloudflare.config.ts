import { bindings, defineConfig } from "cf/config";

// 密碼類 secret（SESSION_SECRET、ADMIN_PASSWORD、STAFF_PASSWORD）不放這裡，
// 用 `npx cf workers secrets update <名稱> --worker emc-asset`（或 wrangler secret put）設定。
export default defineConfig({
	worker: {
		name: "emc-asset",
		compatibilityDate: "2025-01-01",
		entrypoint: "src/index.js",
		domains: ["asset.emc-art.com"],
		assets: {
			notFoundHandling: "single-page-application",
			runWorkerFirst: ["/api/*"],
		},
		env: {
			DB: bindings.d1({
				name: "emc-asset",
				id: "08c36416-c480-4bde-86af-b7edc46d29c9",
			}),
			ASSETS: bindings.assets(),
		},
	},
});
