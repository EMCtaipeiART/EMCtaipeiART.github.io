// EMC Asset API（D1）。未設定密碼 secret 時一律拒絕（fail closed）。
const enc = new TextEncoder();
const json = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...h } });
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

async function hmac(secret, msg) {
	const k = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
	return b64u(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
}
function safeEq(a, b) {
	if (a.length !== b.length) return false;
	let d = 0;
	for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
	return d === 0;
}
async function makeToken(env, role, name) {
	const body = b64u(enc.encode(JSON.stringify({ role, name, exp: Date.now() + 12 * 3600e3 })));
	return body + "." + (await hmac(env.SESSION_SECRET, body));
}
async function readSession(req, env) {
	if (!env.SESSION_SECRET) return null;
	const m = /(?:^|; )ea=([^;]+)/.exec(req.headers.get("cookie") || "");
	if (!m) return null;
	const [body, sig] = m[1].split(".");
	if (!sig || !safeEq(sig, await hmac(env.SESSION_SECRET, body))) return null;
	try {
		const s = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(body.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0))));
		return s.exp > Date.now() ? s : null;
	} catch { return null; }
}
const STATUSES = ["in_use", "in_stock", "repair", "disposed"];
const FIELDS = ["asset_no", "category", "name", "brand", "model", "qty", "vendor", "purchase_date", "price", "warranty", "location", "custodian", "department", "status", "note"];
// 匯入的分頁名稱 → 正式類別（新增分頁時沿用原名）
const CATEGORY_MAP = { "相機、攝影器材": "攝影器材", "攝影器材與直播設備清單": "攝影器材", "燈具器材": "燈光器材", "對講機器材": "對講與收音器材", "電腦清單": "電腦設備", "桌機、筆電": "電腦設備", "電腦螢幕": "電腦設備", "已報廢_桌機、筆電": "電腦設備", "辦公室器材清單": "辦公設備", "承揚辦公室": "辦公設備", "活動道具清單": "活動道具", "器材": "器材設備（待分類）", "器材與設備清單": "器材設備（待分類）", "設備": "器材設備（待分類）" };
const NAME_CAT = [[/路由|交換器|switch|AP |無線基地|網路|NAS|防火牆/i, "網路設備"], [/線|轉接|延長線|充電|電源|轉換|讀卡|記憶卡|隨身碟|硬碟|支架|腳架|背帶/i, "線材與配件"], [/投影|電視|喇叭|音響|麥克風|螢幕|會議|視訊|HDMI/i, "視聽與會議設備"], [/冰箱|微波|烤箱|咖啡|飲水|電鍋|吸塵|風扇|暖氣|冷氣|除濕|熱水壺/, "家電與生活設備"], [/燈/, "燈光器材"], [/相機|鏡頭|攝影|GoPro|空拍/i, "攝影器材"], [/筆電|電腦|主機|平板|iPad|鍵盤|滑鼠/i, "電腦設備"]];
const refineCat = (cat, name) => { if (cat !== "器材設備（待分類）") return cat; const h = NAME_CAT.find(([re]) => re.test(name || "")); return h ? h[1] : cat; };
const normCat = (c) => (c && CATEGORY_MAP[String(c).trim()]) || c;
const defaultStatus = (custodian, category) => (custodian && String(custodian).trim()) || category === "辦公設備" ? "in_use" : "in_stock";
const SN = { in_use: "使用中", in_stock: "在庫", repair: "維修中", disposed: "已報廢" };
const MASTER = ["category", "brand", "department", "location", "custodian", "vendor"];
const clip = (v, n = 500) => (v == null ? null : String(v).slice(0, n));

// ── 資料待補規則（依類別，見 cat_rules；沒設定的類別預設只要求位置）──
const EMP = (f) => `(a.${f} IS NULL OR TRIM(a.${f})='')`;
const VALID_DATE = "COALESCE(a.warranty,'') GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'";
const GAP_FROM = "FROM assets a LEFT JOIN cat_rules r ON r.category=a.category WHERE a.status!='disposed'";
// 多關鍵字（空白分隔）：每個字詞都要在名稱／編號／品牌／型號／保管人／位置／類別／部門其中之一出現
const SEARCH_COLS = ["name", "asset_no", "brand", "model", "custodian", "location", "category", "department"];
function searchWhere(q, a, w) {
	for (const t of String(q || "").split(/\s+/).filter(Boolean).slice(0, 6)) {
		a.push(`%${t}%`); const i = a.length;
		w.push("(" + SEARCH_COLS.map((c) => `${c} LIKE ?${i}`).join(" OR ") + ")");
	}
}
const GAP = {
	location: `${EMP("location")} AND (COALESCE(r.need_location,1)=1 OR (COALESCE(r.need_custodian,0)=1 AND a.status='in_stock'))`,
	custodian: `${EMP("custodian")} AND COALESCE(r.need_custodian,0)=1 AND a.status='in_use'`,
	warranty: `COALESCE(r.need_warranty,0)=1 AND NOT (${VALID_DATE})`,
};
const WARR_OK = `${VALID_DATE} AND a.warranty>date('now','+8 hours','+60 days')`;

// ── 統一狀態規則：資產狀態與借用／維修紀錄一起更新 ──
async function statusCtx(DB) {
	const [l, r] = await Promise.all([
		DB.prepare("SELECT id,asset_id,who FROM records WHERE kind='loan' AND status='open'").all(),
		DB.prepare("SELECT id,asset_id FROM records WHERE kind='repair' AND status='open'").all(),
	]);
	return { loans: new Map(l.results.map((x) => [x.asset_id, x])), repairs: new Map(r.results.map((x) => [x.asset_id, x])) };
}
// row: {id,status}；回傳 {error} 或 {stmts}（含資產狀態、紀錄收尾、異動紀錄）
function planStatus(DB, row, to, ctx, actor, tag = "") {
	if (row.status === to) return { stmts: [] };
	const loan = ctx.loans.get(row.id), rep = ctx.repairs.get(row.id);
	if (loan && (to === "in_stock" || to === "disposed" || to === "repair")) return { error: `目前借給「${loan.who}」，請先歸還` };
	const st = [DB.prepare("UPDATE assets SET status=?,updated_at=datetime('now') WHERE id=?").bind(to, row.id)];
	const ev = (a, d) => DB.prepare("INSERT INTO events(asset_id,action,detail,actor) VALUES(?,?,?,?)").bind(row.id, a, d, actor);
	st.push(ev("edit", `狀態：${SN[row.status]} → ${SN[to]}${tag}`));
	if (to === "repair" && !rep) st.push(DB.prepare("INSERT INTO records(kind,asset_id,status,a,prev,actor) VALUES('repair',?,'open','（由狀態變更建立，請補故障說明）',?,?)").bind(row.id, row.status, actor));
	if (to !== "repair" && rep) st.push(DB.prepare("UPDATE records SET status='closed',closed_at=datetime('now'),note=COALESCE(note,'')||'狀態手動變更為'||? WHERE id=?").bind(SN[to], rep.id));
	if (to === "disposed") st.push(DB.prepare("UPDATE records SET status='closed',closed_at=datetime('now'),note='資產已報廢' WHERE kind='disposal' AND status='open' AND asset_id=?").bind(row.id));
	return { stmts: st };
}

export default {
	async fetch(req, env) {
		const url = new URL(req.url);
		const p = url.pathname;
		if (!p.startsWith("/api/")) return env.ASSETS.fetch(req);
		const sess = await readSession(req, env);

		if (p === "/api/login" && req.method === "POST") {
			const { password, name } = await req.json().catch(() => ({}));
			if (!env.SESSION_SECRET || !password) return json({ error: "尚未設定登入密碼" }, 503);
			let role = null;
			if (env.ADMIN_PASSWORD && safeEq(String(password), env.ADMIN_PASSWORD)) role = "admin";
			else if (env.STAFF_PASSWORD && safeEq(String(password), env.STAFF_PASSWORD)) role = "staff";
			if (!role) return json({ error: "密碼不正確" }, 401);
			const tok = await makeToken(env, role, clip(name, 40) || (role === "admin" ? "管理部" : "同仁"));
			return json({ ok: true, role }, 200, { "set-cookie": `ea=${tok}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=43200` });
		}
		if (p === "/api/logout") return json({ ok: true }, 200, { "set-cookie": "ea=; Path=/; Max-Age=0" });
		if (p === "/api/me") return sess ? json({ role: sess.role, name: sess.name }) : json({ error: "未登入" }, 401);
		if (!sess) return json({ error: "未登入" }, 401);
		const admin = sess.role === "admin";
		const DB = env.DB;
		let m;

		if (p === "/api/assets" && req.method === "GET") {
			const q = (url.searchParams.get("q") || "").trim();
			const cat = url.searchParams.get("category"), st = url.searchParams.get("status");
			const page = Math.max(1, +url.searchParams.get("page") || 1), size = Math.min(100, +url.searchParams.get("size") || 50);
			const w = [], a = [];
			searchWhere(q, a, w);
			if (cat) { w.push(`category = ?${a.length + 1}`); a.push(cat); }
			if (st) { w.push(`status = ?${a.length + 1}`); a.push(st); }
			const wf = url.searchParams.get("w");
			const GDW = "warranty GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'";
			if (wf === "soon") w.push(`status!='disposed' AND ${GDW} AND warranty>=date('now','+8 hours') AND warranty<=date('now','+8 hours','+60 days')`);
			if (wf === "expired") w.push(`status!='disposed' AND ${GDW} AND warranty<date('now','+8 hours')`);
			const SORTS = { name: "name", holder: "COALESCE(custodian, location, '')", status: "status", category: "category" };
			const sk = SORTS[url.searchParams.get("sort")], dir = url.searchParams.get("dir") === "desc" ? "DESC" : "ASC";
			const order = sk ? `${sk} ${dir}, id` : wf ? "warranty, id" : "category, id";
			const where = w.length ? "WHERE " + w.join(" AND ") : "";
			const [rows, total, cats, sts] = await DB.batch([
				DB.prepare(`SELECT id,asset_no,category,name,brand,model,qty,location,custodian,status,image_id,warranty,(SELECT who FROM records WHERE kind='loan' AND status='open' AND asset_id=assets.id LIMIT 1) loan_who,(SELECT a FROM records WHERE kind='loan' AND status='open' AND asset_id=assets.id LIMIT 1) loan_due FROM assets ${where} ORDER BY ${order} LIMIT ${size} OFFSET ${(page - 1) * size}`).bind(...a),
				DB.prepare(`SELECT COUNT(*) n FROM assets ${where}`).bind(...a),
				DB.prepare("SELECT category, COUNT(*) n FROM assets GROUP BY category ORDER BY category"),
				DB.prepare("SELECT status, COUNT(*) n FROM assets GROUP BY status"),
			]);
			return json({ rows: rows.results, total: total.results[0].n, categories: cats.results, statuses: sts.results });
		}


		if (p === "/api/assets/bulk" && req.method === "POST") {
			if (!admin) return json({ error: "需要管理權限" }, 403);
			const { ids, status, filter } = await req.json().catch(() => ({}));
			if (!STATUSES.includes(status)) return json({ error: "參數不正確" }, 400);
			let targets;
			if (filter) {
				const w = ["status!=?1"], a = [status];
				if (filter.q) searchWhere(filter.q, a, w);
				if (filter.category) { w.push(`category = ?${a.length + 1}`); a.push(String(filter.category)); }
				if (filter.status) { w.push(`status = ?${a.length + 1}`); a.push(String(filter.status)); }
				if (w.length < 2) return json({ error: "請先設定篩選條件" }, 400);
				targets = (await DB.prepare(`SELECT id,status,name FROM assets WHERE ${w.join(" AND ")} LIMIT 1000`).bind(...a).all()).results;
			} else {
				if (!Array.isArray(ids) || !ids.length || ids.length > 200) return json({ error: "參數不正確" }, 400);
				const clean = ids.map(Number).filter((n) => Number.isInteger(n) && n > 0);
				targets = (await DB.prepare(`SELECT id,status,name FROM assets WHERE id IN (${clean.map(() => "?").join(",")})`).bind(...clean).all()).results;
			}
			const ctx = await statusCtx(DB), stmts = [], skipped = [];
			let n = 0;
			for (const t of targets) {
				const pl = planStatus(DB, t, status, ctx, sess.name, "（批次）");
				if (pl.error) { skipped.push({ id: t.id, name: t.name, reason: pl.error }); continue; }
				if (pl.stmts.length) { stmts.push(...pl.stmts); n++; }
			}
			for (let i = 0; i < stmts.length; i += 90) await DB.batch(stmts.slice(i, i + 90));
			return json({ ok: true, n, skipped });
		}
		if (p === "/api/assets" && req.method === "POST") {
			if (!admin) return json({ error: "需要管理權限" }, 403);
			const b = await req.json().catch(() => ({}));
			if (!b.name || !String(b.name).trim()) return json({ error: "請填寫資產名稱" }, 400);
			const no = clip(b.asset_no, 60);
			const key = no ? `${clip(b.category, 60) || "手動"}|${no}` : `手動#${crypto.randomUUID()}`;
			if (no && (await DB.prepare("SELECT 1 FROM assets WHERE key=? OR asset_no=?").bind(key, no).first())) return json({ error: `資產編號「${no}」已被使用，請換一個（自動編號會避開已用的號碼）` }, 409);
			if (!clip(b.category, 60)) return json({ error: "請選擇類別" }, 400);
			const st = STATUSES.includes(b.status) ? b.status : "in_stock";
			const spEntries = b.spec && typeof b.spec === "object" ? Object.entries(b.spec).filter(([k, v]) => String(k).trim() && v != null && String(v).trim() !== "").slice(0, 40) : [];
			const spec = spEntries.length ? JSON.stringify(Object.fromEntries(spEntries.map(([k, v]) => [String(k).trim().slice(0, 40), String(v).slice(0, 300)]))) : null;
			let img = b.image_id == null ? null : +b.image_id;
			if (img !== null && !(Number.isInteger(img) && (await DB.prepare("SELECT 1 FROM images WHERE id=?").bind(img).first()))) return json({ error: "圖片不存在" }, 400);
			const ins = await DB.prepare("INSERT INTO assets(key,asset_no,category,name,brand,model,qty,vendor,purchase_date,price,warranty,location,custodian,department,status,note,spec,image_id,source) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'手動入庫')")
				.bind(key, no, clip(b.category, 60) || "手動", clip(b.name, 200), clip(b.brand), clip(b.model), clip(b.qty, 40), clip(b.vendor), clip(b.purchase_date, 20), clip(b.price, 40), clip(b.warranty), clip(b.location), clip(b.custodian), clip(b.department), st, clip(b.note, 2000), spec, img).run();
			await DB.prepare("INSERT INTO events(asset_id,action,detail,actor) VALUES(?,?,?,?)").bind(ins.meta.last_row_id, "create", "手動入庫", sess.name).run();
			return json({ id: ins.meta.last_row_id });
		}
		if ((m = /^\/api\/assets\/(\d+)\/(issue|return)$/.exec(p)) && req.method === "POST") {
			if (!admin) return json({ error: "需要管理權限" }, 403);
			const id = +m[1], cur = await DB.prepare("SELECT status,custodian FROM assets WHERE id=?").bind(id).first();
			if (!cur) return json({ error: "找不到" }, 404);
			if (m[2] === "issue") {
				const b = await req.json().catch(() => ({}));
				if (!b.custodian) return json({ error: "請填寫領用人" }, 400);
				if (cur.custodian && cur.custodian !== b.custodian && !b.transfer) return json({ error: `目前由「${cur.custodian}」保管，請確認要轉移` }, 409);
				if (cur.status === "disposed" || cur.status === "repair") return json({ error: "此資產目前不能領用" }, 409);
				const lo = await DB.prepare("SELECT who FROM records WHERE kind='loan' AND status='open' AND asset_id=?").bind(id).first();
				if (lo) return json({ error: `目前借給「${lo.who}」，請先歸還` }, 409);
				await DB.batch([
					DB.prepare("UPDATE assets SET custodian=?,department=COALESCE(?,department),status='in_use',updated_at=datetime('now') WHERE id=?").bind(clip(b.custodian, 60), clip(b.department, 60), id),
					DB.prepare("INSERT INTO events(asset_id,action,detail,actor) VALUES(?,?,?,?)").bind(id, "issue", `領用人：${clip(b.custodian, 60)}`, sess.name),
				]);
			} else {
				const lo = await DB.prepare("SELECT who FROM records WHERE kind='loan' AND status='open' AND asset_id=?").bind(id).first();
				if (lo) return json({ error: `目前借給「${lo.who}」，請先歸還` }, 409);
				if (cur.status === "repair" || cur.status === "disposed") return json({ error: "此資產目前不是使用中，不能辦理歸還" }, 409);
				await DB.batch([
					DB.prepare("UPDATE assets SET custodian=NULL,status='in_stock',updated_at=datetime('now') WHERE id=?").bind(id),
					DB.prepare("INSERT INTO events(asset_id,action,detail,actor) VALUES(?,?,?,?)").bind(id, "return", `歸還（原保管人：${cur.custodian || "—"}）`, sess.name),
				]);
			}
			return json({ ok: true });
		}
		if ((m = /^\/api\/assets\/(\d+)$/.exec(p))) {
			const id = +m[1];
			if (req.method === "GET") {
				const r = await DB.prepare("SELECT * FROM assets WHERE id=?").bind(id).first();
				if (!r) return json({ error: "找不到" }, 404);
				const ev = await DB.prepare("SELECT action,detail,actor,at FROM events WHERE asset_id=? ORDER BY id DESC LIMIT 100").bind(id).all();
				const [loan, repair] = await Promise.all([
					DB.prepare("SELECT id,who,a AS due,created_at FROM records WHERE kind='loan' AND status='open' AND asset_id=? LIMIT 1").bind(id).first(),
					DB.prepare("SELECT id,a AS issue,who AS vendor,created_at FROM records WHERE kind='repair' AND status='open' AND asset_id=? LIMIT 1").bind(id).first(),
				]);
				return json({ asset: r, events: ev.results, loan, repair });
			}
			if (req.method === "PATCH") {
				if (!admin) return json({ error: "需要管理權限" }, 403);
				const b = await req.json().catch(() => ({}));
				const sets = [], a = [], ch = [];
				const cur = await DB.prepare("SELECT * FROM assets WHERE id=?").bind(id).first();
				if (!cur) return json({ error: "找不到" }, 404);
				const LBL = { name: "名稱", asset_no: "編號", category: "類別", brand: "品牌", model: "型號", qty: "數量", vendor: "採購單位", purchase_date: "採購日期", price: "金額", warranty: "保固", location: "位置", custodian: "保管人", department: "部門", status: "狀態", note: "備註", spec: "其他欄位", image: "圖片" };
				const diffs = [];
				let extra = [];
				if ("status" in b) {
					if (!STATUSES.includes(b.status)) return json({ error: "狀態不正確" }, 400);
					if (b.status !== cur.status) {
						const pl = planStatus(DB, { id, status: cur.status }, b.status, await statusCtx(DB), sess.name);
						if (pl.error) return json({ error: pl.error }, 409);
						extra = pl.stmts;
					}
				}
				if ("asset_no" in b && clip(b.asset_no) && clip(b.asset_no) !== cur.asset_no && (await DB.prepare("SELECT name FROM assets WHERE asset_no=? AND id!=?").bind(clip(b.asset_no), id).first())) return json({ error: `資產編號「${clip(b.asset_no)}」已被其他資產使用` }, 409);
				for (const f of ["name", "asset_no", "category", "brand", "model", "qty", "vendor", "purchase_date", "price", "warranty", "location", "custodian", "department", "note"]) {
					if (f === "name" && b.name != null && !String(b.name).trim()) return json({ error: "名稱不可空白" }, 400);
					if (!(f in b)) continue;
					if (f === "status" && !STATUSES.includes(b[f])) return json({ error: "狀態不正確" }, 400);
					const nv = clip(b[f]) === "" ? null : clip(b[f]);
					if ((cur[f] ?? null) === nv) continue;
					diffs.push(`${LBL[f]}：${f === "status" ? SN[cur[f]] : clip(cur[f], 40) ?? "空"} → ${f === "status" ? SN[nv] : clip(nv, 40) ?? "空"}`);
					sets.push(`${f}=?`); a.push(nv); ch.push(f);
				}
				if ("spec" in b) {
					const sp = b.spec && typeof b.spec === "object" ? Object.entries(b.spec).filter(([k, v]) => String(k).trim() && v != null && String(v).trim() !== "").slice(0, 40) : [];
					sets.push("spec=?"); a.push(sp.length ? JSON.stringify(Object.fromEntries(sp.map(([k, v]) => [String(k).trim().slice(0, 40), String(v).slice(0, 300)]))) : null); ch.push("spec"); diffs.push("其他欄位已修改");
				}
				let oldImg = null;
				if ("image_id" in b) {
					const nid = b.image_id == null ? null : +b.image_id;
					if (nid !== null && !(Number.isInteger(nid) && (await DB.prepare("SELECT 1 FROM images WHERE id=?").bind(nid).first()))) return json({ error: "圖片不存在" }, 400);
					oldImg = (await DB.prepare("SELECT image_id FROM assets WHERE id=?").bind(id).first())?.image_id ?? null;
					if ((cur.image_id ?? null) !== nid) { sets.push("image_id=?"); a.push(nid); ch.push("image"); diffs.push("圖片已更換"); }
				}
				if (ch.includes("custodian") && !("status" in b) && cur.status === "in_stock" && clip(b.custodian)) { sets.push("status=?"); a.push("in_use"); diffs.push("狀態：在庫 → 使用中（已指定保管人）"); }
				if (!sets.length && !extra.length) return json({ ok: true, unchanged: true });
				await DB.batch([
					...(sets.length ? [
						DB.prepare(`UPDATE assets SET ${sets.join(",")}, updated_at=datetime('now') WHERE id=?`).bind(...a, id),
						DB.prepare("INSERT INTO events(asset_id,action,detail,actor) VALUES(?,?,?,?)").bind(id, "edit", clip(diffs.join("；"), 480), sess.name)] : []),
					...extra,
				]);
				// 舊圖若已沒有任何資產使用就刪除（匯入時同一張圖可能被多筆共用）
				if (oldImg && "image_id" in b && oldImg !== b.image_id) {
					const still = await DB.prepare("SELECT 1 FROM assets WHERE image_id=? LIMIT 1").bind(oldImg).first();
					if (!still) await DB.prepare("DELETE FROM images WHERE id=?").bind(oldImg).run();
				}
				return json({ ok: true });
			}
		}
		if ((m = /^\/api\/img\/(\d+)$/.exec(p))) {
			const wantThumb = url.searchParams.get("t") === "1";
			const r = await DB.prepare(wantThumb ? "SELECT mime, COALESCE(thumb, data) AS data FROM images WHERE id=?" : "SELECT mime,data FROM images WHERE id=?").bind(+m[1]).first();
			if (!r) return new Response("not found", { status: 404 });
			const bytes = r.data instanceof ArrayBuffer ? new Uint8Array(r.data) : Uint8Array.from(r.data);
			return new Response(bytes, { headers: { "content-type": r.mime, "cache-control": "private, max-age=31536000, immutable" } });
		}
		if (p === "/api/thumbs" && req.method === "GET") {
			if (!admin) return json({ error: "需要管理權限" }, 403);
			const r = await DB.prepare("SELECT id FROM images WHERE thumb IS NULL ORDER BY id LIMIT 40").all();
			const left = await DB.prepare("SELECT COUNT(*) n FROM images WHERE thumb IS NULL").first();
			return json({ ids: r.results.map((x) => x.id), left: left.n });
		}
		if ((m = /^\/api\/thumb\/(\d+)$/.exec(p)) && req.method === "PUT") {
			if (!admin) return json({ error: "需要管理權限" }, 403);
			const buf = await req.arrayBuffer();
			if (!buf.byteLength || buf.byteLength > 80e3) return json({ error: "縮圖不合規格" }, 400);
			await DB.prepare("UPDATE images SET thumb=? WHERE id=?").bind(buf, +m[1]).run();
			return json({ ok: true });
		}
		if (p === "/api/import/image" && req.method === "POST") {
			if (!admin) return json({ error: "需要管理權限" }, 403);
			const mime = req.headers.get("content-type") || "image/jpeg";
			const buf = await req.arrayBuffer();
			if (!buf.byteLength || buf.byteLength > 1.5e6 || !/^image\//.test(mime)) return json({ error: "圖片不合規格" }, 400);
			const r = await DB.prepare("INSERT INTO images(mime,data) VALUES(?,?)").bind(mime, buf).run();
			return json({ id: r.meta.last_row_id });
		}
		if (p === "/api/import/rows" && req.method === "POST") {
			if (!admin) return json({ error: "需要管理權限" }, 403);
			const { rows, source } = await req.json().catch(() => ({}));
			if (!Array.isArray(rows) || rows.length > 100) return json({ error: "資料格式不正確" }, 400);
			let added = 0, updated = 0;
			for (const r of rows) {
				if (!r.key || !r.name) continue;
				const ex = await DB.prepare("SELECT id,image_id FROM assets WHERE key=?").bind(r.key).first();
				const vals = FIELDS.map((f) => clip(r[f], f === "note" ? 2000 : 500));
				vals[FIELDS.indexOf("category")] = refineCat(normCat(vals[FIELDS.indexOf("category")]), vals[FIELDS.indexOf("name")]);
				if (!STATUSES.includes(vals[FIELDS.indexOf("status")]) || (!ex && vals[FIELDS.indexOf("status")] === "in_use" && !r.statusExplicit)) vals[FIELDS.indexOf("status")] = defaultStatus(vals[FIELDS.indexOf("custodian")], vals[FIELDS.indexOf("category")]);
				const spec = r.spec && Object.keys(r.spec).length ? JSON.stringify(r.spec).slice(0, 4000) : null;
				if (ex) {
					// 重複上傳：更新資料，但不覆蓋人工改過的狀態／保管人
					await DB.prepare(`UPDATE assets SET asset_no=?,category=?,name=?,brand=?,model=?,qty=?,vendor=?,purchase_date=?,price=?,warranty=?,location=COALESCE(location,?),custodian=COALESCE(custodian,?),department=?,note=?,spec=?,image_id=COALESCE(?,image_id),source=?,updated_at=datetime('now') WHERE id=?`)
						.bind(vals[0], vals[1], vals[2], vals[3], vals[4], vals[5], vals[6], vals[7], vals[8], vals[9], vals[10], vals[11], vals[12], vals[14], spec, r.image_id ?? null, clip(source, 100), ex.id).run();
					updated++;
				} else {
					const ins = await DB.prepare(`INSERT INTO assets(key,${FIELDS.join(",")},spec,image_id,source) VALUES(?,${FIELDS.map(() => "?").join(",")},?,?,?)`)
						.bind(clip(r.key, 200), ...vals, spec, r.image_id ?? null, clip(source, 100)).run();
					await DB.prepare("INSERT INTO events(asset_id,action,detail,actor) VALUES(?,?,?,?)").bind(ins.meta.last_row_id, "import", clip(source, 100), sess.name).run();
					added++;
				}
			}
			return json({ added, updated });
		}
		// ───── 第二、三階段：借用／維修／盤點／報廢／總覽／報表／設定 ─────
		if (p === "/api/records" && req.method === "GET") {
			const kind = url.searchParams.get("kind"), st = url.searchParams.get("status"), ref = +url.searchParams.get("ref") || null;
			if (!["loan", "repair", "disposal", "audit", "audit_item", "handover"].includes(kind)) return json({ error: "參數不正確" }, 400);
			const w = ["r.kind=?1"], a = [kind];
			if (st) { w.push(`r.status=?${a.length + 1}`); a.push(st); }
			if (ref) { w.push(`r.ref=?${a.length + 1}`); a.push(ref); }
			const rows = await DB.prepare(`SELECT r.*, ls.name AS set_name, s.name AS asset_name, s.asset_no, s.category, s.location, s.custodian AS asset_custodian, s.department AS asset_department, s.status AS asset_status, s.image_id,
				(SELECT COUNT(*) FROM records i WHERE i.ref=r.id AND i.kind='audit_item') AS n_all,
				(SELECT COUNT(*) FROM records i WHERE i.ref=r.id AND i.kind='audit_item' AND i.status='pending') AS n_pending,
				(SELECT COUNT(*) FROM records i WHERE i.ref=r.id AND i.kind='audit_item' AND i.status='missing') AS n_missing
				FROM records r LEFT JOIN assets s ON s.id=r.asset_id LEFT JOIN loan_sets ls ON r.kind='loan' AND ls.id=r.ref WHERE ${w.join(" AND ")} ORDER BY (r.status IN ('open','pending')) DESC, r.id DESC LIMIT 500`).bind(...a).all();
			return json({ rows: rows.results });
		}
		if (p === "/api/records" && req.method === "POST") {
			if (!admin) return json({ error: "需要管理權限" }, 403);
			const b = await req.json().catch(() => ({}));
			const ev = (id, action, detail) => DB.prepare("INSERT INTO events(asset_id,action,detail,actor) VALUES(?,?,?,?)").bind(id, action, clip(detail, 300), sess.name);
			if (b.kind === "audit") {
				const name = clip(b.a, 100); if (!name) return json({ error: "請填寫盤點名稱" }, 400);
				const cat = clip(b.cat ?? b.b, 60) || null, loc = clip(b.loc, 60) || null, dept = clip(b.dept, 60) || null;
				const label = [cat, loc && "位置：" + loc, dept && "部門：" + dept].filter(Boolean).join("／") || null;
				const r = await DB.prepare("INSERT INTO records(kind,status,a,b,note,actor) VALUES('audit','open',?,?,?,?)").bind(name, label, JSON.stringify({ cat, loc, dept }), sess.name).run();
				const tid = r.meta.last_row_id;
				const cond = ["status!='disposed'"], ca = [tid, sess.name];
				if (cat) { ca.push(cat); cond.push(`category=?${ca.length}`); }
				if (loc) { ca.push(loc); cond.push(`location=?${ca.length}`); }
				if (dept) { ca.push(dept); cond.push(`department=?${ca.length}`); }
				await DB.prepare(`INSERT INTO records(kind,asset_id,ref,status,actor) SELECT 'audit_item',id,?1,'pending',?2 FROM assets WHERE ${cond.join(" AND ")}`).bind(...ca).run();
				return json({ id: tid });
			}
			const aid = +b.asset_id, asset = Number.isInteger(aid) ? await DB.prepare("SELECT id,status,name FROM assets WHERE id=?").bind(aid).first() : null;
			if (!asset) return json({ error: "請先選擇資產" }, 400);
			if (b.kind === "loan") {
				if (asset.status === "disposed") return json({ error: "已報廢的資產不能借用" }, 400);
				if (asset.status === "repair") return json({ error: "維修中的資產不能借出，請等維修完成" }, 409);
				if (await DB.prepare("SELECT 1 FROM records WHERE kind='disposal' AND status='open' AND asset_id=?").bind(aid).first()) return json({ error: "這項資產有待核准的報廢申請，不能借出" }, 409);
				if (!clip(b.who)) return json({ error: "請填寫借用人" }, 400);
				const dueD = clip(b.a, 20), todayTw = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
				if (!/^\d{4}-\d{2}-\d{2}$/.test(dueD || "")) return json({ error: "請填寫預計歸還日" }, 400);
				if (dueD < todayTw) return json({ error: "預計歸還日不能早於今天" }, 400);
				if (await DB.prepare("SELECT 1 FROM records WHERE kind='loan' AND status='open' AND asset_id=?").bind(aid).first()) return json({ error: "這項資產目前已借出" }, 409);
				const r = await DB.prepare("INSERT INTO records(kind,asset_id,status,who,a,note,prev,actor) VALUES('loan',?,'open',?,?,?,?,?)").bind(aid, clip(b.who, 60), clip(b.a, 20), clip(b.note, 500), asset.status, sess.name).run();
				await DB.batch([DB.prepare("UPDATE assets SET status='in_use',updated_at=datetime('now') WHERE id=?").bind(aid), ev(aid, "loan", `借出給 ${clip(b.who, 60)}，預計 ${clip(b.a, 20) || "未定"} 歸還`)]);
				return json({ id: r.meta.last_row_id });
			}
			if (b.kind === "repair") {
				if (asset.status === "disposed") return json({ error: "已報廢的資產不能報修" }, 400);
				if (!clip(b.a)) return json({ error: "請填寫故障說明" }, 400);
				const lo = await DB.prepare("SELECT who FROM records WHERE kind='loan' AND status='open' AND asset_id=?").bind(aid).first();
				if (lo) return json({ error: `目前借給「${lo.who}」，請先歸還再報修` }, 409);
				if (await DB.prepare("SELECT 1 FROM records WHERE kind='repair' AND status='open' AND asset_id=?").bind(aid).first()) return json({ error: "這項資產已有進行中的維修" }, 409);
				const r = await DB.prepare("INSERT INTO records(kind,asset_id,status,who,a,note,prev,actor) VALUES('repair',?,'open',?,?,?,?,?)").bind(aid, clip(b.who, 80), clip(b.a, 500), clip(b.note, 500), asset.status, sess.name).run();
				await DB.batch([DB.prepare("UPDATE assets SET status='repair',updated_at=datetime('now') WHERE id=?").bind(aid), ev(aid, "repair", `報修：${clip(b.a, 100)}`)]);
				return json({ id: r.meta.last_row_id });
			}
			if (b.kind === "disposal") {
				if (asset.status === "disposed") return json({ error: "這項資產已報廢" }, 400);
				if (!clip(b.a)) return json({ error: "請填寫報廢原因" }, 400);
				if (await DB.prepare("SELECT 1 FROM records WHERE kind='disposal' AND status='open' AND asset_id=?").bind(aid).first()) return json({ error: "已有待核准的報廢申請" }, 409);
				const r = await DB.prepare("INSERT INTO records(kind,asset_id,status,who,a,actor) VALUES('disposal',?,'open',?,?,?)").bind(aid, clip(b.who, 60) || sess.name, clip(b.a, 500), sess.name).run();
				await ev(aid, "disposal", `申請報廢：${clip(b.a, 100)}`).run();
				return json({ id: r.meta.last_row_id });
			}
			return json({ error: "參數不正確" }, 400);
		}
		if ((m = /^\/api\/records\/(\d+)$/.exec(p)) && req.method === "DELETE") {
			if (!admin) return json({ error: "需要管理權限" }, 403);
			const r = await DB.prepare("SELECT kind FROM records WHERE id=?").bind(+m[1]).first();
			if (!r) return json({ error: "找不到" }, 404);
			if (r.kind !== "audit") return json({ error: "只有盤點任務可以刪除" }, 400);
			await DB.batch([DB.prepare("DELETE FROM records WHERE kind='audit_item' AND ref=?").bind(+m[1]), DB.prepare("DELETE FROM records WHERE id=?").bind(+m[1])]);
			return json({ ok: true });
		}
		if ((m = /^\/api\/records\/(\d+)$/.exec(p)) && req.method === "PATCH") {
			if (!admin) return json({ error: "需要管理權限" }, 403);
			const id = +m[1], b = await req.json().catch(() => ({}));
			const r = await DB.prepare("SELECT * FROM records WHERE id=?").bind(id).first();
			if (!r) return json({ error: "找不到" }, 404);
			const ev = (aid, action, detail) => DB.prepare("INSERT INTO events(asset_id,action,detail,actor) VALUES(?,?,?,?)").bind(aid, action, clip(detail, 300), sess.name);
			const close = (st) => DB.prepare("UPDATE records SET status=?,closed_at=datetime('now') WHERE id=?").bind(st, id);
			if (r.kind === "audit_item") {
				if (!["found", "missing", "pending"].includes(b.status)) return json({ error: "參數不正確" }, 400);
				await DB.prepare("UPDATE records SET status=?,note=?,closed_at=datetime('now') WHERE id=?").bind(b.status, clip(b.note, 300), id).run();
				return json({ ok: true });
			}
			if (r.status !== "open") return json({ error: "這筆已結案" }, 409);
			if (r.kind === "audit" || r.kind === "handover") {
				await DB.prepare("UPDATE records SET status='closed',closed_at=datetime('now') WHERE id=?").bind(id).run();
				return json({ ok: true });
			}
			if (r.kind === "loan") {
				await DB.batch([close("closed"), ev(r.asset_id, "return", `${r.who} 已歸還`),
					DB.prepare("UPDATE assets SET status='in_stock',updated_at=datetime('now') WHERE id=? AND status='in_use' AND ?='in_stock' AND (custodian IS NULL OR TRIM(custodian)='')").bind(r.asset_id, r.prev || "")]);
				return json({ ok: true });
			}
			if (r.kind === "repair") {
				const ass = await DB.prepare("SELECT custodian FROM assets WHERE id=?").bind(r.asset_id).first();
				const back = r.prev === "in_use" || r.prev === "in_stock" ? r.prev : (ass?.custodian ? "in_use" : "in_stock");
				const to = STATUSES.includes(b.status) && b.status !== "repair" ? b.status : back;
				await DB.batch([
					DB.prepare("UPDATE records SET status='closed',closed_at=datetime('now'),b=?,note=COALESCE(?,note) WHERE id=?").bind(clip(b.b, 40), clip(b.note, 500), id),
					DB.prepare("UPDATE assets SET status=?,updated_at=datetime('now') WHERE id=?").bind(to, r.asset_id),
					ev(r.asset_id, "repair_done", `維修完成${b.b ? "，費用 " + clip(b.b, 40) : ""}，狀態還原為 ${SN[to] || to}`),
				]);
				return json({ ok: true });
			}
			if (r.kind === "disposal") {
				if (b.approve) {
					const lo = await DB.prepare("SELECT who FROM records WHERE kind='loan' AND status='open' AND asset_id=?").bind(r.asset_id).first();
					if (lo) return json({ error: `目前借給「${lo.who}」，請先歸還才能核准報廢` }, 409);
					await DB.batch([close("closed"), DB.prepare("UPDATE records SET status='closed',closed_at=datetime('now'),note='資產已報廢' WHERE kind='repair' AND status='open' AND asset_id=?").bind(r.asset_id), DB.prepare("UPDATE assets SET status='disposed',updated_at=datetime('now') WHERE id=?").bind(r.asset_id), ev(r.asset_id, "disposed", `核准報廢：${clip(r.a, 100)}`)]);
				} else {
					await DB.batch([close("rejected"), ev(r.asset_id, "disposal", "報廢申請未核准")]);
				}
				return json({ ok: true });
			}
		}
		if (p === "/api/audits/preview" && req.method === "GET") {
			const cond = ["1=1"], ca = [];
			for (const [k, col] of [["cat", "category"], ["loc", "location"], ["dept", "department"]]) { const v = url.searchParams.get(k); if (v) { ca.push(v); cond.push(`${col}=?${ca.length}`); } }
			const r = await DB.prepare(`SELECT SUM(CASE WHEN status!='disposed' THEN 1 ELSE 0 END) n, SUM(CASE WHEN status='disposed' THEN 1 ELSE 0 END) disposed FROM assets WHERE ${cond.join(" AND ")}`).bind(...ca).first();
			return json({ n: r.n || 0, disposed: r.disposed || 0 });
		}
		if ((m = /^\/api\/audits\/(\d+)\/scan$/.exec(p)) && req.method === "POST") {
			if (!admin) return json({ error: "需要管理權限" }, 403);
			const tid = +m[1], b = await req.json().catch(() => ({}));
			const t = await DB.prepare("SELECT id,status FROM records WHERE id=? AND kind='audit'").bind(tid).first();
			if (!t) return json({ error: "找不到盤點任務" }, 404);
			if (t.status !== "open") return json({ error: "這個盤點任務已結束" }, 409);
			const code = String(b.code || "").trim().slice(0, 200);
			let asset = null;
			const mm = /asset[s]?\/(\d+)/.exec(code);
			if (mm) asset = await DB.prepare("SELECT id,name,asset_no,location,custodian,department,status FROM assets WHERE id=?").bind(+mm[1]).first();
			else if (code) {
				const hits = (await DB.prepare("SELECT id,name,asset_no,category,location,custodian,department,status FROM assets WHERE asset_no=? ORDER BY id LIMIT 5").bind(code).all()).results;
				if (hits.length > 1) return json({ error: `編號「${code}」有 ${hits.length} 筆資產（${hits.map((h) => h.category + "：" + h.name).join("、")}），請掃資產標籤的 QR Code` }, 409);
				asset = hits[0];
			}
			if (!asset) return json({ error: `找不到資產「${code.slice(0, 40)}」` }, 404);
			if (asset.status === "disposed") return json({ error: `「${asset.name}」已報廢，不列入盤點` }, 409);
			const loc = clip(b.loc, 60) || null, who = clip(b.who, 60) || null;
			const it = await DB.prepare("SELECT id,status FROM records WHERE kind='audit_item' AND ref=? AND asset_id=?").bind(tid, asset.id).first();
			let extra = false, already = false;
			if (it) { already = it.status === "found"; await DB.prepare("UPDATE records SET status='found',a=?,b=?,closed_at=datetime('now') WHERE id=?").bind(loc, who, it.id).run(); }
			else { extra = true; await DB.prepare("INSERT INTO records(kind,asset_id,ref,status,a,b,note,actor,closed_at) VALUES('audit_item',?,?,'found',?,?,'範圍外（盤點時掃到）',?,datetime('now'))").bind(asset.id, tid, loc, who, sess.name).run(); }
			const locBad = !!(loc && (asset.location || "") !== loc), whoBad = !!(who && (asset.custodian || "") !== who);
			return json({ asset, extra, already, locBad, whoBad });
		}
		if (p === "/api/gaps" && req.method === "GET") {
			const kind = url.searchParams.get("kind") || "location", dept = url.searchParams.get("dept");
			if (!GAP[kind]) return json({ error: "參數不正確" }, 400);
			const [sumRes, byDept] = await Promise.all([
				DB.prepare(`SELECT ${Object.keys(GAP).map((k) => `SUM(CASE WHEN ${GAP[k]} THEN 1 ELSE 0 END) ${k}`).join(",")}, SUM(CASE WHEN ${WARR_OK} THEN 1 ELSE 0 END) warrantyOk ${GAP_FROM}`).first(),
				DB.prepare(`SELECT COALESCE(NULLIF(TRIM(a.department),''),'（未填部門）') d, COUNT(*) n ${GAP_FROM} AND ${GAP[kind]} GROUP BY d ORDER BY n DESC`).all(),
			]);
			let where = `${GAP[kind]}`, bind = [];
			if (dept) { if (dept === "（未填部門）") where += " AND (a.department IS NULL OR TRIM(a.department)='')"; else { where += " AND a.department=?"; bind.push(dept); } }
			const rows = await DB.prepare(`SELECT a.id,a.name,a.asset_no,a.category,a.location,a.custodian,a.department,a.status,a.warranty,a.image_id ${GAP_FROM} AND ${where} ORDER BY a.category,a.id LIMIT 400`).bind(...bind).all();
			return json({ rows: rows.results, summary: sumRes, byDept: byDept.results });
		}
		if (p === "/api/rules" && req.method === "GET") {
			const r = await DB.prepare("SELECT c.category, COUNT(*) n, COALESCE(MAX(x.need_location),1) need_location, COALESCE(MAX(x.need_custodian),0) need_custodian, COALESCE(MAX(x.need_warranty),0) need_warranty FROM (SELECT DISTINCT category FROM assets WHERE category IS NOT NULL) c JOIN assets s ON s.category=c.category LEFT JOIN cat_rules x ON x.category=c.category GROUP BY c.category ORDER BY n DESC").all();
			return json({ rows: r.results });
		}
		if (p === "/api/rules" && req.method === "PUT") {
			if (!admin) return json({ error: "需要管理權限" }, 403);
			const b = await req.json().catch(() => ({})), cat = clip(b.category, 60);
			if (!cat) return json({ error: "參數不正確" }, 400);
			await DB.prepare("INSERT INTO cat_rules(category,need_location,need_custodian,need_warranty) VALUES(?,?,?,?) ON CONFLICT(category) DO UPDATE SET need_location=excluded.need_location,need_custodian=excluded.need_custodian,need_warranty=excluded.need_warranty").bind(cat, b.need_location ? 1 : 0, b.need_custodian ? 1 : 0, b.need_warranty ? 1 : 0).run();
			return json({ ok: true });
		}
		// ── 套組 ──
		const kitItems = async (kid) => (await DB.prepare("SELECT s.id,s.name,s.asset_no,s.status,s.category FROM kit_items k JOIN assets s ON s.id=k.asset_id WHERE k.kit_id=? ORDER BY s.category,s.id").bind(kid).all()).results;
		if (p === "/api/kits" && req.method === "GET") {
			const ks = (await DB.prepare("SELECT id,name,note FROM kits ORDER BY id DESC").all()).results;
			const its = (await DB.prepare("SELECT k.kit_id,s.id,s.name,s.asset_no,s.status,s.category,(SELECT who FROM records WHERE kind='loan' AND status='open' AND asset_id=s.id LIMIT 1) loan_who FROM kit_items k JOIN assets s ON s.id=k.asset_id ORDER BY s.category,s.id").all()).results;
			return json({ rows: ks.map((k) => ({ ...k, items: its.filter((x) => x.kit_id === k.id) })) });
		}
		if (p === "/api/kits" && req.method === "POST") {
			if (!admin) return json({ error: "需要管理權限" }, 403);
			const b = await req.json().catch(() => ({})), name = clip(b.name, 60), ids = [...new Set((b.asset_ids || []).map(Number).filter((n) => Number.isInteger(n) && n > 0))].slice(0, 40);
			if (!name || ids.length < 2) return json({ error: "請填寫套組名稱，並至少加入 2 件資產" }, 400);
			const r = await DB.prepare("INSERT INTO kits(name,note) VALUES(?,?)").bind(name, clip(b.note, 200)).run(), kid = r.meta.last_row_id;
			await DB.batch(ids.map((id) => DB.prepare("INSERT OR IGNORE INTO kit_items(kit_id,asset_id) VALUES(?,?)").bind(kid, id)));
			return json({ id: kid });
		}
		if ((m = /^\/api\/kits\/(\d+)$/.exec(p)) && req.method === "DELETE") {
			if (!admin) return json({ error: "需要管理權限" }, 403);
			await DB.batch([DB.prepare("DELETE FROM kit_items WHERE kit_id=?").bind(+m[1]), DB.prepare("DELETE FROM kits WHERE id=?").bind(+m[1])]);
			return json({ ok: true });
		}
		if ((m = /^\/api\/kits\/(\d+)\/loan$/.exec(p)) && req.method === "POST") {
			if (!admin) return json({ error: "需要管理權限" }, 403);
			const kid = +m[1], b = await req.json().catch(() => ({})), who = clip(b.who, 60), due = clip(b.a, 20);
			if (!who) return json({ error: "請填寫借用人" }, 400);
			if (!/^\d{4}-\d{2}-\d{2}$/.test(due || "") || due < new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10)) return json({ error: "請填寫今天或之後的預計歸還日" }, 400);
			const kit = await DB.prepare("SELECT id,name FROM kits WHERE id=?").bind(kid).first();
			if (!kit) return json({ error: "找不到套組" }, 404);
			const items = (await DB.prepare("SELECT s.id,s.name,s.status,(SELECT 1 FROM records WHERE kind='loan' AND status='open' AND asset_id=s.id LIMIT 1) loaned,(SELECT 1 FROM records WHERE kind='disposal' AND status='open' AND asset_id=s.id LIMIT 1) disp FROM kit_items k JOIN assets s ON s.id=k.asset_id WHERE k.kit_id=?").bind(kid).all()).results;
			const ok = [], skipped = [];
			for (const it of items) {
				if (it.status === "disposed") skipped.push({ name: it.name, reason: "已報廢" });
				else if (it.status === "repair") skipped.push({ name: it.name, reason: "維修中" });
				else if (it.loaned) skipped.push({ name: it.name, reason: "已借出" });
				else if (it.disp) skipped.push({ name: it.name, reason: "有待核准報廢申請" });
				else ok.push(it);
			}
			if (!ok.length) return json({ error: "套組內的資產目前都不能借出：" + skipped.map((x) => `${x.name}（${x.reason}）`).join("、") }, 409);
			const ls = await DB.prepare("INSERT INTO loan_sets(kit_id,name,who,due,actor) VALUES(?,?,?,?,?)").bind(kid, kit.name, who, due, sess.name).run(), sid = ls.meta.last_row_id;
			await DB.batch(ok.flatMap((it) => [
				DB.prepare("INSERT INTO records(kind,asset_id,ref,status,who,a,prev,actor) VALUES('loan',?,?,'open',?,?,?,?)").bind(it.id, sid, who, due, it.status, sess.name),
				DB.prepare("UPDATE assets SET status='in_use',updated_at=datetime('now') WHERE id=?").bind(it.id),
				DB.prepare("INSERT INTO events(asset_id,action,detail,actor) VALUES(?,?,?,?)").bind(it.id, "loan", `整組借出（${kit.name}）給 ${who}，預計 ${due || "未定"} 歸還`, sess.name),
			]));
			return json({ id: sid, n: ok.length, skipped });
		}
		if (p === "/api/loansets" && req.method === "GET") {
			const rows = (await DB.prepare("SELECT l.id lid,l.status,l.asset_id,l.ref,l.closed_at,s.name,s.asset_no,s.category,t.name set_name,t.who,t.due,t.created_at FROM records l JOIN loan_sets t ON t.id=l.ref JOIN assets s ON s.id=l.asset_id WHERE l.kind='loan' AND l.ref IN (SELECT ref FROM records WHERE kind='loan' AND status='open' AND ref IS NOT NULL) ORDER BY l.ref DESC,s.category,s.id").all()).results;
			const out = new Map();
			for (const r of rows) { if (!out.has(r.ref)) out.set(r.ref, { id: r.ref, name: r.set_name, who: r.who, due: r.due, created_at: r.created_at, items: [] }); out.get(r.ref).items.push({ lid: r.lid, asset_id: r.asset_id, name: r.name, asset_no: r.asset_no, category: r.category, status: r.status }); }
			return json({ rows: [...out.values()] });
		}
		if ((m = /^\/api\/loansets\/(\d+)\/return$/.exec(p)) && req.method === "POST") {
			if (!admin) return json({ error: "需要管理權限" }, 403);
			const sid = +m[1], b = await req.json().catch(() => ({})), ids = (b.ids || []).map(Number).filter(Number.isInteger);
			if (!ids.length) return json({ error: "請勾選已歸還的項目" }, 400);
			const ls = (await DB.prepare(`SELECT id,asset_id,who,prev FROM records WHERE kind='loan' AND status='open' AND ref=? AND id IN (${ids.map(() => "?").join(",")})`).bind(sid, ...ids).all()).results;
			if (!ls.length) return json({ error: "這些項目已經結案" }, 409);
			await DB.batch(ls.flatMap((r) => [
				DB.prepare("UPDATE records SET status='closed',closed_at=datetime('now'),note=COALESCE(?,note) WHERE id=?").bind(clip(b.note, 200), r.id),
				DB.prepare("INSERT INTO events(asset_id,action,detail,actor) VALUES(?,?,?,?)").bind(r.asset_id, "return", `${r.who} 已歸還（整組點交）`, sess.name),
				DB.prepare("UPDATE assets SET status='in_stock',updated_at=datetime('now') WHERE id=? AND status='in_use' AND ?='in_stock' AND (custodian IS NULL OR TRIM(custodian)='')").bind(r.asset_id, r.prev || ""),
			]));
			const left = (await DB.prepare("SELECT COUNT(*) n FROM records WHERE kind='loan' AND status='open' AND ref=?").bind(sid).first()).n;
			return json({ ok: true, n: ls.length, left });
		}
		// ── 人員交接 ──
		if (p === "/api/handover" && req.method === "GET") {
			const who = clip(url.searchParams.get("who"), 60) || "";
			if (!who) return json({ error: "請選擇人員" }, 400);
			const [assets, loans] = await Promise.all([
				DB.prepare("SELECT id,name,asset_no,category,location,status FROM assets WHERE custodian=? AND status!='disposed' ORDER BY category,id").bind(who).all(),
				DB.prepare("SELECT l.id,l.asset_id,l.a due,l.created_at,s.name,s.asset_no,s.category FROM records l JOIN assets s ON s.id=l.asset_id WHERE l.kind='loan' AND l.status='open' AND l.who=? ORDER BY l.id").bind(who).all(),
			]);
			return json({ assets: assets.results, loans: loans.results });
		}
		if (p === "/api/handover" && req.method === "POST") {
			if (!admin) return json({ error: "需要管理權限" }, 403);
			const b = await req.json().catch(() => ({})), from = clip(b.who, 60), to = clip(b.to, 60), date = clip(b.date, 20) || null, items = Array.isArray(b.items) ? b.items.slice(0, 300) : [];
			if (!from || !items.length) return json({ error: "請選擇人員並處理至少一項" }, 400);
			if (items.some((x) => x.act === "transfer") && !to) return json({ error: "選了「轉交」要填接手人" }, 400);
			const st = [], log = [];
			const ev = (aid, d) => DB.prepare("INSERT INTO events(asset_id,action,detail,actor) VALUES(?,?,?,?)").bind(aid, "handover", clip(d, 300), sess.name);
			const aIds = items.filter((x) => x.t === "asset").map((x) => +x.id), lIds = items.filter((x) => x.t === "loan").map((x) => +x.id);
			const have = new Set(aIds.length ? (await DB.prepare(`SELECT id FROM assets WHERE custodian=? AND id IN (${aIds.map(() => "?").join(",")})`).bind(from, ...aIds).all()).results.map((x) => x.id) : []);
			const haveL = new Map((lIds.length ? (await DB.prepare(`SELECT id,asset_id,prev FROM records WHERE kind='loan' AND status='open' AND who=? AND id IN (${lIds.map(() => "?").join(",")})`).bind(from, ...lIds).all()).results : []).map((x) => [x.id, x]));
			let pending = 0;
			for (const it of items) {
				const act = ["transfer", "return", "pending"].includes(it.act) ? it.act : null; if (!act) continue;
				const id = +it.id, note = clip(it.note, 100);
				if (act === "pending") { pending++; log.push({ t: it.t, id, act, name: it.name, note }); continue; }
				if (it.t === "asset" && have.has(id)) {
					if (act === "transfer") st.push(DB.prepare("UPDATE assets SET custodian=?,updated_at=datetime('now') WHERE id=?").bind(to, id), ev(id, `交接：${from} → ${to}${date ? `（${date}）` : ""}`));
					else st.push(DB.prepare("UPDATE assets SET custodian=NULL,status=CASE WHEN status='in_use' THEN 'in_stock' ELSE status END,updated_at=datetime('now') WHERE id=?").bind(id), ev(id, `交接收回：${from} 歸還${date ? `（${date}）` : ""}`));
					log.push({ t: "asset", id, act, name: it.name });
				} else if (it.t === "loan" && haveL.has(id)) {
					const l = haveL.get(id);
					if (act === "transfer") st.push(DB.prepare("UPDATE records SET who=? WHERE id=?").bind(to, id), ev(l.asset_id, `借用轉交：${from} → ${to}`));
					else st.push(DB.prepare("UPDATE records SET status='closed',closed_at=datetime('now') WHERE id=?").bind(id), ev(l.asset_id, `${from} 交接時歸還`), DB.prepare("UPDATE assets SET status='in_stock',updated_at=datetime('now') WHERE id=? AND status='in_use' AND ?='in_stock' AND (custodian IS NULL OR TRIM(custodian)='')").bind(l.asset_id, l.prev || ""));
					log.push({ t: "loan", id, act, name: it.name });
				}
			}
			st.push(DB.prepare("INSERT INTO records(kind,status,who,a,b,note,actor) VALUES('handover',?,?,?,?,?,?)").bind(pending ? "open" : "closed", from, to, date, JSON.stringify(log).slice(0, 4000), sess.name));
			for (let i = 0; i < st.length; i += 90) await DB.batch(st.slice(i, i + 90));
			return json({ ok: true, pending });
		}
		if (p === "/api/stats" && req.method === "GET") {
			const one = async (sql) => (await DB.prepare(sql).first()).n;
			const [total, loans, overdue, repairs, disp, audits] = await Promise.all([
				one("SELECT COUNT(*) n FROM assets"),
				one("SELECT COUNT(*) n FROM records WHERE kind='loan' AND status='open'"),
				one("SELECT COUNT(*) n FROM records WHERE kind='loan' AND status='open' AND a IS NOT NULL AND a!='' AND a<date('now','+8 hours')"),
				one("SELECT COUNT(*) n FROM records WHERE kind='repair' AND status='open'"),
				one("SELECT COUNT(*) n FROM records WHERE kind='disposal' AND status='open'"),
				one("SELECT COUNT(*) n FROM records WHERE kind='audit' AND status='open'"),
			]);
			const GD = "warranty GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'";
			const [sts, cats, recent, imp, wsoon, wexp, val] = await Promise.all([
				DB.prepare("SELECT status, COUNT(*) n FROM assets GROUP BY status").all(),
				DB.prepare("SELECT category, COUNT(*) n FROM assets GROUP BY category ORDER BY n DESC").all(),
				DB.prepare("SELECT e.action,e.detail,e.actor,e.at,s.name FROM events e LEFT JOIN assets s ON s.id=e.asset_id WHERE e.action!='import' ORDER BY e.id DESC LIMIT 12").all(),
				DB.prepare("SELECT substr(at,1,16) m, COUNT(*) n, MAX(at) at, MAX(actor) actor FROM events WHERE action='import' GROUP BY m ORDER BY m DESC LIMIT 3").all(),
				one(`SELECT COUNT(*) n FROM assets WHERE status!='disposed' AND ${GD} AND warranty>=date('now','+8 hours') AND warranty<=date('now','+8 hours','+60 days')`),
				one(`SELECT COUNT(*) n FROM assets WHERE status!='disposed' AND ${GD} AND warranty<date('now','+8 hours')`),
				DB.prepare("SELECT COUNT(*) n, SUM(CAST(REPLACE(price,',','') AS REAL)) s FROM assets WHERE status!='disposed' AND price GLOB '[0-9]*'").first(),
			]);
			const merged = [...recent.results, ...imp.results.map((x) => ({ action: "import", name: `批次匯入 ${x.n} 筆`, detail: null, actor: x.actor, at: x.at }))].sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 12);
			const gp = await DB.prepare(`SELECT ${Object.keys(GAP).map((k) => `SUM(CASE WHEN ${GAP[k]} THEN 1 ELSE 0 END) ${k}`).join(",")}, SUM(CASE WHEN ${WARR_OK} THEN 1 ELSE 0 END) warrantyOk ${GAP_FROM}`).first();
			return json({ gaps: { location: gp.location || 0, custodian: gp.custodian || 0, warrantyUnknown: gp.warranty || 0, warrantyOk: gp.warrantyOk || 0 }, warrantySoon: wsoon, warrantyExpired: wexp, valueSum: val.s || 0, valueCount: val.n, total, loans, overdue, repairs, disposals: disp, audits, statuses: sts.results, categories: cats.results, recent: merged });
		}
		if (p === "/api/export.csv" && req.method === "GET") {
			const cat = url.searchParams.get("category"), st = url.searchParams.get("status");
			const w = [], a = [];
			if (cat) { w.push(`category=?${a.length + 1}`); a.push(cat); }
			if (st) { w.push(`status=?${a.length + 1}`); a.push(st); }
			const rows = await DB.prepare(`SELECT ${FIELDS.join(",")},spec FROM assets ${w.length ? "WHERE " + w.join(" AND ") : ""} ORDER BY category,id`).bind(...a).all();
			const heads = ["編號", "類別", "名稱", "品牌", "型號", "數量", "廠商", "購入日", "價格", "保固", "位置", "保管人", "部門", "狀態", "備註", "其他欄位"];
			const esc = (v) => { let s = v == null ? "" : String(v); if (/^[=+\-@]/.test(s)) s = "'" + s; return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
			const SN = { in_use: "使用中", in_stock: "在庫", repair: "維修中", disposed: "已報廢" };
			const lines = [heads.join(",")].concat(rows.results.map((r) => FIELDS.map((f) => esc(f === "status" ? SN[r.status] : r[f])).concat(esc(r.spec)).join(",")));
			return new Response("﻿" + lines.join("\r\n"), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": "attachment; filename=emc-asset.csv", "cache-control": "no-store" } });
		}
		if (p === "/api/options" && req.method === "GET") {
			const out = {};
			for (const f of ["category", "brand", "vendor", "location", "custodian", "department"]) {
				const r = await DB.prepare(`SELECT ${f} v, COUNT(*) n FROM assets WHERE ${f} IS NOT NULL AND TRIM(${f})!='' GROUP BY ${f} ORDER BY n DESC LIMIT 200`).all();
				out[f] = r.results.map((x) => String(x.v).trim()).filter((v, i, a) => v && v.length <= 40 && !v.includes("\n") && a.indexOf(v) === i);
			}
			const sf = await DB.prepare("SELECT name, dept, team, title FROM staff ORDER BY emp_no").all().catch(() => ({ results: [] }));
			out.staff = sf.results;
			// 各類別下一個建議編號（取同類別現有編號的「前綴＋最大數字」加 1）
			const nos = await DB.prepare("SELECT category, asset_no FROM assets WHERE asset_no IS NOT NULL AND asset_no GLOB '*[0-9]'").all();
			const best = {};
			for (const r of nos.results) {
				const m = /^(.*?)(\d+)$/.exec(String(r.asset_no).trim()); if (!m) continue;
				const n = +m[2], b = best[r.category];
				if (!b || n > b.n) best[r.category] = { pre: m[1], n, w: m[2].length };
			}
			const used = new Set(nos.results.map((r) => String(r.asset_no).trim()));
			out.nextNo = Object.fromEntries(Object.entries(best).map(([c, b]) => { let n = b.n + 1, s = b.pre + String(n).padStart(b.w, "0"); while (used.has(s)) { n++; s = b.pre + String(n).padStart(b.w, "0"); } return [c, s]; }));
			return json(out);
		}
		if ((m = /^\/api\/assets\/(\d+)$/.exec(p)) && req.method === "DELETE") {
			if (!admin) return json({ error: "需要管理權限" }, 403);
			const id = +m[1], r = await DB.prepare("SELECT image_id,name FROM assets WHERE id=?").bind(id).first();
			if (!r) return json({ error: "找不到" }, 404);
			const lo = await DB.prepare("SELECT who FROM records WHERE kind='loan' AND status='open' AND asset_id=?").bind(id).first();
			if (lo) return json({ error: `目前借給「${lo.who}」，請先歸還再刪除` }, 409);
			await DB.batch([DB.prepare("DELETE FROM kit_items WHERE asset_id=?").bind(id), DB.prepare("DELETE FROM records WHERE asset_id=?").bind(id), DB.prepare("DELETE FROM events WHERE asset_id=?").bind(id), DB.prepare("DELETE FROM assets WHERE id=?").bind(id)]);
			if (r.image_id && !(await DB.prepare("SELECT 1 FROM assets WHERE image_id=? LIMIT 1").bind(r.image_id).first())) await DB.prepare("DELETE FROM images WHERE id=?").bind(r.image_id).run();
			return json({ ok: true });
		}
		if (p === "/api/master" && req.method === "GET") {
			const f = url.searchParams.get("field");
			if (!MASTER.includes(f)) return json({ error: "參數不正確" }, 400);
			const r = await DB.prepare(`SELECT ${f} v, COUNT(*) n FROM assets WHERE ${f} IS NOT NULL AND TRIM(${f})!='' GROUP BY ${f} ORDER BY n DESC, v`).all();
			return json({ rows: r.results });
		}
		if (p === "/api/master/rename" && req.method === "POST") {
			if (!admin) return json({ error: "需要管理權限" }, 403);
			const b = await req.json().catch(() => ({}));
			if (!MASTER.includes(b.field) || !clip(b.from, 200)) return json({ error: "參數不正確" }, 400);
			const to = clip(b.to, 200)?.trim() || null;
			if (b.field === "category" && !to) return json({ error: "類別不可清空" }, 400);
			const r = await DB.prepare(`UPDATE assets SET ${b.field}=?,updated_at=datetime('now') WHERE ${b.field}=?`).bind(to, b.from).run();
			return json({ ok: true, n: r.meta.changes });
		}
		if (p === "/api/export" && req.method === "GET") {
			const rows = await DB.prepare(`SELECT id,${FIELDS.join(",")},spec FROM assets ORDER BY category,id`).all();
			return json({ rows: rows.results });
		}
		if (p === "/api/assets/sync" && req.method === "POST") {
			if (!admin) return json({ error: "需要管理權限" }, 403);
			const { rows, dry } = await req.json().catch(() => ({}));
			if (!Array.isArray(rows) || rows.length > 150) return json({ error: "一次最多 150 筆" }, 400);
			const SF = ["asset_no", "category", "name", "brand", "model", "qty", "vendor", "purchase_date", "price", "warranty", "location", "custodian", "department", "status", "note"];
			const LBL = { name: "名稱", asset_no: "編號", category: "類別", brand: "品牌", model: "型號", qty: "數量", vendor: "採購單位", purchase_date: "採購日期", price: "金額", warranty: "保固", location: "位置", custodian: "保管人", department: "部門", status: "狀態", note: "備註", spec: "其他欄位" };
			const RS = Object.fromEntries(Object.entries(SN).map(([k, v]) => [v, k]));
			const out = { added: 0, updated: 0, same: 0, errors: [], samples: [] };
			const stmts = [];
			for (let i = 0; i < rows.length; i++) {
				const r = rows[i], line = r._line || i + 1;
				const nv = {};
				for (const f of SF) if (f in r) { let v = r[f] == null ? null : String(r[f]).trim(); if (v === "") v = null; if (f === "status" && v) v = RS[v] || v; nv[f] = v == null ? null : v.slice(0, f === "note" ? 2000 : 500); }
				if ("status" in nv && nv.status && !STATUSES.includes(nv.status)) { out.errors.push(`第 ${line} 列：狀態「${r.status}」不正確（可填 使用中／在庫／維修中／已報廢）`); continue; }
				let spec;
				if ("spec" in r) { const ent = String(r.spec || "").split(/\r?\n/).map((l) => { const m = /^\s*([^：:=]+?)\s*[：:=]\s*(.+?)\s*$/.exec(l); return m ? [m[1].slice(0, 40), m[2].slice(0, 300)] : null; }).filter(Boolean).slice(0, 40); spec = ent.length ? JSON.stringify(Object.fromEntries(ent)) : null; }
				const id = r.id ? +r.id : 0;
				if (id) {
					const cur = await DB.prepare("SELECT * FROM assets WHERE id=?").bind(id).first();
					if (!cur) { out.errors.push(`第 ${line} 列：找不到 ID ${id} 的資產`); continue; }
					if ("name" in nv && !nv.name) { out.errors.push(`第 ${line} 列：名稱不可空白`); continue; }
					const sets = [], a = [], diffs = [];
					const cv = (f) => (cur[f] === "" ? null : cur[f] ?? null);
					for (const f of Object.keys(nv)) if (cv(f) !== nv[f]) { sets.push(`${f}=?`); a.push(nv[f]); diffs.push(`${LBL[f]}：${f === "status" ? SN[cur[f]] : clip(cv(f), 30) ?? "空"} → ${f === "status" ? SN[nv[f]] : clip(nv[f], 30) ?? "空"}`); }
					if (spec !== undefined && (cur.spec ?? null) !== spec) { sets.push("spec=?"); a.push(spec); diffs.push("其他欄位已修改"); }
					if (!sets.length) { out.same++; continue; }
					out.updated++; if (out.samples.length < 15) out.samples.push(`${cur.name}　${diffs.join("；")}`);
					if (!dry) stmts.push(DB.prepare(`UPDATE assets SET ${sets.join(",")},updated_at=datetime('now') WHERE id=?`).bind(...a, id), DB.prepare("INSERT INTO events(asset_id,action,detail,actor) VALUES(?,?,?,?)").bind(id, "edit", clip("（清冊上傳）" + diffs.join("；"), 480), sess.name));
				} else {
					if (!nv.name) { out.errors.push(`第 ${line} 列：新增資產需要填名稱`); continue; }
					out.added++; if (out.samples.length < 15) out.samples.push(`新增：${nv.name}`);
					if (!dry) {
						const st = STATUSES.includes(nv.status) ? nv.status : defaultStatus(nv.custodian, normCat(nv.category));
						const cat = normCat(nv.category) || "手動";
						const key = nv.asset_no ? `${cat}|${nv.asset_no}` : `手動#${crypto.randomUUID()}`;
						if (nv.asset_no && (await DB.prepare("SELECT 1 FROM assets WHERE key=?").bind(key).first())) { out.errors.push(`第 ${line} 列：此類別已有編號 ${nv.asset_no}（要更新請保留 ID 欄）`); out.added--; continue; }
						const ins = await DB.prepare("INSERT INTO assets(key,asset_no,category,name,brand,model,qty,vendor,purchase_date,price,warranty,location,custodian,department,status,note,spec,source) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'清冊上傳')").bind(key, nv.asset_no ?? null, cat, nv.name, nv.brand ?? null, nv.model ?? null, nv.qty ?? null, nv.vendor ?? null, nv.purchase_date ?? null, nv.price ?? null, nv.warranty ?? null, nv.location ?? null, nv.custodian ?? null, nv.department ?? null, st, nv.note ?? null, spec ?? null).run();
						stmts.push(DB.prepare("INSERT INTO events(asset_id,action,detail,actor) VALUES(?,?,?,?)").bind(ins.meta.last_row_id, "create", "清冊上傳", sess.name));
					}
				}
			}
			if (!dry && stmts.length) await DB.batch(stmts);
			return json(out);
		}
		if (p === "/api/custody/assets" && req.method === "GET") {
			const who = url.searchParams.get("who") || "";
			const r = await DB.prepare("SELECT id,name,asset_no,category,brand,model,location,status,image_id FROM assets WHERE custodian=? AND status!='disposed' ORDER BY category,name LIMIT 300").bind(who).all();
			return json({ rows: r.results });
		}
		if (p === "/api/custody" && req.method === "GET") {
			const recent = await DB.prepare("SELECT e.action,e.detail,e.actor,e.at,s.id,s.name,s.asset_no FROM events e JOIN assets s ON s.id=e.asset_id WHERE e.action IN ('issue','return') ORDER BY e.id DESC LIMIT 20").all();
			const holders = await DB.prepare("SELECT a.custodian, COALESCE((SELECT TRIM(s.dept||CASE WHEN s.team IS NOT NULL THEN '・'||s.team ELSE '' END) FROM staff s WHERE s.name=a.custodian LIMIT 1), MAX(a.department)) department, COUNT(*) n, GROUP_CONCAT(a.name, '｜') names FROM assets a WHERE a.custodian IS NOT NULL AND TRIM(a.custodian)!='' AND a.status!='disposed' GROUP BY a.custodian ORDER BY n DESC, a.custodian LIMIT 100").all();
			return json({ recent: recent.results, holders: holders.results.map((h) => ({ custodian: h.custodian, department: h.department, n: h.n, names: String(h.names).split("｜").slice(0, 4) })) });
		}
		if (p === "/api/events" && req.method === "GET") {
			const rows = await DB.prepare("SELECT e.action,e.detail,e.actor,e.at,s.name,s.asset_no FROM events e LEFT JOIN assets s ON s.id=e.asset_id ORDER BY e.id DESC LIMIT 200").all();
			return json({ rows: rows.results });
		}
		if (p === "/api/categories/rename" && req.method === "POST") {
			if (!admin) return json({ error: "需要管理權限" }, 403);
			const b = await req.json().catch(() => ({}));
			const from = clip(b.from, 60), to = clip(b.to, 60)?.trim();
			if (!from || !to) return json({ error: "請填寫名稱" }, 400);
			const r = await DB.prepare("UPDATE assets SET category=?,updated_at=datetime('now') WHERE category=?").bind(to, from).run();
			return json({ ok: true, n: r.meta.changes });
		}
		return json({ error: "not found" }, 404);
	},
};
