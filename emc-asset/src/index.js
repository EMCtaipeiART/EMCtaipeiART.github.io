// 第一階段：只轉給靜態資源。第二階段在這裡加 /api/*（D1）。
export default {
	async fetch(request, env) {
		return env.ASSETS.fetch(request);
	},
};
