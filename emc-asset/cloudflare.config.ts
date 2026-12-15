import { bindings, defineConfig } from "cf/config";

// 第一階段預覽：純靜態（資料存在瀏覽器內的 PGlite），尚未接後端。
// 第二階段接 Worker + D1 時，再加 entrypoint、DB 綁定與 runWorkerFirst: ["/api/*"]。
export default defineConfig({
	worker: {
		name: "emc-asset",
		compatibilityDate: "2025-01-01",
		entrypoint: "src/index.js",
		domains: ["asset.emc-art.com"],
		assets: {
			notFoundHandling: "single-page-application",
		},
		env: {
			ASSETS: bindings.assets(),
		},
	},
});
