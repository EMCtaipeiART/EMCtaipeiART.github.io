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
const clip = (v, n = 500) => (v == null ? null : String(v).slice(0, n));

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
			if (q) { w.push("(name LIKE ?1 OR asset_no LIKE ?1 OR brand LIKE ?1 OR model LIKE ?1 OR custodian LIKE ?1 OR location LIKE ?1)"); a.push(`%${q}%`); }
			if (cat) { w.push(`category = ?${a.length + 1}`); a.push(cat); }
			if (st) { w.push(`status = ?${a.length + 1}`); a.push(st); }
			const SORTS = { name: "name", holder: "COALESCE(custodian, location, '')", status: "status", category: "category" };
			const sk = SORTS[url.searchParams.get("sort")], dir = url.searchParams.get("dir") === "desc" ? "DESC" : "ASC";
			const order = sk ? `${sk} ${dir}, id` : "category, id";
			const where = w.length ? "WHERE " + w.join(" AND ") : "";
			const rows = await DB.prepare(`SELECT id,asset_no,category,name,brand,model,qty,location,custodian,status,image_id FROM assets ${where} ORDER BY ${order} LIMIT ${size} OFFSET ${(page - 1) * size}`).bind(...a).all();
			const total = await DB.prepare(`SELECT COUNT(*) n FROM assets ${where}`).bind(...a).first();
			const cats = await DB.prepare("SELECT category, COUNT(*) n FROM assets GROUP BY category ORDER BY category").all();
			const sts = await DB.prepare("SELECT status, COUNT(*) n FROM assets GROUP BY status").all();
			return json({ rows: rows.results, total: total.n, categories: cats.results, statuses: sts.results });
		}


		if (p === "/api/assets/bulk" && req.method === "POST") {
			if (!admin) return json({ error: "需要管理權限" }, 403);
			const { ids, status } = await req.json().catch(() => ({}));
			if (!Array.isArray(ids) || !ids.length || ids.length > 200 || !STATUSES.includes(status)) return json({ error: "參數不正確" }, 400);
			const clean = ids.map(Number).filter((n) => Number.isInteger(n) && n > 0);
			await DB.batch(clean.flatMap((id) => [
				DB.prepare("UPDATE assets SET status=?,updated_at=datetime('now') WHERE id=?").bind(status, id),
				DB.prepare("INSERT INTO events(asset_id,action,detail,actor) VALUES(?,?,?,?)").bind(id, "edit", `status=${status}（批次）`, sess.name),
			]));
			return json({ ok: true, n: clean.length });
		}
		if (p === "/api/assets" && req.method === "POST") {
			if (!admin) return json({ error: "需要管理權限" }, 403);
			const b = await req.json().catch(() => ({}));
			if (!b.name || !String(b.name).trim()) return json({ error: "請填寫資產名稱" }, 400);
			const no = clip(b.asset_no, 60);
			const key = no ? `${clip(b.category, 60) || "手動"}|${no}` : `手動#${crypto.randomUUID()}`;
			if (no && (await DB.prepare("SELECT 1 FROM assets WHERE key=?").bind(key).first())) return json({ error: "此類別已有相同編號" }, 409);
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
				if (cur.status === "disposed" || cur.status === "repair") return json({ error: "此資產目前不能領用" }, 409);
				await DB.batch([
					DB.prepare("UPDATE assets SET custodian=?,department=COALESCE(?,department),status='in_use',updated_at=datetime('now') WHERE id=?").bind(clip(b.custodian, 60), clip(b.department, 60), id),
					DB.prepare("INSERT INTO events(asset_id,action,detail,actor) VALUES(?,?,?,?)").bind(id, "issue", `領用人：${clip(b.custodian, 60)}`, sess.name),
				]);
			} else {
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
				return json({ asset: r, events: ev.results });
			}
			if (req.method === "PATCH") {
				if (!admin) return json({ error: "需要管理權限" }, 403);
				const b = await req.json().catch(() => ({}));
				const sets = [], a = [], ch = [];
				for (const f of ["name", "asset_no", "category", "brand", "model", "qty", "vendor", "purchase_date", "price", "warranty", "location", "custodian", "department", "status", "note"]) {
					if (f === "name" && b.name != null && !String(b.name).trim()) return json({ error: "名稱不可空白" }, 400);
					if (!(f in b)) continue;
					if (f === "status" && !STATUSES.includes(b[f])) return json({ error: "狀態不正確" }, 400);
					sets.push(`${f}=?`); a.push(clip(b[f])); ch.push(f);
				}
				if ("spec" in b) {
					const sp = b.spec && typeof b.spec === "object" ? Object.entries(b.spec).filter(([k, v]) => String(k).trim() && v != null && String(v).trim() !== "").slice(0, 40) : [];
					sets.push("spec=?"); a.push(sp.length ? JSON.stringify(Object.fromEntries(sp.map(([k, v]) => [String(k).trim().slice(0, 40), String(v).slice(0, 300)]))) : null); ch.push("spec");
				}
				let oldImg = null;
				if ("image_id" in b) {
					const nid = b.image_id == null ? null : +b.image_id;
					if (nid !== null && !(Number.isInteger(nid) && (await DB.prepare("SELECT 1 FROM images WHERE id=?").bind(nid).first()))) return json({ error: "圖片不存在" }, 400);
					oldImg = (await DB.prepare("SELECT image_id FROM assets WHERE id=?").bind(id).first())?.image_id ?? null;
					sets.push("image_id=?"); a.push(nid); ch.push("image");
				}
				if (!sets.length) return json({ error: "沒有可更新欄位" }, 400);
				await DB.batch([
					DB.prepare(`UPDATE assets SET ${sets.join(",")}, updated_at=datetime('now') WHERE id=?`).bind(...a, id),
					DB.prepare("INSERT INTO events(asset_id,action,detail,actor) VALUES(?,?,?,?)").bind(id, "edit", ch.map((f) => `${f}=${clip(b[f], 80)}`).join("；"), sess.name),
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
			const r = await DB.prepare("SELECT mime,data FROM images WHERE id=?").bind(+m[1]).first();
			if (!r) return new Response("not found", { status: 404 });
			const bytes = r.data instanceof ArrayBuffer ? new Uint8Array(r.data) : Uint8Array.from(r.data);
			return new Response(bytes, { headers: { "content-type": r.mime, "cache-control": "private, max-age=86400" } });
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
				if (!STATUSES.includes(vals[FIELDS.indexOf("status")])) vals[FIELDS.indexOf("status")] = "in_use";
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
		return json({ error: "not found" }, 404);
	},
};
