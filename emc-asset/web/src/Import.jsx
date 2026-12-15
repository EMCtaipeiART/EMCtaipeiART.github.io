import { useRef, useState } from "react";
import { openWorkbook, listSheets, extractSheet, readMedia } from "./xlsx.js";

import { shrink } from "./img.js";
import { readSystemSheet, downloadXlsx } from "./sheetio.js";

function Legacy() {
	const [wb, setWb] = useState(null), [fname, setFname] = useState(""), [sel, setSel] = useState({});
	const [log, setLog] = useState([]), [busy, setBusy] = useState(false);
	const add = (t) => setLog((l) => [...l.slice(-200), t]);
	const inp = useRef();

	async function pick(f) {
		if (!f) return;
		setFname(f.name); setLog([]);
		try {
			const w = openWorkbook(new Uint8Array(await f.arrayBuffer()));
			setWb(w); setSel(Object.fromEntries(listSheets(w).map((s) => [s.name, !s.skip])));
		} catch (e) { add("無法讀取檔案：" + e.message); }
	}
	async function run() {
		setBusy(true); setLog([]);
		let A = 0, U = 0;
		try {
			for (const s of listSheets(wb).filter((s) => sel[s.name])) {
				const r = extractSheet(wb, s.name);
				if (r.skipped) { add(`${s.name}：${r.skipped}，略過`); continue; }
				add(`${s.name}：${r.rows.length} 筆，上傳中…`);
				const cache = new Map();
				for (const row of r.rows) {
					if (!row.imagePath) continue;
					if (!cache.has(row.imagePath)) {
						try {
							const blob = await shrink(readMedia(wb, row.imagePath));
							const res = await fetch("/api/import/image", { method: "POST", credentials: "same-origin", headers: { "content-type": "image/jpeg" }, body: blob });
							cache.set(row.imagePath, res.ok ? (await res.json()).id : null);
						} catch { cache.set(row.imagePath, null); }
					}
					row.image_id = cache.get(row.imagePath);
				}
				for (let i = 0; i < r.rows.length; i += 50) {
					const body = JSON.stringify({ source: s.name, rows: r.rows.slice(i, i + 50).map(({ imagePath, row, ...x }) => x) });
					const res = await fetch("/api/import/rows", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body });
					if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "上傳失敗");
					const j = await res.json(); A += j.added; U += j.updated;
				}
				add(`${s.name}：完成（圖片 ${cache.size} 張）`);
			}
			add(`全部完成：新增 ${A} 筆、更新 ${U} 筆`);
		} catch (e) { add("中斷：" + e.message); }
		setBusy(false);
	}
	return (
		<div>
			<h2 style={{ margin: "10px 0" }}>匯入管理部原始格式清冊</h2>
			<p className="muted">選擇管理部提供的 .xlsx（可重複上傳同格式檔案：已存在的資產只更新資料，不會覆蓋人工改過的狀態／保管人／位置）。圖片會縮小後存進資料庫。檔案只在你的瀏覽器解析，不經過第三方。</p>
			<input ref={inp} type="file" accept=".xlsx" hidden onChange={(e) => pick(e.target.files[0])} />
			<button className="btn" onClick={() => inp.current.click()} disabled={busy}>選擇 Excel 檔</button> <span className="muted">{fname}</span>
			{wb && (<>
				<h3>要匯入的分頁</h3>
				<div className="sheets">{listSheets(wb).map((s) => (
					<label key={s.name}><input type="checkbox" checked={!!sel[s.name]} disabled={busy} onChange={(e) => setSel({ ...sel, [s.name]: e.target.checked })} /> {s.name}{s.skip ? "（預設略過）" : ""}</label>
				))}</div>
				<button className="btn primary" onClick={run} disabled={busy}>{busy ? "匯入中…請勿關閉頁面" : "開始匯入"}</button>
			</>)}
			<pre className="log">{log.join("\n")}</pre>
		</div>
	);
}

function SystemUpload() {
	const [rows, setRows] = useState(null), [fname, setFname] = useState(""), [prev, setPrev] = useState(null), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [done, setDone] = useState("");
	const inp = useRef();
	async function post(list, dry) {
		const tot = { added: 0, updated: 0, same: 0, errors: [], samples: [] };
		for (let i = 0; i < list.length; i += 100) {
			const res = await fetch("/api/assets/sync", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ rows: list.slice(i, i + 100), dry }) });
			const j = await res.json().catch(() => ({}));
			if (!res.ok) throw new Error(j.error || "上傳失敗");
			tot.added += j.added; tot.updated += j.updated; tot.same += j.same; tot.errors.push(...j.errors); if (tot.samples.length < 15) tot.samples.push(...j.samples.slice(0, 15 - tot.samples.length));
		}
		return tot;
	}
	async function pick(f) {
		if (!f) return;
		setFname(f.name); setPrev(null); setMsg(""); setDone(""); setBusy(true);
		try { const r = await readSystemSheet(f); setRows(r); setPrev(await post(r, true)); } catch (e) { setMsg(e.message); setRows(null); }
		setBusy(false);
	}
	async function apply() {
		if (!confirm(`將新增 ${prev.added} 筆、更新 ${prev.updated} 筆資產，確定套用嗎？`)) return;
		setBusy(true);
		try { const r = await post(rows, false); setDone(`已套用：新增 ${r.added} 筆、更新 ${r.updated} 筆、無變動 ${r.same} 筆${r.errors.length ? "、略過 " + r.errors.length + " 筆" : ""}`); setPrev(null); setRows(null); }
		catch (e) { setMsg(e.message); }
		setBusy(false);
	}
	return (
		<div>
			<div className="card"><b>① 下載目前清冊</b><p className="muted">匯出全部資產為 Excel，直接在裡面修改資料或新增列。「ID」欄請勿修改——有 ID 的列會更新該筆資產，沒有 ID 的列會新增資產。</p>
				<button className="btn primary" onClick={() => downloadXlsx().catch((e) => setMsg(e.message))}>下載資產清冊 (.xlsx)</button></div>
			<div className="card"><b>② 上傳修改後的清冊</b><p className="muted">先預覽變更，確認無誤再套用。欄位留空＝清空該欄；狀態填「使用中／在庫／維修中／已報廢」；「其他欄位」每行一組「名稱：內容」。想保留不變的欄位請維持原樣。</p>
				<input ref={inp} type="file" accept=".xlsx" hidden onChange={(e) => { pick(e.target.files[0]); e.target.value = ""; }} />
				<button className="btn" disabled={busy} onClick={() => inp.current.click()}>{busy ? "處理中…" : "選擇清冊檔 (.xlsx)"}</button> <span className="muted">{fname}</span>
				{msg && <p className="err">{msg}</p>}{done && <p className="ok">{done}</p>}
				{prev && (<div className="prev">
					<div className="stats"><span className="g">將新增 {prev.added} 筆</span><span>將更新 {prev.updated} 筆</span><span className="muted">無變動 {prev.same} 筆</span>{prev.errors.length > 0 && <span className="late">有問題 {prev.errors.length} 筆</span>}</div>
					{prev.samples.length > 0 && <pre className="log">{prev.samples.join("\n")}{prev.added + prev.updated > prev.samples.length ? "\n…" : ""}</pre>}
					{prev.errors.length > 0 && <pre className="log err">{prev.errors.slice(0, 20).join("\n")}{prev.errors.length > 20 ? "\n…" : ""}</pre>}
					<button className="btn primary" disabled={busy || (!prev.added && !prev.updated)} onClick={apply}>確認套用</button>
					{prev.errors.length > 0 && <small className="muted"> 有問題的列會被略過，其餘照常套用。</small>}
				</div>)}
			</div>
		</div>
	);
}

export default function Import() {
	const [mode, setMode] = useState("sys");
	return (
		<div className="page wide2">
			<h1>資產清冊 匯出／匯入</h1>
			<div className="tabs2"><a className={mode === "sys" ? "on" : ""} onClick={() => setMode("sys")}>系統清冊（下載 / 修改後上傳）</a><a className={mode === "legacy" ? "on" : ""} onClick={() => setMode("legacy")}>管理部原始格式（含圖片）</a></div>
			{mode === "sys" ? <SystemUpload /> : <Legacy />}
		</div>
	);
}
