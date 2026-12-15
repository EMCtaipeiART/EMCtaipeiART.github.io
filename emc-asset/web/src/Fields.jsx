import { useState } from "react";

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
export function Combo({ label, value, set, options = [], hint, req }) {
	const [typing, setTyping] = useState(false);
	const isNew = typing || (value && !options.includes(value));
	return (
		<label>{label}{req && " *"}
			{isNew ? (
				<div className="comborow"><input autoFocus={typing} value={value || ""} placeholder={hint} onChange={(e) => set(e.target.value)} />
					{options.length > 0 && <button type="button" className="btn" onClick={() => { setTyping(false); set(""); }}>改選清單</button>}</div>
			) : (
				<select value={value || ""} onChange={(e) => { if (e.target.value === NEW) { setTyping(true); set(""); } else set(e.target.value); }}>
					<option value="">請選擇{hint ? "（" + hint + "）" : ""}</option>
					{options.map((o) => <option key={o} value={o}>{o}</option>)}
					<option value={NEW}>＋ 新增…</option>
				</select>)}
		</label>
	);
}


export const plusDays = (n) => new Date(Date.now() + 8 * 3600e3 + n * 864e5).toISOString().slice(0, 10);

// 常用選項快捷鈕：點一下填入
export function Chips({ items, set }) {
	return <div className="chips">{items.map((t) => <button type="button" key={t} className="chip" onClick={() => set(t)}>{t}</button>)}</div>;
}
