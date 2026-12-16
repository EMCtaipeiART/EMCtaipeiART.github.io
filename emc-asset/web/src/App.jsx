import { useEffect, useState, useCallback, lazy, Suspense } from "react";
import { api, STATUS, tw } from "./api.js";
const Import = lazy(() => import("./Import.jsx"));
import { uploadImage, backfillThumbs } from "./img.js";
import { Combo, DateField, isDate, isNum, addDays } from "./Fields.jsx";
import { Pick } from "./Fields.jsx";
const L = (n) => lazy(() => import("./Stages.jsx").then((m) => ({ default: m[n] })));
const O = (n) => lazy(() => import("./Ops.jsx").then((m) => ({ default: m[n] })));
const Gaps = O("Gaps"), Handover = O("Handover");
const Loans = L("Loans"), Repairs = L("Repairs"), Disposals = L("Disposals"), Audits = L("Audits"), Overview = L("Overview"), Reports = L("Reports"), Settings = L("Settings");
const downloadXlsx = () => import("./sheetio.js").then((m) => m.downloadXlsx());


const I = (d) => (p) => (<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden {...p}>{d}</svg>);
const ICON = {
	overview: I(<><path d="M3 11l9-7 9 7" /><path d="M5 10v10h14V10" /></>),
	assets: I(<><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" /><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" /></>),
	intake: I(<><path d="M4 13l2-8h12l2 8" /><path d="M4 13v6h16v-6h-5l-1 2h-4l-1-2z" /></>),
	custody: I(<><path d="M7 7h13l-3-3M17 17H4l3 3" /></>),
	loans: I(<><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></>),
	gaps: I(<><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 8h6M9 12h6M9 16h3" /></>),
	handover: I(<><path d="M5 8h12l-3-3" /><path d="M19 16H7l3 3" /></>),
	audits: I(<><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4h6v3H9zM9 14l2 2 4-4" /></>),
	repairs: I(<><path d="M14.5 6.5a4 4 0 0 0-5 5L4 17l3 3 5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5-2-.5-.5-2z" /></>),
	disposals: I(<><path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 11v6M14 11v6" /></>),
	reports: I(<><path d="M5 20V10M12 20V4M19 20v-7" /></>),
	settings: I(<><circle cx="12" cy="12" r="3" /><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" /></>),
	list: I(<><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" /></>),
	grid: I(<><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></>),
	plus: I(<path d="M12 5v14M5 12h14" />),
};
const NAV = [
	["overview", "總覽", true], ["assets", "資產管理", true], ["intake", "資產入庫", true], ["custody", "領用與歸還", true],
	["loans", "借用管理", true], ["handover", "人員交接", true], ["gaps", "資料待補", true], ["audits", "資產盤點", true], ["repairs", "維修紀錄", true], ["disposals", "報廢管理", true],
	["reports", "報表中心", true], ["settings", "系統設定", true],
];

function SortIcon({ dir }) {
	return (
		<svg className="sorticon" viewBox="0 0 10 14" width="9" height="12" aria-hidden fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
			<path d="M2 5.2L5 2l3 3.2" stroke={dir === "asc" ? "#0b8a5a" : "#c3c9cf"} />
			<path d="M2 8.8L5 12l3-3.2" stroke={dir === "desc" ? "#0b8a5a" : "#c3c9cf"} />
		</svg>
	);
}

function Login({ onOk }) {
	const [pw, setPw] = useState(""), [err, setErr] = useState("");
	async function go(e) {
		e.preventDefault(); setErr("");
		try { await api("/login", { method: "POST", body: JSON.stringify({ password: pw }) }); onOk(); } catch (x) { setErr(x.message); }
	}
	return (
		<form className="login" onSubmit={go}>
			<img src="/favicon.svg" width="56" alt="" />
			<h1>EMC Asset</h1><p className="muted">凱曜網路資產管理</p>
			<input type="password" placeholder="密碼" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus />
			{err && <div className="err">{err}</div>}
			<button className="btn primary" type="submit">登入</button>
		</form>
	);
}

const EDIT_FIELDS = [["name", "名稱", 1], ["asset_no", "資產編號"], ["category", "類別"], ["brand", "品牌"], ["model", "型號／序號"], ["qty", "數量"], ["vendor", "採購單位"], ["purchase_date", "採購日期"], ["price", "採購金額"], ["warranty", "保固"], ["location", "存放位置"], ["custodian", "保管人"], ["department", "部門"]];
const pickEdit = (a) => Object.fromEntries([...EDIT_FIELDS.map(([k]) => k), "status", "note"].map((k) => [k, a[k] ?? ""]));

function ImageField({ img, setImg }) {
	const [over, setOver] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState("");
	async function take(f) {
		if (!f || !/^image\//.test(f.type)) { setErr("請選擇圖片檔"); return; }
		setErr(""); setBusy(true);
		try { setImg(await uploadImage(f)); } catch (x) { setErr(x.message); }
		setBusy(false);
	}
	const onPaste = (e) => { const f = [...(e.clipboardData?.files || [])][0]; if (f) { e.preventDefault(); take(f); } };
	return (
		<div className="imgedit">
			<label className={"drop" + (over ? " over" : "") + (img ? " has" : "")} tabIndex={0} onPaste={onPaste}
				onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
				onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]); }}>
				{img ? <img className="photo" src={`/api/img/${img}`} alt="" /> : <div className="dropmsg"><b>{busy ? "上傳中…" : "點一下選擇照片"}</b><small>也可以把照片拖曳進來，或直接貼上（Ctrl／⌘+V）</small></div>}
				<input type="file" accept="image/*" hidden onChange={(e) => { take(e.target.files[0]); e.target.value = ""; }} />
			</label>
			{img && <div className="imgbtns"><span className="muted">點圖片可更換</span><button type="button" className="btn" onClick={() => setImg(null)}>移除圖片</button></div>}
			{err && <div className="err">{err}</div>}
		</div>
	);
}

function SpecField({ rows, setRows }) {
	return (
		<div className="specedit">
			<div className="mlabel0">其他欄位（規格、CPU、RAM、顏色…）</div>
			{rows.map(([k, v], i) => (
				<div className="specrow" key={i}>
					<input placeholder="欄位名稱" value={k} onChange={(e) => setRows(rows.map((x, n) => (n === i ? [e.target.value, x[1]] : x)))} />
					<input placeholder="內容" value={v} onChange={(e) => setRows(rows.map((x, n) => (n === i ? [x[0], e.target.value] : x)))} />
					<button type="button" className="x" title="刪除" onClick={() => setRows(rows.filter((_, n) => n !== i))}>✕</button>
				</div>))}
			<button type="button" className="btn" onClick={() => setRows([...rows, ["", ""]])}>＋ 新增欄位</button>
		</div>
	);
}

function Qr({ id, name, no }) {
	const [url, setUrl] = useState("");
	const link = `${location.origin}/#/asset/${id}`;
	useEffect(() => { import("qrcode").then((m) => m.default.toDataURL(link, { margin: 1, width: 220 })).then(setUrl); }, [link]);
	function print() {
		const w = window.open("", "_blank", "width=420,height=520");
		if (!w) return;
		const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
		w.document.write(`<title>標籤</title><body style="font-family:-apple-system,'PingFang TC',sans-serif;margin:0;display:flex;justify-content:center"><div style="width:6cm;border:1px solid #000;padding:8px;margin:12px;text-align:center"><img src="${url}" style="width:5cm"/><div style="font-size:13px;font-weight:700;margin-top:4px">${esc(name)}</div><div style="font-size:12px">${esc(no || "#" + id)}</div><div style="font-size:10px;color:#555">凱曜網路 EMC Asset</div></div><script>onload=()=>setTimeout(()=>print(),150)<\/script></body>`);
		w.document.close();
	}
	return <div className="qrbox">{url && <img src={url} width="96" height="96" alt="QR Code" />}<div><b>資產標籤</b><small>用手機相機掃描可直接開啟這筆資產</small><button type="button" className="btn" onClick={print}>列印標籤</button></div></div>;
}

const money = (v) => (/^\d+(\.\d+)?$/.test(String(v)) ? "NT$ " + Number(v).toLocaleString("en-US") : v);

function AvailBox({ a, loan, repair }) {
	const today = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
	let tone = "ok", can = "可借出", why = a.status === "in_use" ? "使用中，若要借出請先確認保管人同意" : "在庫，可直接借出";
	if (a.status === "disposed") { tone = "no"; can = "不可借"; why = "已報廢"; }
	else if (a.status === "repair") { tone = "no"; can = "不可借"; why = "維修中" + (repair ? `：${repair.issue || ""}${repair.vendor ? `（${repair.vendor}）` : ""}，完成後才能借出` : ""); }
	else if (loan) { tone = "warn"; can = "借出中"; why = `借給 ${loan.who}，預計 ${loan.due || "未定"} 歸還${loan.due && loan.due < today ? "（已逾期）" : ""}`; }
	return (<div className={"avail " + tone}><div><small>保管人</small><b>{a.custodian || "未登記"}</b></div><div><small>目前位置</small><b>{a.location || "未填"}</b></div><div><small>能不能借</small><b>{can}</b></div><p>{why}</p></div>);
}

function Detail({ id, admin, onClose, onChanged, startEdit }) {
	const [d, setD] = useState(null), [edit, setEdit] = useState(null), [opt, setOpt] = useState({});
	useEffect(() => { if (edit && !opt.category) api("/options").then(setOpt).catch(() => {}); }, [!!edit]);
	const load = useCallback(() => api("/assets/" + id).then(setD), [id]);
	useEffect(() => { setEdit(null); load(); }, [load]);
	useEffect(() => { if (startEdit && d && d.asset.id === id) setEdit({ ...pickEdit(d.asset), _spec: Object.entries(d.asset.spec ? JSON.parse(d.asset.spec) : {}), _img: d.asset.image_id }); }, [startEdit, d && d.asset.id]);
	if (!d) return <aside className="detail" />;
	const a = d.asset, spec = a.spec ? JSON.parse(a.spec) : {};
	const rows = [["類別", a.category], ["資產編號", a.asset_no], ["品牌", a.brand], ["型號／序號", a.model], ["數量", a.qty], ["位置", a.location], ["保管人", a.custodian], ["部門", a.department], ["採購單位", a.vendor], ["採購日期", a.purchase_date], ["採購金額", money(a.price)], ["保固", a.warranty], ["備註", a.note], ...Object.entries(spec)].filter(([, v]) => v);
	async function save() {
		const { _spec, _img, ...fields } = edit;
		await api("/assets/" + id, { method: "PATCH", body: JSON.stringify({ ...fields, spec: Object.fromEntries(_spec.filter(([k]) => k.trim())), image_id: _img ?? null }) });
		setEdit(null); load(); onChanged();
	}
	return (
		<aside className="detail">
			<div className="dhead"><b>資產詳情</b><button className="x" onClick={onClose}>✕</button></div>
			{edit ? <ImageField img={edit._img} setImg={(v) => setEdit((x) => ({ ...x, _img: v }))} /> : a.image_id && <img className="photo" src={`/api/img/${a.image_id}`} alt="" />}
			<div className="dtitle"><h2>{a.name}</h2><span className={"pill " + a.status}>{STATUS[a.status]}</span></div>
			{edit ? (
				<div className="form">
					<div className="edit"><AssetFields f={edit} setF={setEdit} opt={opt} /></div>
					<label className="full">備註<textarea rows="3" value={edit.note ?? ""} onChange={(e) => setEdit({ ...edit, note: e.target.value })} /></label>
					<SpecField rows={edit._spec} setRows={(v) => setEdit({ ...edit, _spec: v })} />
					<div><button className="btn primary" onClick={save}>儲存</button> <button className="btn" onClick={() => setEdit(null)}>取消</button></div>
				</div>
			) : (<>
				<AvailBox a={a} loan={d.loan} repair={d.repair} />
				<dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{String(v)}</dd></div>)}</dl>
				<Qr id={a.id} name={a.name} no={a.asset_no} />
				{admin && <div className="dact"><button className="btn" onClick={() => setEdit({ ...pickEdit(a), _spec: Object.entries(spec), _img: a.image_id })}>編輯</button><button className="btn danger-o" onClick={async () => { if (!confirm(`確定要刪除「${a.name}」嗎？\n這筆資產與它的異動紀錄會一併移除，無法復原。\n（只是不用了，請改用「報廢管理」。）`)) return; try { await api("/assets/" + a.id, { method: "DELETE" }); onClose(); onChanged(); } catch (e) { alert(e.message); } }}>刪除</button></div>}
				{d.events.length > 0 && <details className="evlog"><summary><svg className="chev" viewBox="0 0 10 10" width="9" height="9" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3 1.5L6.5 5 3 8.5" /></svg>異動紀錄（{d.events.length}）</summary>{d.events.map((e, i) => <div className="ev" key={i}>{tw(e.at)}　{e.actor}　{e.action === "import" ? "匯入 " + (e.detail || "") : e.detail}</div>)}</details>}
			</>)}
		</aside>
	);
}

const skippedMsg = (r) => (r && r.skipped && r.skipped.length ? `已更新 ${r.n} 筆；${r.skipped.length} 筆因借用中等原因未變更：\n` + r.skipped.slice(0, 8).map((x) => `・${x.name}：${x.reason}`).join("\n") + (r.skipped.length > 8 ? "\n…" : "") : "");
function Assets({ admin, goIntake, goImport, initialSel, initW, initS }) {
	const [q, setQ] = useState(""), [cat, setCat] = useState(""), [st, setSt] = useState(initS || ""), [page, setPage] = useState(1), [view, setView] = useState("list"), [w, setW] = useState(initW || "");
	const [data, setData] = useState({ rows: [], total: 0, categories: [], statuses: [] }), [ready, setReady] = useState(false), [bulkAll, setBulkAll] = useState(false), [busy, setBusy] = useState(false), [sel, setSel] = useState(initialSel || null), [all, setAll] = useState(0), [menu, setMenu] = useState(null), [editNow, setEditNow] = useState(0), [sort, setSort] = useState(["", "asc"]), [chk, setChk] = useState(new Set());
	useEffect(() => { const c = () => setMenu(null); window.addEventListener("click", c); return () => window.removeEventListener("click", c); }, []);
	const toggleSort = (k) => { setSort(sort[0] === k ? [k, sort[1] === "asc" ? "desc" : "asc"] : [k, "asc"]); setPage(1); };
	const arrow = (k) => <SortIcon dir={sort[0] === k ? sort[1] : null} />;
	const allOn = data.rows.length > 0 && data.rows.every((r) => chk.has(r.id));
	const toggle = (id) => setChk((c) => { const n = new Set(c); n.has(id) ? n.delete(id) : n.add(id); return n; });
	const toggleAll = () => setChk(allOn ? new Set() : new Set(data.rows.map((r) => r.id)));
	async function bulk(status, matching) {
		const n = matching ? data.total : chk.size;
		if (!confirm(`將${matching ? "符合條件的" : "已選的"} ${n} 筆資產改為「${STATUS[status]}」，確定嗎？`)) return;
		const r = await api("/assets/bulk", { method: "POST", body: JSON.stringify(matching ? { status, filter: { q, category: cat, status: st } } : { ids: [...chk], status }) });
		setChk(new Set()); load(); const m = skippedMsg(r); if (m) alert(m);
	}
	async function delAsset(r) { setMenu(null); if (!confirm(`確定要刪除「${r.name}」嗎？\n這筆資產與它的異動紀錄會一併移除，無法復原。\n（只是不用了，請改用「報廢管理」。）`)) return; try { await api("/assets/" + r.id, { method: "DELETE" }); if (sel === r.id) setSel(null); load(); } catch (e) { alert(e.message); } }
	async function setStatus(id, status) { setMenu(null); if (!confirm(`確定改為「${STATUS[status]}」嗎？`)) return; try { await api("/assets/" + id, { method: "PATCH", body: JSON.stringify({ status }) }); } catch (e) { alert(e.message); } load(); }
	const load = useCallback(() => {
		const p = new URLSearchParams({ page, size: 50 }); if (q) p.set("q", q); if (cat) p.set("category", cat); if (st) p.set("status", st); if (w) p.set("w", w);
		if (sort[0]) { p.set("sort", sort[0]); p.set("dir", sort[1]); }
		setBusy(true);
		api("/assets?" + p).then((d) => { setData(d); setReady(true); setAll(d.statuses.reduce((n, x) => n + x.n, 0)); }).finally(() => setBusy(false));
	}, [q, cat, st, page, sort, w]);
	useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t); }, [load]);
	useEffect(() => { if (initialSel) setSel(initialSel); }, [initialSel]);
	useEffect(() => { history.replaceState(null, "", "#/assets" + (sel ? "/" + sel : "") + (w ? "?w=" + w : "")); }, [sel, w]);
	const pages = Math.max(1, Math.ceil(data.total / 50));
	const cnt = (k) => data.statuses.find((x) => x.status === k)?.n ?? 0;
	const tabs = [["", "全部資產", ready ? all : "…"], ["in_use", "使用中", ready ? cnt("in_use") : "…"], ["in_stock", "在庫", ready ? cnt("in_stock") : "…"], ["repair", "維修中", ready ? cnt("repair") : "…"], ["disposed", "已報廢", ready ? cnt("disposed") : "…"]];
	return (
		<div className={"split" + (sel ? " open" : "")}>
			<section className="list">
				<div className="bar"><h1>資產管理 <span className="count">{ready ? all : "…"}</span></h1>
					<div className="barbtns"><button className="btn" onClick={() => downloadXlsx().catch((e) => alert(e.message))}>匯出清冊</button>{admin && <button className="btn" onClick={goImport}>匯入清冊</button>}{admin && <button className="btn primary withicon" onClick={goIntake}><ICON.plus width="14" height="14" />新增資產</button>}</div></div>
				<div className="tabs">{tabs.map(([k, l, n]) => <button key={k} className={"tab" + (st === k ? " on" : "")} onClick={() => { setSt(k); setPage(1); }}>{l}<span>{n}</span></button>)}</div>
				{w && <div className="matchnote">{w === "soon" ? "保固 60 天內到期" : "保固已過期"}：{busy ? "…" : data.total} 筆（依到期日排序）<a onClick={() => { setW(""); setPage(1); }}>清除</a></div>}
				{ready && (q || cat || st) && <div className="matchnote">{busy ? "搜尋中…" : `符合條件 ${data.total} 筆`}<a onClick={() => { setQ(""); setCat(""); setSt(""); setPage(1); }}>清除條件</a></div>}
				<div className="filters">
					<input placeholder="搜尋名稱、編號、品牌、保管人、位置" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
					<select value={cat} onChange={(e) => { setCat(e.target.value); setPage(1); }}><option value="">全部類別</option>{data.categories.map((c) => <option key={c.category} value={c.category}>{c.category}（{c.n}）</option>)}</select>
					<div className="seg"><button className={view === "list" ? "on" : ""} onClick={() => setView("list")} title="列表"><ICON.list /></button><button className={view === "grid" ? "on" : ""} onClick={() => setView("grid")} title="卡片"><ICON.grid /></button></div>
				</div>
				{view === "list" ? (
					<>
					{admin && chk.size > 0 && (<div className="bulkbar"><b>已選 {chk.size} 筆</b><span>批次改為：</span>{Object.entries(STATUS).map(([k, v]) => <button key={k} className="btn" onClick={() => bulk(k)}>{v}</button>)}<button className="btn" onClick={() => setChk(new Set())}>取消選取</button>{data.total > chk.size && (q || cat || st) && <span className="matchall">或對<a onClick={() => setBulkAll(true)}>符合條件的全部 {data.total} 筆</a>操作</span>}</div>)}
					{admin && bulkAll && (<div className="bulkbar"><b>符合條件的全部 {data.total} 筆</b><span>批次改為：</span>{Object.entries(STATUS).map(([k, v]) => <button key={k} className="btn" onClick={async () => { await bulk(k, true); setBulkAll(false); }}>{v}</button>)}<button className="btn" onClick={() => setBulkAll(false)}>取消</button></div>)}
					<div className="rows">
						<div className="row head"><label className="ck"><input type="checkbox" checked={allOn} onChange={toggleAll} /></label><span className="sortable namehead" onClick={() => toggleSort("name")}>資產名稱{arrow("name")}</span><span className="sortable" onClick={() => toggleSort("category")}>類別{arrow("category")}</span><span className="sortable" onClick={() => toggleSort("holder")}>保管人／位置{arrow("holder")}</span><span className="sortable" onClick={() => toggleSort("status")}>狀態{arrow("status")}</span><span /></div>
						{data.rows.map((r) => (
							<div key={r.id} className={"row" + (sel === r.id ? " on" : "")} onClick={() => setSel(r.id)}>
								<div className="thumbwrap" onClick={(e) => e.stopPropagation()}><label className="ck"><input type="checkbox" checked={chk.has(r.id)} onChange={() => toggle(r.id)} /></label></div>
								<div className="thumb">{r.image_id ? <img loading="lazy" decoding="async" src={`/api/img/${r.image_id}?t=1`} alt="" /> : null}</div>
								<div className="nm"><b>{r.name}</b><small>{[r.asset_no, r.brand, r.model].filter(Boolean).join("・")}</small>{w && <small className="late">保固{w === "soon" ? "到期" : "已過期"}：{r.warranty}</small>}</div>
								<div className="cu cat" title={r.category}>{r.category || "—"}</div>
								<div className={"cu" + (r.loan_who || r.custodian || r.location ? "" : " none") + (r.loan_who ? (r.loan_due && r.loan_due < new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10) ? " loaned late" : " loaned") : "")} title={r.loan_who ? `借給 ${r.loan_who}，預計 ${r.loan_due || "未定"} 歸還` : ""}>{r.loan_who ? `${r.loan_due && r.loan_due < new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10) ? "已逾期" : "借出中"}：${r.loan_who}` : r.custodian || r.location || "未填"}</div>
								<span className={"pill " + r.status}>{STATUS[r.status]}</span>
								{admin ? (
									<div className="more" onClick={(e) => e.stopPropagation()}>
										<button title="更多" onClick={() => setMenu(menu === r.id ? null : r.id)}>⋯</button>
										{menu === r.id && (<div className="menu">
											<a onClick={() => { setMenu(null); setSel(r.id); setEditNow((n) => n + 1); }}>編輯</a>
											<a className="danger-a" onClick={() => delAsset(r)}>刪除…</a>
											<div className="mlabel">變更狀態</div>
											{Object.entries(STATUS).filter(([k]) => k !== r.status).map(([k, v]) => <a key={k} onClick={() => setStatus(r.id, k)}>改為{v}</a>)}
										</div>)}
									</div>) : <span />}
							</div>))}
						{!ready && [0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="row skel"><i /><i /><i /></div>)}
						{ready && !data.rows.length && <div className="empty">{q || cat || st ? "查無符合的資產，請換個關鍵字或清除條件。" : "沒有資料。管理者可到「匯入清冊」上傳資產清冊。"}</div>}
					</div>
					</>
				) : (
					<div className="cards">
						{data.rows.map((r) => (
							<div key={r.id} className={"card" + (sel === r.id ? " on" : "")} onClick={() => setSel(r.id)}>
								<div className="cimg">{r.image_id ? <img loading="lazy" decoding="async" src={`/api/img/${r.image_id}?t=1`} alt="" /> : null}</div>
								<b>{r.name}</b><small>{[r.asset_no, r.brand].filter(Boolean).join("・") || "—"}</small>
								<span className={"pill " + r.status}>{STATUS[r.status]}</span>
							</div>))}
					</div>
				)}
				<div className="pager"><button className="btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>上一頁</button><span>{page} / {pages}</span><button className="btn" disabled={page >= pages} onClick={() => setPage(page + 1)}>下一頁</button></div>
			</section>
			{sel && <Detail id={sel} admin={admin} onClose={() => setSel(null)} onChanged={load} startEdit={editNow} key={sel + ":" + editNow} />}
		</div>
	);
}

function AssetFields({ f, setF, opt }) {
	const put = (k) => (v) => setF((o) => ({ ...o, [k]: v }));
	const inp = (k) => (e) => put(k)(e.target.value);
	const nextNo = opt.nextNo?.[f.category];
	const g = (k) => f[k] ?? "";
	return (
			<div className="grid2">
				<label className="full">資產名稱 *<input required autoFocus value={f.name || ""} onChange={inp("name")} placeholder="例如：MacBook Pro 14 吋" /></label>
				<Combo label="類別" value={f.category} set={put("category")} options={opt.category} hint="例：電腦設備" req />
				<label>資產編號<div className="comborow"><input value={f.asset_no || ""} onChange={inp("asset_no")} placeholder={nextNo ? "建議 " + nextNo : "選擇類別後可自動帶入"} />
					<button type="button" className="btn" disabled={!nextNo} onClick={() => put("asset_no")(nextNo)}>自動編號</button></div></label>
				<Combo label="品牌" value={f.brand} set={put("brand")} options={opt.brand} />
				<label>型號／序號<input value={f.model || ""} onChange={inp("model")} /></label>
				<label>數量{!isNum(f.qty) ? <input value={f.qty} onChange={inp("qty")} /> : <div className="stepper"><button type="button" onClick={() => put("qty")(String(Math.max(1, (+f.qty || 1) - 1)))}>−</button><input type="number" min="1" inputMode="numeric" value={f.qty || ""} onChange={inp("qty")} /><button type="button" onClick={() => put("qty")(String((+f.qty || 0) + 1))}>＋</button></div>}</label>
				<label>狀態<select value={f.status} onChange={inp("status")}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
				<Combo label="部門" value={f.department} set={put("department")} options={opt.department} hint="使用／歸屬部門" />
				<Combo label="保管人" value={f.custodian} set={put("custodian")} options={opt.custodian} />
				<Combo label="存放位置" value={f.location} set={put("location")} options={opt.location} hint="例：B5、倉庫" />
				<Combo label="採購單位" value={f.vendor} set={put("vendor")} options={opt.vendor} />
				<DateField label="採購日期" value={f.purchase_date} set={put("purchase_date")} />
				<DateField label="保固到期日" value={f.warranty} set={put("warranty")} extra={[1, 2, 3].map((n) => <button key={n} type="button" className="btn" disabled={!isDate(f.purchase_date) || !f.purchase_date} title="從採購日期起算" onClick={() => put("warranty")(addDays(f.purchase_date, n))}>{n} 年</button>)} />
				<label>採購金額{!isNum(f.price) ? <input value={f.price} onChange={inp("price")} /> : <div className="money"><span>NT$</span><input type="number" min="0" step="any" inputMode="decimal" value={f.price || ""} onChange={inp("price")} /></div>}</label>
			</div>
	);
}

function Intake({ done }) {
	const [f, setF] = useState({ status: "in_stock", qty: "1" }), [err, setErr] = useState(""), [busy, setBusy] = useState(false), [img, setImg] = useState(null), [spec, setSpec] = useState([]), [opt, setOpt] = useState({});
	useEffect(() => { api("/options").then(setOpt).catch(() => {}); }, []);
	const inp = (k) => (e) => setF((o) => ({ ...o, [k]: e.target.value }));
	async function save(e) {
		e.preventDefault(); setErr(""); setBusy(true);
		try { await api("/assets", { method: "POST", body: JSON.stringify({ ...f, image_id: img, spec: Object.fromEntries(spec.filter(([k]) => k.trim())) }) }); done(); } catch (x) { setErr(x.message); }
		setBusy(false);
	}
	return (
		<form className="page intake" onSubmit={save}>
			<h1>資產入庫</h1><p className="muted">單筆新增資產。大量資料請用「匯入清冊」。</p>
			<ImageField img={img} setImg={setImg} />
			<AssetFields f={f} setF={setF} opt={opt} />
			<label className="full">備註<textarea rows="3" value={f.note || ""} onChange={inp("note")} /></label>
			<SpecField rows={spec} setRows={setSpec} />
			{err && <div className="err">{err}</div>}
			<div className="dact"><button className="btn primary" disabled={busy || !f.name || !f.category}>{busy ? "儲存中…" : "完成入庫"}</button><button type="button" className="btn" onClick={done}>取消</button>{(!f.name || !f.category) && <small className="muted">請先填「名稱」和「類別」才能入庫</small>}</div>
		</form>
	);
}

function Custody() {
	const [opt, setOpt] = useState({});
	useEffect(() => { api("/options").then(setOpt).catch(() => {}); }, []);
	const [pick, setPick] = useState(null), [who, setWho] = useState(""), [dep, setDep] = useState(""), [msg, setMsg] = useState(""), [info, setInfo] = useState(null), [openH, setOpenH] = useState(null), [hAssets, setHAssets] = useState(null);
	const toggleH = (n) => { setHSel(new Set()); if (openH === n) { setOpenH(null); return; } setOpenH(n); setHAssets(null); api("/custody/assets?who=" + encodeURIComponent(n)).then((d) => setHAssets(d.rows)).catch(() => setHAssets([])); };
	const [view, setView] = useState(null), [hSel, setHSel] = useState(new Set());
	const reloadH = (n) => { loadInfo(); api("/custody/assets?who=" + encodeURIComponent(n)).then((d) => setHAssets(d.rows)).catch(() => {}); };
	const hStatus = async (n, ids, status) => {
		if (!status || !ids.length) return;
		if (!confirm(`將 ${ids.length} 筆資產改為「${STATUS[status]}」，確定嗎？`)) return;
		try { const r = await api("/assets/bulk", { method: "POST", body: JSON.stringify({ ids, status }) }); setHSel(new Set()); reloadH(n); const m = skippedMsg(r); if (m) alert(m); } catch (e) { setMsg(e.message); }
	};
	const hToggle = (id) => setHSel((s0) => { const x = new Set(s0); x.has(id) ? x.delete(id) : x.add(id); return x; });
	const goAsset = (id) => setView(id);
	const loadInfo = () => api("/custody").then(setInfo).catch(() => {});
	useEffect(() => { loadInfo(); }, []);
	async function act(kind) {
		setMsg("");
		let transfer = false;
		if (kind === "issue" && pick.custodian && pick.custodian !== who) { if (!confirm(`「${pick.name}」目前由 ${pick.custodian} 保管。\n要轉移給 ${who} 嗎？`)) return; transfer = true; }
		try { await api(`/assets/${pick.id}/${kind}`, { method: "POST", body: JSON.stringify({ custodian: who, department: dep, transfer }) }); setMsg(kind === "issue" ? "已登記領用" : "已登記歸還"); loadInfo(); setPick(null); setWho(""); setDep(""); }
		catch (e) { setMsg("！" + e.message); }
	}
	return (
		<div className="page wide2">
			<h1>領用與歸還</h1><p className="muted">資產「長期」交給某人保管時登記領用（保管人會更新）；人員離職或不用時登記歸還。只是暫時借出、要還的，請改用「借用管理」。</p>
			<Pick pick={pick} setPick={setPick} preview />
			{pick && (<div className="form" style={{ marginTop: 14 }}>
				<b>{pick.name}</b>
				<Combo strict label="領用人" value={who} set={(v) => { setWho(v); const f = (opt.staff || []).find((x) => x.name === v); if (f && f.dept !== "負責人") setDep(f.dept || ""); }} options={(opt.staff || []).map((x) => x.name)} hint="公司通訊錄" />
				<Combo label="部門" value={dep} set={setDep} options={opt.department} hint="使用部門" />
				<div><button className="btn primary" onClick={() => act("issue")}>登記領用</button> <button className="btn" onClick={() => act("return")}>登記歸還</button></div>
			</div>)}
			{msg && <p className={msg.startsWith("！") ? "err" : "ok"}>{msg.replace(/^！/, "")}</p>}
			{view && <div className="drawer"><div className="drawer-bg" onClick={() => setView(null)} /><div className="drawer-panel"><button className="btn drawer-back" onClick={() => setView(null)}>← 返回領用與歸還</button><Detail id={view} admin onClose={() => setView(null)} onChanged={loadInfo} key={view} /></div></div>}
			<h2 className="sec">目前各保管人持有的資產{info ? `（${info.holders.length} 人）` : ""}</h2>
			{!info ? <p className="muted">載入中…</p> : !info.holders.length ? <p className="empty2">目前沒有登記保管人的資產。</p> :
				<div className="rows tbl">{info.holders.map((h) => (
					<div key={h.custodian}>
					<div className="row clickable" style={{ gridTemplateColumns: "150px 60px minmax(0,1fr) 24px", cursor: "pointer" }} onClick={() => toggleH(h.custodian)}>
						<span className="nm"><b>{h.custodian}</b>{h.department && <small>{h.department}</small>}</span><span>{h.n} 件</span>
						<span className="muted">{h.names.join("、")}{h.n > h.names.length ? " …" : ""}</span><svg className={"hchev" + (openH === h.custodian ? " open" : "")} viewBox="0 0 10 10" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M2 3.5L5 6.8 8 3.5" /></svg></div>
					{openH === h.custodian && <div className="holderlist">{!hAssets ? <small className="muted">載入中…</small> : (<>
						<div className="hbar"><label className="ck"><input type="checkbox" checked={hAssets.length > 0 && hSel.size === hAssets.length} onChange={(e) => setHSel(e.target.checked ? new Set(hAssets.map((x) => x.id)) : new Set())} /></label>
							{hSel.size ? <><b>已選 {hSel.size} 筆</b><span>批次改為：</span>{Object.entries(STATUS).map(([k, v]) => <button key={k} className="btn" onClick={() => hStatus(h.custodian, [...hSel], k)}>{v}</button>)}</> : <span className="muted">全選／勾選後可批次改狀態</span>}</div>
						{hAssets.map((a) => (
						<div key={a.id} className="hitem"><label className="ck"><input type="checkbox" checked={hSel.has(a.id)} onChange={() => hToggle(a.id)} /></label>
							<div className="thumb" onClick={() => goAsset(a.id)}>{a.image_id ? <img loading="lazy" src={`/api/img/${a.image_id}?t=1`} alt="" /> : null}</div>
							<span className="nm" onClick={() => goAsset(a.id)} style={{ cursor: "pointer" }}><b>{a.name}</b><small>{[a.asset_no, a.category, a.location].filter(Boolean).join("・")}</small></span>
							<select className="hstatus" value={a.status} onChange={(e) => hStatus(h.custodian, [a.id], e.target.value)}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>))}</>)}</div>}
					</div>))}</div>}
			<h2 className="sec">最近領用／歸還紀錄</h2>
			{!info ? null : !info.recent.length ? <p className="empty2">還沒有領用或歸還紀錄。登記後會顯示在這裡。</p> :
				<div className="rows tbl">{info.recent.map((e, i) => (
					<div key={i} className="row" style={{ gridTemplateColumns: "60px minmax(0,1fr) 200px", cursor: "pointer" }} onClick={() => goAsset(e.id)} title="點選查看資產詳情">
						<span className={"pill " + (e.action === "issue" ? "in_use" : "")}>{e.action === "issue" ? "領用" : "歸還"}</span>
						<span className="nm"><b>{e.name}</b><small>{e.detail}</small></span><span className="muted">{tw(e.at)}・{e.actor}</span></div>))}</div>}
		</div>
	);
}

function Splash() {
	return <div className="splash"><img src="/favicon.svg" width="48" alt="" /><div className="spin" /><small>載入中…</small></div>;
}

function Soon({ name }) {
	return <div className="page"><h1>{name}</h1><p className="muted">尚未開放，規劃中。</p></div>;
}

export default function App() {
	const parse = () => { const [pathPart, qs = ""] = location.hash.replace(/^#\/?/, "").split("?"); const h = pathPart.split("/"), q = new URLSearchParams(qs); return (h[0] === "asset" || h[0] === "assets") && +h[1] ? { tab: "assets", asset: +h[1], q } : { tab: h[0] === "asset" ? "assets" : h[0] || "assets", asset: null, q }; };
	const [me, setMe] = useState(undefined), [route, setRoute] = useState(parse);
	const [menuOpen, setMenuOpen] = useState(false);
	useEffect(() => { setMenuOpen(false); window.scrollTo(0, 0); }, [route.tab, route.asset]);
	useEffect(() => { const f = () => setRoute(parse()); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
	const tab = route.tab, setTab = (t) => { location.hash = "/" + t; };
	const refresh = () => api("/me").then(setMe).catch(() => setMe(null));
	useEffect(() => { refresh(); }, []);
	useEffect(() => { if (me?.role === "admin") setTimeout(backfillThumbs, 3000); }, [me && me.role]);
	if (me === undefined) return <Splash />;
	if (!me) return <Login onOk={refresh} />;
	const admin = me.role === "admin";
	return (
		<div className="shell">
			<nav className={menuOpen ? "open" : ""}>
				<div className="brand"><img src="/favicon.svg" width="40" alt="" /><div><b>EMC Asset</b><small>凱曜網路</small></div>
					<button className="menubtn" aria-label="選單" onClick={() => setMenuOpen(!menuOpen)}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>{menuOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}</svg></button></div>
				<div className="navbody">
				<div className="navlabel">工作區</div>
				{NAV.map(([k, l, ok]) => { const Ic = ICON[k]; return (
					<a key={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}><Ic /><span>{l}</span>{!ok && <em>尚未開放</em>}</a>); })}
				{admin && <a className={tab === "import" ? "on" : ""} onClick={() => setTab("import")}><ICON.intake /><span>匯入／匯出清冊</span></a>}
				<div className="grow" />
				<div className="me">{me.name}<small>{admin ? "管理" : "檢視"}</small><a onClick={async () => { await api("/logout"); setMe(null); }}>登出</a></div>
				</div>
			</nav>
			<main><Suspense fallback={<div className="page"><div className="spin" style={{ margin: "40px auto" }} /></div>}>
				{tab === "assets" && <Assets admin={admin} goIntake={() => setTab("intake")} goImport={() => setTab("import")} initialSel={route.asset} initW={route.q.get("w")} initS={route.q.get("s")} key={"a" + (route.q.get("s") || "") + (route.q.get("w") || "")} />}
				{tab === "import" && admin && <Import />}
				{tab === "intake" && (admin ? <Intake done={() => setTab("assets")} /> : <Soon name="資產入庫（僅管理部）" />)}
				{tab === "custody" && (admin ? <Custody /> : <Soon name="領用與歸還（僅管理部）" />)}
				{tab === "overview" && <Overview go={setTab} />}
				{tab === "loans" && <Loans admin={admin} filter={route.q.get("f")} key={"l" + (route.q.get("f") || "")} />}
				{tab === "audits" && <Audits admin={admin} />}
				{tab === "handover" && <Handover admin={admin} />}
				{tab === "gaps" && <Gaps admin={admin} kind0={route.q.get("k")} dept0={route.q.get("d")} key={"g" + (route.q.get("k") || "") + (route.q.get("d") || "")} />}
				{tab === "repairs" && <Repairs admin={admin} />}
				{tab === "disposals" && <Disposals admin={admin} />}
				{tab === "reports" && <Reports />}
				{tab === "settings" && <Settings admin={admin} me={me} />}
				{!["assets","import","intake","custody","overview","loans","audits","handover","gaps","repairs","disposals","reports","settings"].includes(tab) && <div className="page"><h1>找不到這個頁面</h1><p className="muted">網址可能打錯了。<a className="lnk" onClick={() => setTab("overview")}>回到總覽</a></p></div>}
			</Suspense></main>
		</div>
	);
}
