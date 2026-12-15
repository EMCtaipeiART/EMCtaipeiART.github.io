import { useRef, useState } from "react";
import { openWorkbook, listSheets, extractSheet, readMedia } from "./xlsx.js";

async function shrink(u8) {
	const bmp = await createImageBitmap(new Blob([u8]));
	const s = Math.min(1, 900 / Math.max(bmp.width, bmp.height));
	const c = document.createElement("canvas");
	c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
	c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
	return new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.8));
}

export default function Import() {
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
		<div className="page">
			<h1>匯入資產清冊</h1>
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
