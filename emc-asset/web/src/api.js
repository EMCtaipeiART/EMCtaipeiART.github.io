export async function api(path, opt = {}) {
	const r = await fetch("/api" + path, { credentials: "same-origin", ...opt, headers: { "content-type": "application/json", ...(opt.headers || {}) } });
	const j = r.headers.get("content-type")?.includes("json") ? await r.json() : null;
	if (!r.ok) throw Object.assign(new Error(j?.error || "發生錯誤"), { status: r.status });
	return j;
}
export const STATUS = { in_use: "使用中", in_stock: "在庫", repair: "維修中", disposed: "已報廢" };
