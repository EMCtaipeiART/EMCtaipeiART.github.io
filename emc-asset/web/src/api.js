export async function api(path, opt = {}) {
	const r = await fetch("/api" + path, { credentials: "same-origin", ...opt, headers: { "content-type": "application/json", ...(opt.headers || {}) } });
	const j = r.headers.get("content-type")?.includes("json") ? await r.json() : null;
	if (!r.ok) throw Object.assign(new Error(j?.error || "發生錯誤"), { status: r.status });
	return j;
}
export const STATUS = { in_use: "使用中", in_stock: "在庫", repair: "維修中", disposed: "已報廢" };

// 資料庫時間是 UTC，顯示一律換成台北時間
export const tw = (s) => { if (!s) return ""; const d = new Date(String(s).replace(" ", "T") + "Z"); return isNaN(d) ? String(s) : new Date(d.getTime() + 8 * 3600e3).toISOString().slice(0, 16).replace("T", " "); };
export const ACTION_ZH = { create: "入庫", import: "匯入", edit: "編輯", issue: "領用", return: "歸還", loan: "借出", repair: "報修", repair_done: "維修完成", disposal: "報廢申請", disposed: "報廢", handover: "交接" };
