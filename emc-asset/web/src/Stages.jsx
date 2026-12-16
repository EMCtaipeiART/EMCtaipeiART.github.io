import { useEffect, useState, useCallback } from "react";
import { api, STATUS, tw, ACTION_ZH } from "./api.js";
import { downloadXlsx } from "./sheetio.js";
import { Combo, DateField, Chips, plusDays, Pick } from "./Fields.jsx";
import { KitPanel } from "./Ops.jsx";

const today = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);

function useOpt() {
	const [o, setO] = useState({});
	useEffect(() => { api("/options").then(setO).catch(() => {}); }, []);
	return o;
}

function useRecords(kind, status) {
	const [rows, setRows] = useState(null), [err, setErr] = useState("");
	const load = useCallback(() => api(`/records?kind=${kind}${status ? "&status=" + status : ""}`).then((d) => setRows(d.rows)).catch((e) => setErr(e.message)), [kind, status]);
	useEffect(() => { load(); }, [load]);
	return [rows, load, err];
}

function Tabs({ tabs, v, set }) {
	return <div className="tabs2">{tabs.map(([k, l]) => <a key={k} className={v === k ? "on" : ""} onClick={() => set(k)}>{l}</a>)}</div>;
}

function Table({ cols, rows, empty }) {
	if (!rows) return <p className="muted">載入中…</p>;
	if (!rows.length) return <p className="muted">{empty}</p>;
	const g = { gridTemplateColumns: cols.map((c) => c.w || "1fr").join(" ") };
	return (<div className="rows tbl">
		<div className="row head" style={g}>{cols.map((c) => <span key={c.h}>{c.h}</span>)}</div>
		{rows.map((r) => <div key={r.id} className="row" style={g}>{cols.map((c) => <span key={c.h} className="cell">{c.f(r)}</span>)}</div>)}
	</div>);
}
const AssetCell = (r) => <span className="nm"><b>{r.asset_name}</b><small>{[r.asset_no, r.category, r.set_name && "套組：" + r.set_name].filter(Boolean).join("・")}</small></span>;
const day = (s) => tw(s).slice(0, 10);

export function Loans({ admin, filter }) {
	const [v, setV] = useState(filter === "overdue" ? "overdue" : "open"), [rows0, load, err] = useRecords("loan", v === "closed" ? "closed" : "open");
	const rows = rows0 && (v === "overdue" ? rows0.filter((r) => r.a && r.a < today()) : rows0);
	const opt = useOpt(), [pick, setPick] = useState(null), [who, setWho] = useState(""), [due, setDue] = useState(""), [msg, setMsg] = useState("");
	async function add() { setMsg(""); if (due < today()) return setMsg("預計歸還日不能早於今天"); try { await api("/records", { method: "POST", body: JSON.stringify({ kind: "loan", asset_id: pick?.id, who, a: due }) }); setMsg("已登記借出"); setPick(null); setWho(""); setDue(""); load(); } catch (e) { setMsg(e.message); } }
	async function back(id) { try { await api("/records/" + id, { method: "PATCH", body: "{}" }); setMsg("已登記歸還"); load(); } catch (e) { setMsg(e.message); } }
	return (<div className="page wide2">
		<h1>借用管理</h1><p className="muted">資產「暫時」借出、之後要還的情況（例如活動借用器材），會記下歸還日，逾期標紅。長期交由某人保管請用「領用與歸還」。</p>
		{admin && <div className="form card"><b>登記借出</b><Pick pick={pick} setPick={setPick} preview />
			<div className="two"><Combo strict label="借用人" req value={who} set={setWho} options={(opt.staff || []).map((x) => x.name)} hint="公司通訊錄" />
				<DateField label="預計歸還日 *" value={due} set={setDue} extra={[7, 14, 30].map((n) => <button key={n} type="button" className="btn" onClick={() => setDue(plusDays(n))}>{n} 天</button>)} /></div>
			<div><button className="btn primary" disabled={!pick || !who || !due} onClick={add}>登記借出</button></div></div>}
		<KitPanel admin={admin} onChanged={load} />
		{(msg || err) && <p className={/^已/.test(msg) ? "ok" : "err"}>{msg || err}</p>}
		<Tabs tabs={[["open", "借出中"], ["overdue", "逾期未還"], ["closed", "已歸還"]]} v={v} set={setV} />
		<Table rows={rows} empty={v === "overdue" ? "目前沒有逾期未還的借用" : "目前沒有紀錄"} cols={[
			{ h: "資產", w: "minmax(0,1fr)", f: AssetCell }, { h: "借用人", w: "90px", f: (r) => r.who },
			{ h: "借出日", w: "90px", f: (r) => day(r.created_at) },
			{ h: "預計歸還", w: "100px", f: (r) => <span className={r.status === "open" && r.a && r.a < today() ? "late" : ""}>{r.a || "—"}{r.status === "open" && r.a && r.a < today() ? "（逾期）" : ""}</span> },
			{ h: v !== "closed" ? "" : "歸還日", w: "80px", f: (r) => r.status === "open" ? (admin ? <button className="btn" onClick={() => back(r.id)}>歸還</button> : "") : day(r.closed_at) }]} />
	</div>);
}

export function Repairs({ admin }) {
	const [v, setV] = useState("open"), [rows, load, err] = useRecords("repair", v);
	const opt = useOpt(), [pick, setPick] = useState(null), [issue, setIssue] = useState(""), [vendor, setVendor] = useState(""), [msg, setMsg] = useState("");
	async function add() { setMsg(""); try { await api("/records", { method: "POST", body: JSON.stringify({ kind: "repair", asset_id: pick?.id, a: issue, who: vendor }) }); setPick(null); setIssue(""); setVendor(""); load(); } catch (e) { setMsg(e.message); } }
	async function done(r) { const cost = prompt("維修費用（可留空）", ""); if (cost === null) return; try { await api("/records/" + r.id, { method: "PATCH", body: JSON.stringify({ b: cost }) }); load(); } catch (e) { setMsg(e.message); } }
	return (<div className="page wide2">
		<h1>維修紀錄</h1><p className="muted">報修後資產狀態會變成「維修中」，維修完成後會還原成報修前的狀態（在庫或使用中）。</p>
		{admin && <div className="form card"><b>登記報修</b><Pick pick={pick} setPick={setPick} preview />
			<label>故障說明<input value={issue} onChange={(e) => setIssue(e.target.value)} placeholder="簡述故障狀況" /></label>
			<Chips items={["無法開機", "螢幕破裂", "電池異常", "配件遺失", "異音／過熱", "按鍵失靈"]} set={setIssue} />
			<Combo label="送修廠商（可留空）" value={vendor} set={setVendor} options={opt.vendor} hint="廠商名稱" />
			<div><button className="btn primary" disabled={!pick || !issue} onClick={add}>登記報修</button></div></div>}
		{(msg || err) && <p className="err">{msg || err}</p>}
		<Tabs tabs={[["open", "維修中"], ["closed", "已完成"]]} v={v} set={setV} />
		<Table rows={rows} empty="目前沒有紀錄" cols={[
			{ h: "資產", w: "minmax(0,1fr)", f: AssetCell }, { h: "故障說明", w: "minmax(0,1fr)", f: (r) => r.a },
			{ h: "廠商", w: "90px", f: (r) => r.who || "—" }, { h: "報修日", w: "90px", f: (r) => day(r.created_at) },
			{ h: v === "open" ? "" : "費用", w: "80px", f: (r) => r.status === "open" ? (admin ? <button className="btn" onClick={() => done(r)}>完成</button> : "") : (r.b || "—") }]} />
	</div>);
}

export function Disposals({ admin }) {
	const [v, setV] = useState("open"), [rows, load, err] = useRecords("disposal", v === "disposed" ? "closed" : v);
	const [pick, setPick] = useState(null), [why, setWhy] = useState(""), [msg, setMsg] = useState("");
	async function add() { setMsg(""); try { await api("/records", { method: "POST", body: JSON.stringify({ kind: "disposal", asset_id: pick?.id, a: why }) }); setPick(null); setWhy(""); load(); } catch (e) { setMsg(e.message); } }
	async function decide(id, approve) { if (approve && !confirm("核准後資產會改為「已報廢」，確定嗎？")) return; try { await api("/records/" + id, { method: "PATCH", body: JSON.stringify({ approve }) }); load(); } catch (e) { setMsg(e.message); } }
	return (<div className="page wide2">
		<h1>報廢管理</h1><p className="muted">先提出報廢申請，核准後資產才會變成「已報廢」並寫進異動紀錄。</p>
		{admin && <div className="form card"><b>提出報廢申請</b><Pick pick={pick} setPick={setPick} preview />
			<label>報廢原因<input value={why} onChange={(e) => setWhy(e.target.value)} placeholder="簡述報廢原因" /></label>
			<Chips items={["老舊淘汰", "損壞無法維修", "維修成本過高", "遺失", "規格不符使用"]} set={setWhy} />
			<div><button className="btn primary" disabled={!pick || !why} onClick={add}>送出申請</button></div></div>}
		{(msg || err) && <p className="err">{msg || err}</p>}
		<Tabs tabs={[["open", "待核准"], ["disposed", "已處理"]]} v={v} set={setV} />
		<Table rows={rows} empty="目前沒有紀錄" cols={[
			{ h: "資產", w: "minmax(0,1fr)", f: AssetCell }, { h: "原因", w: "minmax(0,1fr)", f: (r) => r.a },
			{ h: "申請人", w: "80px", f: (r) => r.who || r.actor }, { h: "申請日", w: "90px", f: (r) => day(r.created_at) },
			{ h: "", w: "110px", f: (r) => r.status === "open" ? (admin ? <><button className="btn primary" onClick={() => decide(r.id, true)}>核准</button> <button className="btn" onClick={() => decide(r.id, false)}>駁回</button></> : "") : (r.status === "rejected" ? "已駁回" : "已報廢") }]} />
	</div>);
}

const loadJsQR = () => import("jsqr").then((m) => m.default);

// 手機鏡頭掃描（有 BarcodeDetector 就用，沒有就用 jsQR）；也可手動輸入編號或接掃描槍
function Scanner({ onCode }) {
	const [on, setOn] = useState(false), [err, setErr] = useState(""), [txt, setTxt] = useState("");
	const vref = useCallback((el) => { if (el) el.__go = true; }, []);
	useEffect(() => {
		if (!on) return;
		let stop = false, stream, raf, last = "", lastAt = 0;
		(async () => {
			try {
				stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
				const v = document.getElementById("scanvideo"); if (!v) return;
				v.srcObject = stream; await v.play();
				const det = "BarcodeDetector" in window ? new window.BarcodeDetector({ formats: ["qr_code"] }) : null;
				const jsQR = det ? null : await loadJsQR();
				const cv = document.createElement("canvas"), cx = cv.getContext("2d", { willReadFrequently: true });
				const tick = async () => {
					if (stop) return;
					let code = "";
					try {
						if (det) { const r = await det.detect(v); code = r[0]?.rawValue || ""; }
						else if (v.videoWidth) { cv.width = v.videoWidth; cv.height = v.videoHeight; cx.drawImage(v, 0, 0); const im = cx.getImageData(0, 0, cv.width, cv.height); code = jsQR(im.data, im.width, im.height)?.data || ""; }
					} catch { /* 略過這一格 */ }
					if (code && (code !== last || Date.now() - lastAt > 3000)) { last = code; lastAt = Date.now(); if (navigator.vibrate) navigator.vibrate(40); await onCode(code); }
					raf = setTimeout(tick, 250);
				};
				tick();
			} catch (e) { setErr("無法開啟相機：" + (e.message || e) + "（請確認已允許相機權限，或改用下方手動輸入）"); setOn(false); }
		})();
		return () => { stop = true; clearTimeout(raf); stream && stream.getTracks().forEach((t) => t.stop()); };
	}, [on]);
	return (<div className="scanner">
		<div className="scanrow"><button className={"btn" + (on ? " danger" : " primary")} onClick={() => { setErr(""); setOn(!on); }}>{on ? "關閉相機" : "開啟相機掃碼"}</button>
			<form onSubmit={(e) => { e.preventDefault(); if (txt.trim()) { onCode(txt.trim()); setTxt(""); } }}><input value={txt} placeholder="輸入或掃描資產編號後按 Enter" onChange={(e) => setTxt(e.target.value)} /><button className="btn" disabled={!txt.trim()}>標記找到</button></form></div>
		{err && <p className="err">{err}</p>}
		{on && <video id="scanvideo" ref={vref} className="scanvideo" playsInline muted />}
	</div>);
}

function AuditRun({ audit, admin, back }) {
	const scope = (() => { try { return JSON.parse(audit.note || "{}"); } catch { return {}; } })();
	const [items, setItems] = useState(null), [f, setF] = useState("pending"), [msg, setMsg] = useState(""), [loc, setLoc] = useState(scope.loc || ""), [who, setWho] = useState(""), [last, setLast] = useState(null);
	const opt = useOpt();
	const load = useCallback(() => api(`/records?kind=audit_item&ref=${audit.id}`).then((d) => setItems(d.rows)), [audit.id]);
	useEffect(() => { load(); }, [load]);
	const open = audit.status === "open";
	async function mark(id, status) { setItems((l) => l.map((x) => x.id === id ? { ...x, status } : x)); try { await api("/records/" + id, { method: "PATCH", body: JSON.stringify({ status }) }); } catch (e) { setMsg(e.message); load(); } }
	const scan = useCallback(async (code) => {
		try {
			const r = await api(`/audits/${audit.id}/scan`, { method: "POST", body: JSON.stringify({ code, loc, who }) });
			setLast({ ok: true, ...r }); load();
		} catch (e) { setLast({ ok: false, error: e.message }); }
	}, [audit.id, loc, who, load]);
	async function finish() { if (!confirm("結束盤點？\n沒掃到的資產只會留在「未掃到」清單，不會自動變成遺失。")) return; await api("/records/" + audit.id, { method: "PATCH", body: "{}" }); back(); }
	async function fix(r, field) {
		const v = field === "location" ? r.a : r.b, from = field === "location" ? r.location : r.asset_custodian;
		if (!confirm(`將「${r.asset_name}」的${field === "location" ? "位置" : "保管人"}由「${from || "空白"}」更新為「${v}」？`)) return;
		try { await api("/assets/" + r.asset_id, { method: "PATCH", body: JSON.stringify({ [field]: v }) }); setItems((l) => l.map((x) => x.id === r.id ? field === "location" ? { ...x, location: v } : { ...x, asset_custodian: v } : x)); } catch (e) { setMsg(e.message); }
	}
	const all = items || [];
	const extra = (r) => (r.note || "").startsWith("範圍外");
	const locBad = (r) => r.status === "found" && r.a && (r.location || "") !== r.a;
	const whoBad = (r) => r.status === "found" && r.b && (r.asset_custodian || "") !== r.b;
	const sets = { pending: all.filter((r) => r.status === "pending"), locbad: all.filter(locBad), whobad: all.filter(whoBad), extra: all.filter(extra), found: all.filter((r) => r.status === "found"), missing: all.filter((r) => r.status === "missing"), all };
	const shown = sets[f] || all;
	const TL = { pending: "未掃到", locbad: "位置不符", whobad: "保管人不符", extra: "範圍外", found: "已找到", missing: "遺失", all: "全部" };
	return (<div className="page wide2">
		<a className="backlink" onClick={back}>← 返回盤點列表</a>
		<h1>{audit.a}</h1><p className="muted">範圍：{audit.b || "全部資產"}・{day(audit.created_at)} 建立{!open && "・已結束"}</p>
		<div className="stats"><span>共 {all.length}</span><span className="g">已找到 {sets.found.length}</span><span>未掃到 {sets.pending.length}</span><span className={sets.locbad.length ? "late" : ""}>位置不符 {sets.locbad.length}</span><span className={sets.whobad.length ? "late" : ""}>保管人不符 {sets.whobad.length}</span><span>範圍外 {sets.extra.length}</span><span className="late">遺失 {sets.missing.length}</span></div>
		{admin && open && (<div className="form card"><b>現場掃碼盤點</b>
			<div className="two"><Combo label="目前所在位置（掃到時記錄）" value={loc} set={setLoc} options={opt.location} hint="例如 5F 攝影倉庫" />
				<Combo label="現場保管人（可留空）" value={who} set={setWho} options={(opt.staff || []).map((x) => x.name)} hint="有人持有時再選" strict /></div>
			<Scanner onCode={scan} />
			{last && (last.ok ? <div className={"scanres" + (last.locBad || last.whoBad || last.extra ? " warn" : "")}><b>{last.already ? "已掃過：" : "已標記找到："}{last.asset.name}</b><small>{last.asset.asset_no || ""}・系統位置 {last.asset.location || "未填"}・保管人 {last.asset.custodian || "未登記"}</small>
				{last.locBad && <em>位置不符（目前記錄為「{last.asset.location || "空白"}」）</em>}{last.whoBad && <em>保管人不符（記錄為「{last.asset.custodian || "空白"}」）</em>}{last.extra && <em>不在這次盤點範圍內，已列入「範圍外」</em>}</div>
				: <div className="scanres bad"><b>{last.error}</b></div>)}</div>)}
		<Tabs tabs={["pending", "locbad", "whobad", "extra", "found", "missing", "all"].map((k) => [k, `${TL[k]} ${sets[k].length}`])} v={f} set={setF} />
		{msg && <p className="err">{msg}</p>}
		<Table rows={items && shown} empty="沒有項目" cols={[
			{ h: "資產", w: "minmax(0,1fr)", f: AssetCell }, { h: "系統位置／保管人", w: "170px", f: (r) => <span className="nm"><b>{r.location || "—"}</b><small>{r.asset_custodian || "未登記"}</small></span> },
			{ h: "盤點時", w: "170px", f: (r) => r.status === "found" ? <span className="nm"><b className={locBad(r) ? "late" : ""}>{r.a || "—"}</b><small className={whoBad(r) ? "late" : ""}>{r.b || "—"}</small></span> : "—" },
			{ h: "結果", w: "210px", f: (r) => admin && open ? <>
				<button className={"btn" + (r.status === "found" ? " primary" : "")} onClick={() => mark(r.id, "found")}>找到</button> <button className={"btn" + (r.status === "missing" ? " danger" : "")} onClick={() => mark(r.id, "missing")}>遺失</button>
				{f === "locbad" && <> <button className="btn" onClick={() => fix(r, "location")}>更新資產位置</button></>}{f === "whobad" && <> <button className="btn" onClick={() => fix(r, "custodian")}>更新保管人</button></>}</>
				: f === "locbad" && admin ? <button className="btn" onClick={() => fix(r, "location")}>更新資產位置</button> : f === "whobad" && admin ? <button className="btn" onClick={() => fix(r, "custodian")}>更新保管人</button> : ({ found: "已找到", missing: "遺失", pending: "未掃到" })[r.status] }]} />
		{admin && open && <p><button className="btn" onClick={finish}>結束盤點</button></p>}
	</div>);
}

export function Audits({ admin }) {
	const [rows, load, err] = useRecords("audit"), [open, setOpen] = useState(null), [name, setName] = useState(() => { const d = new Date(Date.now() + 8 * 3600e3); return `${d.getUTCFullYear()} 年 ${d.getUTCMonth() + 1} 月盤點`; }), [cat, setCat] = useState(""), [loc, setLoc] = useState(""), [dept, setDept] = useState(""), [cats, setCats] = useState([]), [msg, setMsg] = useState("");
	const opt = useOpt();
	useEffect(() => { api("/assets?size=1").then((d) => setCats(d.categories)); }, []);
	const [pv, setPv] = useState(null);
	useEffect(() => { setPv(null); const t = setTimeout(() => api("/audits/preview?" + new URLSearchParams({ cat, loc, dept })).then(setPv).catch(() => {}), 150); return () => clearTimeout(t); }, [cat, loc, dept]);
	const defName = () => { const d = new Date(Date.now() + 8 * 3600e3); return `${d.getUTCFullYear()} 年 ${d.getUTCMonth() + 1} 月盤點`; };
	async function add() { setMsg(""); try { await api("/records", { method: "POST", body: JSON.stringify({ kind: "audit", a: name, cat, loc, dept }) }); setMsg("已建立盤點任務"); setName(defName()); setCat(""); setLoc(""); setDept(""); load(); } catch (e) { setMsg(e.message); } }
	async function delAudit(r) { if (!confirm(`刪除盤點任務「${r.a}」？\n任務與掃描紀錄會移除，不影響資產本身。`)) return; try { await api("/records/" + r.id, { method: "DELETE" }); load(); } catch (e) { setMsg(e.message); } }
	if (open) return <AuditRun audit={open} admin={admin} back={() => { setOpen(null); load(); }} />;
	return (<div className="page wide2">
		<h1>資產盤點</h1><p className="muted">先選要盤點的位置或部門建立任務，再用手機掃資產標籤的 QR Code 標記「找到」。沒掃到的不會直接算遺失，結案前可複盤「未掃到、位置不符、保管人不符」。</p>
		{admin && <div className="form card"><b>建立盤點任務</b>
			<label>任務名稱<input value={name} placeholder="例如：2026 年底 5F 倉庫盤點" onChange={(e) => setName(e.target.value)} /></label>
			<div className="two"><label>位置（可留空）<select value={loc} onChange={(e) => setLoc(e.target.value)}><option value="">不限位置</option>{(opt.location || []).map((x) => <option key={x} value={x}>{x}</option>)}</select></label>
				<label>部門（可留空）<select value={dept} onChange={(e) => setDept(e.target.value)}><option value="">不限部門</option>{(opt.department || []).map((x) => <option key={x} value={x}>{x}</option>)}</select></label></div>
			<label>類別（可留空）<select value={cat} onChange={(e) => setCat(e.target.value)}><option value="">全部類別（不含已報廢）</option>{cats.map((c) => <option key={c.category} value={c.category}>{c.category}（{c.n}）</option>)}</select></label>
			<p className="note" style={{ margin: 0 }}>{pv ? `應盤 ${pv.n} 筆${pv.disposed ? `（已排除報廢 ${pv.disposed} 筆；維修中、借出中仍列入盤點）` : "（維修中、借出中仍列入盤點）"}` : "計算中…"}</p>
			<div><button className="btn primary" disabled={!name || !pv || !pv.n} onClick={add}>建立</button></div></div>}
		{(msg || err) && <p className={/^已/.test(msg) ? "ok" : "err"}>{msg || err}</p>}
		<Table rows={rows} empty="還沒有盤點任務" cols={[
			{ h: "任務", w: "minmax(0,1fr)", f: (r) => <a className="lnk" onClick={() => setOpen(r)}>{r.a}</a> }, { h: "範圍", w: "170px", f: (r) => r.b || "全部" },
			{ h: "進度", w: "150px", f: (r) => `${r.n_all - r.n_pending}/${r.n_all}${r.n_missing ? `・遺失 ${r.n_missing}` : ""}` },
			{ h: "建立日", w: "90px", f: (r) => day(r.created_at) }, { h: "", w: "110px", f: (r) => <>{r.status === "open" ? "進行中" : "已結束"}{admin && <> <a className="lnk" onClick={() => delAudit(r)}>刪除</a></>}</> }]} />
	</div>);
}

export function Overview({ go }) {
	const [s, setS] = useState(null);
	useEffect(() => { api("/stats").then(setS); }, []);
	if (!s) return <div className="page"><h1>總覽</h1><p className="muted">載入中…</p></div>;
	const n = (k) => s.statuses.find((x) => x.status === k)?.n || 0;
	const card = (l, v, to, cls = "") => { const live = to && (v > 0 || to === "assets"); return live ? <a className={"stat link " + cls} onClick={() => go(to)}><b>{v}</b><small>{l}</small></a> : <div className={"stat idle"}><b>{v}</b><small>{l}{to && !v ? "・沒有待辦" : ""}</small></div>; };
	const max = Math.max(1, ...s.categories.map((c) => c.n));
	const ACT = { create: "入庫", import: "匯入", edit: "編輯", issue: "領用", return: "歸還", loan: "借出", repair: "報修", repair_done: "維修完成", disposal: "報廢申請", disposed: "報廢" };
	return (<div className="page wide2" style={{maxWidth:"none"}}>
		<h1>總覽</h1><p className="muted">資產現況與待處理事項。</p>
		<div className="ovw"><div>
		<div className="cards">{card("資產總數", s.total, "assets")}{card("使用中", n("in_use"), "assets?s=in_use")}{card("在庫", n("in_stock"), "assets?s=in_stock")}{card("維修中", n("repair"), "repairs")}{card("已報廢", n("disposed"), "disposals")}</div>
		<h2 className="sec">資料待補與保固判定</h2>
		<div className="cards">{card("缺存放位置", s.gaps.location, "gaps?k=location", s.gaps.location ? "warn" : "")}{card("缺保管人", s.gaps.custodian, "gaps?k=custodian", s.gaps.custodian ? "warn" : "")}{card("保固資料不足", s.gaps.warrantyUnknown, "gaps?k=warranty")}{card("保固確定未到期", s.gaps.warrantyOk)}</div>
		<p className="note">依各類別規則計算（共用器材要有存放位置、個人配發電腦要有保管人），規則可在「資料待補」頁調整。「保固資料不足」是沒填或不是日期格式，無法判定是否到期；「確定未到期」是有日期且超過 60 天。</p>
		<h2 className="sec">待處理</h2>
		<div className="cards">{card("借出中", s.loans, "loans")}{card("逾期未還", s.overdue, "loans?f=overdue", s.overdue ? "warn" : "")}{card("維修中案件", s.repairs, "repairs")}{card("待核准報廢", s.disposals, "disposals", s.disposals ? "warn" : "")}{card("進行中盤點", s.audits, "audits")}{card("保固 60 天內到期", s.warrantySoon, "assets?w=soon", s.warrantySoon ? "warn" : "")}{card("保固已過期", s.warrantyExpired, "assets?w=expired")}</div>
		<p className="note">已填金額的資產 {s.valueCount} 筆（占 {s.total ? Math.round((s.valueCount / s.total) * 100) : 0}%），合計 NT$ {Number(s.valueSum).toLocaleString("en-US")}；未填金額的資產不計入。保固只統計填寫為日期格式的資產。</p>
		<h2 className="sec">各類別數量</h2>{s.categories.map((c) => <div key={c.category} className="cbar"><span>{c.category || "（未分類）"}</span><i style={{ width: (c.n / max) * 100 + "%" }} /><em>{c.n}</em></div>)}
		</div><div className="side"><h2 className="sec">最近異動</h2>{s.recent.map((e, i) => <div key={i} className="ev"><b>{ACT[e.action] || e.action}</b> {e.name || "（已刪除）"}<small>{e.detail ? "・" + e.detail : ""}<br />{e.actor}・{tw(e.at)}</small></div>)}</div></div>
	</div>);
}

export function Reports() {
	const [cats, setCats] = useState([]), [cat, setCat] = useState(""), [st, setSt] = useState(""), [ev, setEv] = useState(null);
	useEffect(() => { api("/assets?size=1").then((d) => setCats(d.categories)); }, []);
	const href = "/api/export.csv?" + new URLSearchParams({ ...(cat && { category: cat }), ...(st && { status: st }) });
	return (<div className="page wide2">
		<h1>報表中心</h1><p className="muted">匯出資產清冊（CSV，可直接用 Excel 開啟）。</p>
		<div className="form card"><b>資產清冊</b>
			<div className="two"><label>類別<select value={cat} onChange={(e) => setCat(e.target.value)}><option value="">全部</option>{cats.map((c) => <option key={c.category} value={c.category}>{c.category}</option>)}</select></label>
				<label>狀態<select value={st} onChange={(e) => setSt(e.target.value)}><option value="">全部</option>{Object.entries(STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label></div>
			<div className="btnrow"><button className="btn primary" onClick={() => downloadXlsx()}>下載完整清冊 (.xlsx)</button><a className="btn" href={href} download>下載篩選結果 (.csv)</a></div></div>
		<div className="form card"><b>異動紀錄（最近 200 筆）</b>
			{!ev ? <div><button className="btn" onClick={() => api("/events").then((d) => setEv(d.rows))}>顯示</button></div>
				: <div className="rows tbl">{ev.map((e, i) => <div key={i} className="row" style={{ gridTemplateColumns: "130px minmax(0,1fr) 70px 80px" }}><span>{tw(e.at)}</span><span className="nm"><b>{e.name || "—"}</b><small>{e.detail}</small></span><span>{ACTION_ZH[e.action] || e.action}</span><span>{e.actor}</span></div>)}</div>}</div>
	</div>);
}

const MASTER = [["category", "類別"], ["brand", "品牌"], ["department", "部門"], ["location", "存放位置"], ["custodian", "保管人"], ["vendor", "採購單位"]];

export function Settings({ admin, me }) {
	const [field, setField] = useState("category"), [rows, setRows] = useState(null), [msg, setMsg] = useState(""), [pick, setPick] = useState(new Set()), [q, setQ] = useState("");
	const load = useCallback(() => { setRows(null); setPick(new Set()); api("/master?field=" + field).then((d) => setRows(d.rows)); }, [field]);
	useEffect(() => { load(); }, [load]);
	const label = MASTER.find((m) => m[0] === field)[1];
	async function ren(from, to) { setMsg(""); try { const r = await api("/master/rename", { method: "POST", body: JSON.stringify({ field, from, to }) }); setMsg(`已更新 ${r.n} 筆資產`); load(); } catch (e) { setMsg(e.message); } }
	async function rename(v) { const to = prompt(`把「${v}」改名為（與其他項目同名即合併；留空＝清除這個欄位的值）：`, v); if (to === null || to === v) return; if (!to.trim() && !confirm(`確定清除所有「${v}」的${label}嗎？`)) return; ren(v, to); }
	async function merge() { const names = [...pick]; const to = prompt(`把已選的 ${names.length} 個${label}合併為：`, names[0]); if (!to || !to.trim()) return; for (const n of names) if (n !== to.trim()) await ren(n, to.trim()); }
	const list = (rows || []).filter((r) => !q || r.v.toLowerCase().includes(q.toLowerCase()));
	return (<div className="page wide2">
		<h1>系統設定</h1><p className="muted">目前登入：{me.name}（{admin ? "管理" : "檢視"}）。</p>
		<div className="card"><b>主檔管理</b><p className="muted">資料庫裡實際用到的各種值。重複、拼錯或寫成欄位名稱的值，可改名、合併或清除（會同步更新所有相關資產，並影響下拉選單與報表統計）。</p>
			<div className="tabs2">{MASTER.map(([k, l]) => <a key={k} className={field === k ? "on" : ""} onClick={() => setField(k)}>{l}</a>)}</div>
			<input className="wide" placeholder={`搜尋${label}`} value={q} onChange={(e) => setQ(e.target.value)} />
			{msg && <p className="ok">{msg}</p>}
			{admin && pick.size > 1 && <div className="bulkbar"><b>已選 {pick.size} 項</b><button className="btn primary" onClick={merge}>合併成一項</button><button className="btn" onClick={() => setPick(new Set())}>取消選取</button></div>}
			{!rows ? <p className="muted">載入中…</p> : !list.length ? <p className="muted">沒有資料</p> :
				<div className="rows tbl">{list.map((r) => <div key={r.v} className="row" style={{ gridTemplateColumns: "26px minmax(0,1fr) 60px 120px" }}>
					{admin ? <input type="checkbox" checked={pick.has(r.v)} onChange={() => setPick((p) => { const n = new Set(p); n.has(r.v) ? n.delete(r.v) : n.add(r.v); return n; })} /> : <span />}
					<span>{r.v}</span><span className="muted">{r.n} 筆</span>
					{admin ? <span><button className="btn" onClick={() => rename(r.v)}>改名／合併</button></span> : <span />}</div>)}</div>}</div>
		<div className="card"><b>帳號與權限</b><p className="muted">管理者可新增、編輯、借用、維修、盤點、報廢、刪除；檢視帳號只能查詢。登入密碼由系統管理員在雲端設定，不會顯示在系統內。</p></div>
	</div>);
}
