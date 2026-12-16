import { useState, useEffect, useMemo } from "react";
import { api, STATUS } from "./api.js";

export const addDays = (d, n) => { const t = new Date(d + "T00:00:00"); t.setFullYear(t.getFullYear() + n); return t.toISOString().slice(0, 10); };
const NEW = "__new__";
export const isDate = (v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v);
export const isNum = (v) => !v || /^\d+(\.\d+)?$/.test(String(v));

// 日期：標準格式用日曆；舊資料（例如「110.06購入」）先原樣顯示，可一鍵改用日曆
export function DateField({ label, value, set, extra }) {
	const [legacy, setLegacy] = useState(!isDate(value));
	return (
		<label>{label}
			{legacy ? <div className="comborow"><input value={value || ""} onChange={(e) => set(e.target.value)} /><button type="button" className="btn" onClick={() => { setLegacy(false); set(""); }}>改用日曆</button></div>
				: <div className="comborow"><input type="date" value={value || ""} onChange={(e) => set(e.target.value)} />{extra}</div>}
		</label>
	);
}


// 下拉選單：從現有資料挑選，也可以選「＋ 新增」自行輸入
// 下拉選單排序：英文（A–Z，不分大小寫）在前，中文（注音）在後，數字／符號最前
const COL = new Intl.Collator(["en", "zh-Hant-u-co-zhuyin"], { sensitivity: "base", numeric: true });
const rank = (t) => (/^[A-Za-z]/.test(t) ? 1 : /^[\u3400-\u9fff]/.test(t) ? 2 : 0);
export const sortOptions = (list) => [...list].sort((a, b) => rank(a) - rank(b) || COL.compare(a, b));
export function Combo({ label, value, set, options: opts0 = [], hint, req, strict }) {
	const options = useMemo(() => sortOptions(opts0), [opts0]);
	const [typing, setTyping] = useState(false);
	const isNew = !strict && (typing || (value && !options.includes(value)));
	return (
		<label>{label}{req && " *"}
			{isNew ? (
				<div className="comborow"><input autoFocus={typing} value={value || ""} placeholder={hint} onChange={(e) => set(e.target.value)} />
					{options.length > 0 && <button type="button" className="btn" onClick={() => { setTyping(false); set(""); }}>改選清單</button>}</div>
			) : (
				<select value={value || ""} onChange={(e) => { if (e.target.value === NEW) { setTyping(true); set(""); } else set(e.target.value); }}>
					<option value="">請選擇{hint ? "（" + hint + "）" : ""}</option>
					{options.map((o) => <option key={o} value={o}>{o}</option>)}
					{!strict && <option value={NEW}>＋ 新增…</option>}
				</select>)}
		</label>
	);
}


export const plusDays = (n) => new Date(Date.now() + 8 * 3600e3 + n * 864e5).toISOString().slice(0, 10);

// 常用選項快捷鈕：點一下填入
export function Chips({ items, set }) {
	return <div className="chips">{items.map((t) => <button type="button" key={t} className="chip" onClick={() => set(t)}>{t}</button>)}</div>;
}

export function Pick({ pick, setPick }) {
	const [q, setQ] = useState(""), [rows, setRows] = useState(null), [busy, setBusy] = useState(false), [tot, setTot] = useState(0);
	useEffect(() => {
		if (!q.trim()) { setRows(null); setBusy(false); return; }
		setBusy(true);
		const t = setTimeout(() => api("/assets?size=8&q=" + encodeURIComponent(q)).then((d) => { setRows(d.rows); setTot(d.total); }).finally(() => setBusy(false)), 250);
		return () => clearTimeout(t);
	}, [q]);
	if (pick) return <div className="pickd"><b>{pick.name}</b><small>{[pick.asset_no, pick.brand].filter(Boolean).join("・")}</small><a onClick={() => setPick(null)}>更換</a></div>;
	return (<div>
		<input className="wide" placeholder="輸入資產名稱、編號或品牌搜尋" value={q} onChange={(e) => setQ(e.target.value)} />
		{q.trim() && busy && <div className="empty2">搜尋中…</div>}
		{q.trim() && !busy && rows && !rows.length && <div className="empty2">查無「{q.trim()}」相關資產，請換個關鍵字（可輸入名稱、編號、品牌、保管人）。</div>}
		{rows && tot > rows.length && <div className="empty2">找到 {tot} 筆，只顯示前 {rows.length} 筆，請輸入更多關鍵字縮小範圍（可用空白分隔多個關鍵字）。</div>}
		{rows && rows.length > 0 && <div className="rows pick">{rows.map((r) => (
			<div key={r.id} className="row" onClick={() => { setPick(r); setQ(""); }} style={{ gridTemplateColumns: "1fr 120px 70px" }}>
				<div className="nm"><b>{r.name}</b><small>{[r.asset_no, r.brand, r.category].filter(Boolean).join("・")}</small></div><div className="cu">{r.custodian || r.location || "—"}</div><span className={"pill " + r.status}>{STATUS[r.status]}</span></div>))}</div>}
	</div>);
}

