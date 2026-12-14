import { bindings, defineConfig, exports, triggers } from "cf/config";

/**
 * Secret-like files were detected but not read or migrated: .dev.vars.example. Only `secrets.required` entries are migrated.
 * @see https://developers.cloudflare.com/workers/configuration/secrets/
 */

export default defineConfig({
	worker: {
		name: "machi-design-api",
		compatibilityDate: "2026-08-11",
		compatibilityFlags: [
			"nodejs_compat",
		],
		entrypoint: "src/index.ts",
		workersDev: true,
		previewUrls: true,
		observability: {
			enabled: true,
			headSamplingRate: 1,
			logs: {
				enabled: true,
				headSamplingRate: 1,
				invocationLogs: true,
				persist: true,
			},
		},
		domains: [
			"go.emc-art.com",
		],
		triggers: [
			triggers.fetch({
				pattern: "emc-art.com/*",
				zone: "emc-art.com",
			}),
			triggers.scheduled({
				schedule: "* * * * *",
			}),
		],
		env: {
			ENVIRONMENT: bindings.text("production"),
			MAINTENANCE_MODE: bindings.text("off"),
			ALLOWED_ORIGINS: bindings.text("https://emctaipeiart.github.io,https://emc-art.com,https://go.emc-art.com,http://127.0.0.1:8787,http://localhost:8787"),
			DATA_MIGRATION_OWNER: bindings.text("EMCtaipeiART"),
			DATA_MIGRATION_REPO: bindings.text("emc-design-data"),
			GITHUB_OWNER: bindings.text("EMCtaipeiART"),
			GITHUB_REPO: bindings.text("emc-design-data"),
			GITHUB_BRANCH: bindings.text("main"),
			CODE_GITHUB_OWNER: bindings.text("EMCtaipeiART"),
			CODE_GITHUB_REPO: bindings.text("EMCtaipeiART.github.io"),
			CODE_GITHUB_BRANCH: bindings.text("main"),
			GITHUB_DATABASE_PATH: bindings.text("backend/data/db.json"),
			GOOGLE_OAUTH_CLIENT_ID: bindings.text("501170620928-dh3e431763b4ah8crq7kirmsu8m17bdj.apps.googleusercontent.com"),
			GMAIL_OAUTH_CLIENT_ID: bindings.text("910684492076-ehgnu9u5sbgir0lm6pscdlaj0vgcsrpu.apps.googleusercontent.com"),
			ERP_BASE_URL: bindings.text("https://manage.emctaipei.com"),
			ERP_CLIENT_ID: bindings.text("oauth_n3gUqm5r84Mu"),
			ERP_REDIRECT_URI: bindings.text("https://emc-art.com"),
			ADMIN_LOGIN_ACCOUNTS: bindings.text("machi.chen@emctaipei.com"),
			SESSION_TTL_SECONDS: bindings.text("2592000"),
			UPLOAD_APPS_SCRIPT_URL: bindings.text("https://script.google.com/macros/s/AKfycbzgK-0G-MQ1xk3veoI19aFWgkRA6jvsMvFa2TPC8jax9sDf5GUCXUT9h-iqwu0VZDjZ/exec"),
			GITHUB_TOKEN: bindings.secret(),
			ERP_CLIENT_SECRET: bindings.secret(),
			ADMIN_LOGIN_PASSWORD: bindings.secret(),
			NAS_WATCHER_API_KEY: bindings.secret(),
			DATABASE_BACKUP_API_KEY: bindings.secret(),
			GMAIL_OAUTH_CLIENT_SECRET: bindings.secret(),
			COIN_SERVICE_KEY: bindings.secret(),
			DATABASE_COORDINATOR: bindings.durableObject({
				/**
				 * cf migrate: `DATABASE_COORDINATOR` binds to `DatabaseCoordinator`, which this Worker exports. Use `exports.DatabaseCoordinator` from `cloudflare:workers` (or `ctx.exports.DatabaseCoordinator`) instead: it's typed, and in a Preview it stays inside the Preview. Then remove `DATABASE_COORDINATOR` from `worker.env`.
				 * @see https://developers.cloudflare.com/workers/runtime-apis/context/#exports
				 */
				worker: "machi-design-api",
				exportName: "DatabaseCoordinator",
			}),
			DUEL_ROOM: bindings.durableObject({
				/**
				 * cf migrate: `DUEL_ROOM` binds to `DuelRoom`, which this Worker exports. Use `exports.DuelRoom` from `cloudflare:workers` (or `ctx.exports.DuelRoom`) instead: it's typed, and in a Preview it stays inside the Preview. Then remove `DUEL_ROOM` from `worker.env`.
				 * @see https://developers.cloudflare.com/workers/runtime-apis/context/#exports
				 */
				worker: "machi-design-api",
				exportName: "DuelRoom",
			}),
			HIDESEEK_ROOM: bindings.durableObject({
				/**
				 * cf migrate: `HIDESEEK_ROOM` binds to `HideSeekRoom`, which this Worker exports. Use `exports.HideSeekRoom` from `cloudflare:workers` (or `ctx.exports.HideSeekRoom`) instead: it's typed, and in a Preview it stays inside the Preview. Then remove `HIDESEEK_ROOM` from `worker.env`.
				 * @see https://developers.cloudflare.com/workers/runtime-apis/context/#exports
				 */
				worker: "machi-design-api",
				exportName: "HideSeekRoom",
			}),
			MINIGAME_BOARD: bindings.durableObject({
				/**
				 * cf migrate: `MINIGAME_BOARD` binds to `MinigameBoard`, which this Worker exports. Use `exports.MinigameBoard` from `cloudflare:workers` (or `ctx.exports.MinigameBoard`) instead: it's typed, and in a Preview it stays inside the Preview. Then remove `MINIGAME_BOARD` from `worker.env`.
				 * @see https://developers.cloudflare.com/workers/runtime-apis/context/#exports
				 */
				worker: "machi-design-api",
				exportName: "MinigameBoard",
			}),
			PIXEL_RELAY: bindings.durableObject({
				/**
				 * cf migrate: `PIXEL_RELAY` binds to `PixelRelay`, which this Worker exports. Use `exports.PixelRelay` from `cloudflare:workers` (or `ctx.exports.PixelRelay`) instead: it's typed, and in a Preview it stays inside the Preview. Then remove `PIXEL_RELAY` from `worker.env`.
				 * @see https://developers.cloudflare.com/workers/runtime-apis/context/#exports
				 */
				worker: "machi-design-api",
				exportName: "PixelRelay",
			}),
		},
		exports: {
			DatabaseCoordinator: exports.durableObject({
				storage: "sqlite",
			}),
			DuelRoom: exports.durableObject({
				storage: "sqlite",
			}),
			HideSeekRoom: exports.durableObject({
				storage: "sqlite",
			}),
			MinigameBoard: exports.durableObject({
				storage: "sqlite",
			}),
			PixelRelay: exports.durableObject({
				storage: "sqlite",
			}),
		},
	},
});
