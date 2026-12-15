import { useEffect, useState, useCallback } from "react";
import { api, STATUS } from "./api.js";
import { Combo, DateField, Chips, plusDays } from "./Fields.jsx";

const today = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);

function Pick({ pick, setPick }) {
	const [q, setQ] = useState(""), [rows, setRows] = useState([]);
	useEffect(() => { if (!q.trim()) { setRows([]); return; } const t = setTimeout(() => api("/assets?size=8&q=" + encodeURIComponent(q)).then((d) => setRows(d.rows)), 250); return () => clearTimeout(t); }, [q]);
	if (pick) return <div className="pickd"><b>{pick.name}</b><small>{[pick.asset_no, pick.brand].filter(Boolean).join("・")}</small><a onClick={() => setPick(null)}>更換</a></div>;
	return (<div>
		<input className="wide" placeholder="輸入資產名稱或編號搜尋" value={q} onChange={(e) => setQ(e.target.value)} />
		<div className="rows pick">{rows.map((r) => (
			<div key={r.id} className="row" onClick={() => { setPick(r); setQ(""); }} style={{ gridTemplateColumns: "1fr 120px 70px" }}>
				<div className="nm"><b>{r.name}</b><small>{[r.asset_no, r.brand].filter(Boolean).join("・")}</small></div><div className="cu">{r.custodian || "—"}</div><span className={"pill " + r.status}>{STATUS[r.status]}</span></div>))}</div>
	</div>);
}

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
const AssetCell = (r) => <span className="nm"><b>{r.asset_name}</b><small>{[r.asset_no, r.category].filter(Boolean).join("・")}</small></span>;
const day = (s) => (s || "").slice(0, 10);

export function Loans({ admin }) {
	const [v, setV] = useState("open"), [rows, load, err] = useRecords("loan", v);
	const opt = useOpt(), [pick, setPick] = useState(null), [who, setWho] = useState(""), [due, setDue] = useState(""), [msg, setMsg] = useState("");
	async function add() { setMsg(""); try { await api("/records", { method: "POST", body: JSON.stringify({ kind: "loan", asset_id: pick?.id, who, a: due }) }); setPick(null); setWho(""); setDue(""); load(); } catch (e) { setMsg(e.message); } }
	async function back(id) { try { await api("/records/" + id, { method: "PATCH", body: "{}" }); load(); } catch (e) { setMsg(e.message); } }
	return (<div className="page wide2">
		<h1>借用管理</h1><p className="muted">登記資產借出與歸還，逾期會標示紅色。</p>
		{admin && <div className="form card"><b>登記借出</b><Pick pick={pick} setPick={setPick} />
			<div className="two"><Combo label="借用人" req value={who} set={setWho} options={opt.custodian} hint="同仁姓名" />
				<DateField label="預計歸還日" value={due} set={setDue} extra={[7, 14, 30].map((n) => <button key={n} type="button" className="btn" onClick={() => setDue(plusDays(n))}>{n} 天</button>)} /></div>
			<div><button className="btn primary" disabled={!pick || !who} onClick={add}>登記借出</button></div></div>}
		{(msg || err) && <p className="err">{msg || err}</p>}
		<Tabs tabs={[["open", "借出中"], ["closed", "已歸還"]]} v={v} set={setV} />
		<Table rows={rows} empty="目前沒有紀錄" cols={[
			{ h: "資產", w: "minmax(0,1fr)", f: AssetCell }, { h: "借用人", w: "90px", f: (r) => r.who },
			{ h: "借出日", w: "90px", f: (r) => day(r.created_at) },
			{ h: "預計歸還", w: "100px", f: (r) => <span className={r.status === "open" && r.a && r.a < today() ? "late" : ""}>{r.a || "—"}{r.status === "open" && r.a && r.a < today() ? "（逾期）" : ""}</span> },
			{ h: v === "open" ? "" : "歸還日", w: "80px", f: (r) => r.status === "open" ? (admin ? <button className="btn" onClick={() => back(r.id)}>歸還</button> : "") : day(r.closed_at) }]} />
	</div>);
}

export function Repairs({ admin }) {
	const [v, setV] = useState("open"), [rows, load, err] = useRecords("repair", v);
	const opt = useOpt(), [pick, setPick] = useState(null), [issue, setIssue] = useState(""), [vendor, setVendor] = useState(""), [msg, setMsg] = useState("");
	async function add() { setMsg(""); try { await api("/records", { method: "POST", body: JSON.stringify({ kind: "repair", asset_id: pick?.id, a: issue, who: vendor }) }); setPick(null); setIssue(""); setVendor(""); load(); } catch (e) { setMsg(e.message); } }
	async function done(r) { const cost = prompt("維修費用（可留空）", ""); if (cost === null) return; try { await api("/records/" + r.id, { method: "PATCH", body: JSON.stringify({ b: cost }) }); load(); } catch (e) { setMsg(e.message); } }
	return (<div className="page wide2">
		<h1>維修紀錄</h1><p className="muted">報修後資產狀態會變成「維修中」，維修完成後自動回到「使用中」。</p>
		{admin && <div className="form card"><b>登記報修</b><Pick pick={pick} setPick={setPick} />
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
		{admin && <div className="form card"><b>提出報廢申請</b><Pick pick={pick} setPick={setPick} />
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

function AuditRun({ audit, admin, back }) {
	const [items, setItems] = useState(null), [f, setF] = useState("pending"), [msg, setMsg] = useState("");
	const load = useCallback(() => api(`/records?kind=audit_item&ref=${audit.id}`).then((d) => setItems(d.rows)), [audit.id]);
	useEffect(() => { load(); }, [load]);
	async function mark(id, status) { setItems((l) => l.map((x) => x.id === id ? { ...x, status } : x)); try { await api("/records/" + id, { method: "PATCH", body: JSON.stringify({ status }) }); } catch (e) { setMsg(e.message); load(); } }
	async function finish() { if (!confirm("結束盤點？未盤點的項目會維持未盤。")) return; await api("/records/" + audit.id, { method: "PATCH", body: "{}" }); back(); }
	const cnt = (s) => (items || []).filter((x) => x.status === s).length;
	const shown = (items || []).filter((x) => f === "all" || x.status === f);
	const open = audit.status === "open";
	return (<div className="page wide2">
		<a className="backlink" onClick={back}>← 返回盤點列表</a>
		<h1>{audit.a}</h1><p className="muted">範圍：{audit.b || "全部類別"}・{day(audit.created_at)} 建立{!open && "・已結束"}</p>
		<div className="stats"><span>共 {(items || []).length}</span><span className="g">已找到 {cnt("found")}</span><span className="late">遺失 {cnt("missing")}</span><span>未盤 {cnt("pending")}</span></div>
		<Tabs tabs={[["pending", "未盤"], ["found", "已找到"], ["missing", "遺失"], ["all", "全部"]]} v={f} set={setF} />
		{msg && <p className="err">{msg}</p>}
		<Table rows={items && shown} empty="沒有項目" cols={[
			{ h: "資產", w: "minmax(0,1fr)", f: AssetCell }, { h: "位置", w: "110px", f: (r) => r.location || "—" },
			{ h: "盤點結果", w: "150px", f: (r) => admin && open ? <><button className={"btn" + (r.status === "found" ? " primary" : "")} onClick={() => mark(r.id, "found")}>找到</button> <button className={"btn" + (r.status === "missing" ? " danger" : "")} onClick={() => mark(r.id, "missing")}>遺失</button></> : ({ found: "已找到", missing: "遺失", pending: "未盤" })[r.status] }]} />
		{admin && open && <p><button className="btn" onClick={finish}>結束盤點</button></p>}
	</div>);
}

export function Audits({ admin }) {
	const [rows, load, err] = useRecords("audit"), [open, setOpen] = useState(null), [name, setName] = useState(() => { const d = new Date(Date.now() + 8 * 3600e3); return `${d.getUTCFullYear()} 年 ${d.getUTCMonth() + 1} 月盤點`; }), [cat, setCat] = useState(""), [cats, setCats] = useState([]), [msg, setMsg] = useState("");
	useEffect(() => { api("/assets?size=1").then((d) => setCats(d.categories)); }, []);
	async function add() { setMsg(""); try { await api("/records", { method: "POST", body: JSON.stringify({ kind: "audit", a: name, b: cat }) }); setCat(""); load(); } catch (e) { setMsg(e.message); } }
	if (open) return <AuditRun audit={open} admin={admin} back={() => { setOpen(null); load(); }} />;
	return (<div className="page wide2">
		<h1>資產盤點</h1><p className="muted">建立盤點任務後，逐項標示「找到」或「遺失」，遺失的項目可回頭處理。</p>
		{admin && <div className="form card"><b>建立盤點任務</b>
			<label>任務名稱<input value={name} placeholder="例如：2026 年底攝影器材盤點" onChange={(e) => setName(e.target.value)} /></label>
			<label>盤點範圍<select value={cat} onChange={(e) => setCat(e.target.value)}><option value="">全部類別（不含已報廢）</option>{cats.map((c) => <option key={c.category} value={c.category}>{c.category}（{c.n}）</option>)}</select></label>
			<div><button className="btn primary" disabled={!name} onClick={add}>建立</button></div></div>}
		{(msg || err) && <p className="err">{msg || err}</p>}
		<Table rows={rows} empty="還沒有盤點任務" cols={[
			{ h: "任務", w: "minmax(0,1fr)", f: (r) => <a className="lnk" onClick={() => setOpen(r)}>{r.a}</a> }, { h: "範圍", w: "130px", f: (r) => r.b || "全部" },
			{ h: "進度", w: "130px", f: (r) => `${r.n_all - r.n_pending}/${r.n_all}${r.n_missing ? `・遺失 ${r.n_missing}` : ""}` },
			{ h: "建立日", w: "90px", f: (r) => day(r.created_at) }, { h: "", w: "60px", f: (r) => r.status === "open" ? "進行中" : "已結束" }]} />
	</div>);
}

export function Overview({ go }) {
	const [s, setS] = useState(null);
	useEffect(() => { api("/stats").then(setS); }, []);
	if (!s) return <div className="page"><h1>總覽</h1><p className="muted">載入中…</p></div>;
	const n = (k) => s.statuses.find((x) => x.status === k)?.n || 0;
	const card = (l, v, to, cls = "") => <a className={"stat " + cls} onClick={() => to && go(to)}><b>{v}</b><small>{l}</small></a>;
	const max = Math.max(1, ...s.categories.map((c) => c.n));
	const ACT = { create: "入庫", import: "匯入", edit: "編輯", issue: "領用", return: "歸還", loan: "借出", repair: "報修", repair_done: "維修完成", disposal: "報廢申請", disposed: "報廢" };
	return (<div className="page wide2" style={{maxWidth:"none"}}>
		<h1>總覽</h1><p className="muted">資產現況與待處理事項。</p>
		<div className="ovw"><div>
		<div className="cards">{card("資產總數", s.total, "assets")}{card("使用中", n("in_use"))}{card("在庫", n("in_stock"))}{card("維修中", n("repair"), "repairs")}{card("已報廢", n("disposed"), "disposals")}</div>
		<h2 className="sec">待處理</h2>
		<div className="cards">{card("借出中", s.loans, "loans")}{card("逾期未還", s.overdue, "loans", s.overdue ? "warn" : "")}{card("維修中案件", s.repairs, "repairs")}{card("待核准報廢", s.disposals, "disposals", s.disposals ? "warn" : "")}{card("進行中盤點", s.audits, "audits")}</div>
		<h2 className="sec">各類別數量</h2>{s.categories.map((c) => <div key={c.category} className="cbar"><span>{c.category || "（未分類）"}</span><i style={{ width: (c.n / max) * 100 + "%" }} /><em>{c.n}</em></div>)}
		</div><div className="side"><h2 className="sec">最近異動</h2>{s.recent.map((e, i) => <div key={i} className="ev"><b>{ACT[e.action] || e.action}</b> {e.name || "（已刪除）"}<small>{e.detail ? "・" + e.detail : ""}<br />{e.actor}・{e.at}</small></div>)}</div></div>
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
			<div><a className="btn primary" href={href} download>下載 CSV</a></div></div>
		<div className="form card"><b>異動紀錄（最近 200 筆）</b>
			{!ev ? <div><button className="btn" onClick={() => api("/events").then((d) => setEv(d.rows))}>顯示</button></div>
				: <div className="rows tbl">{ev.map((e, i) => <div key={i} className="row" style={{ gridTemplateColumns: "130px minmax(0,1fr) 70px 80px" }}><span>{e.at}</span><span className="nm"><b>{e.name || "—"}</b><small>{e.detail}</small></span><span>{e.action}</span><span>{e.actor}</span></div>)}</div>}</div>
	</div>);
}

export function Settings({ admin, me }) {
	const [cats, setCats] = useState([]), [msg, setMsg] = useState("");
	const load = () => api("/assets?size=1").then((d) => setCats(d.categories));
	useEffect(() => { load(); }, []);
	async function rename(c) { const to = prompt(`把「${c.category}」改名為：`, c.category); if (!to || to === c.category) return; try { await api("/categories/rename", { method: "POST", body: JSON.stringify({ from: c.category, to }) }); load(); } catch (e) { setMsg(e.message); } }
	return (<div className="page wide2">
		<h1>系統設定</h1><p className="muted">目前登入：{me.name}（{admin ? "管理" : "檢視"}）。</p>
		<div className="form card"><b>資產類別</b><p className="muted">類別來自匯入的分頁名稱；管理者可改名（會同步更新該類別所有資產）。</p>
			{msg && <p className="err">{msg}</p>}
			<div className="rows tbl">{cats.map((c) => <div key={c.category} className="row" style={{ gridTemplateColumns: "minmax(0,1fr) 60px 60px" }}><span>{c.category || "（未分類）"}</span><span>{c.n} 筆</span>{admin && c.category ? <button className="btn" onClick={() => rename(c)}>改名</button> : <span />}</div>)}</div></div>
		<div className="form card"><b>帳號與權限</b><p className="muted">管理者可新增、編輯、借用、維修、盤點、報廢；檢視帳號只能查詢。登入密碼存在 Cloudflare secret，請在 Cloudflare 重新設定（ADMIN_PASSWORD／STAFF_PASSWORD），不會顯示在系統內。</p></div>
	</div>);
}
