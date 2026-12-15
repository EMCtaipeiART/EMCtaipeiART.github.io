import { useEffect, useState, useCallback } from "react";
import { api, STATUS } from "./api.js";
import Import from "./Import.jsx";

function Login({ onOk }) {
	const [pw, setPw] = useState(""), [name, setName] = useState(""), [err, setErr] = useState("");
	async function go(e) {
		e.preventDefault(); setErr("");
		try { await api("/login", { method: "POST", body: JSON.stringify({ password: pw, name }) }); onOk(); } catch (x) { setErr(x.message); }
	}
	return (
		<form className="login" onSubmit={go}>
			<img src="/favicon.svg" width="56" alt="" />
			<h1>EMC Asset</h1><p className="muted">凱曜網路資產管理</p>
			<input placeholder="姓名（記錄操作者用）" value={name} onChange={(e) => setName(e.target.value)} />
			<input type="password" placeholder="密碼" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus />
			{err && <div className="err">{err}</div>}
			<button className="btn primary" type="submit">登入</button>
		</form>
	);
}

function Detail({ id, admin, onClose, onChanged }) {
	const [d, setD] = useState(null), [edit, setEdit] = useState(null);
	const load = useCallback(() => api("/assets/" + id).then(setD), [id]);
	useEffect(() => { setEdit(null); load(); }, [load]);
	if (!d) return <aside className="detail" />;
	const a = d.asset, spec = a.spec ? JSON.parse(a.spec) : {};
	const rows = [["類別", a.category], ["資產編號", a.asset_no], ["品牌", a.brand], ["型號／序號", a.model], ["數量", a.qty], ["位置", a.location], ["保管人", a.custodian], ["部門", a.department], ["採購單位", a.vendor], ["採購日期", a.purchase_date], ["採購金額", a.price], ["保固", a.warranty], ["備註", a.note], ...Object.entries(spec)].filter(([, v]) => v);
	async function save() {
		await api("/assets/" + id, { method: "PATCH", body: JSON.stringify(edit) });
		setEdit(null); load(); onChanged();
	}
	return (
		<aside className="detail">
			<div className="dhead"><b>資產詳情</b><button className="x" onClick={onClose}>✕</button></div>
			{a.image_id && <img className="photo" src={`/api/img/${a.image_id}`} alt="" />}
			<div className="dtitle"><h2>{a.name}</h2><span className={"pill " + a.status}>{STATUS[a.status]}</span></div>
			{edit ? (
				<div className="form">
					{[["name", "名稱"], ["brand", "品牌"], ["location", "位置"], ["custodian", "保管人"], ["note", "備註"]].map(([k, l]) => (
						<label key={k}>{l}<input value={edit[k] ?? ""} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} /></label>))}
					<label>狀態<select value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value })}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
					<div><button className="btn primary" onClick={save}>儲存</button> <button className="btn" onClick={() => setEdit(null)}>取消</button></div>
				</div>
			) : (<>
				<dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{String(v)}</dd></div>)}</dl>
				{admin && <button className="btn" onClick={() => setEdit({ name: a.name, brand: a.brand, location: a.location, custodian: a.custodian, note: a.note, status: a.status })}>編輯</button>}
				{d.events.length > 0 && <details><summary>異動紀錄（{d.events.length}）</summary>{d.events.map((e, i) => <div className="ev" key={i}>{e.at.slice(0, 16)}　{e.actor}　{e.action === "import" ? "匯入 " + (e.detail || "") : e.detail}</div>)}</details>}
			</>)}
		</aside>
	);
}

function Assets({ admin }) {
	const [q, setQ] = useState(""), [cat, setCat] = useState(""), [st, setSt] = useState(""), [page, setPage] = useState(1);
	const [data, setData] = useState({ rows: [], total: 0, categories: [], statuses: [] }), [sel, setSel] = useState(null);
	const load = useCallback(() => {
		const p = new URLSearchParams({ page, size: 50 }); if (q) p.set("q", q); if (cat) p.set("category", cat); if (st) p.set("status", st);
		api("/assets?" + p).then(setData);
	}, [q, cat, st, page]);
	useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t); }, [load]);
	const pages = Math.max(1, Math.ceil(data.total / 50));
	return (
		<div className={"split" + (sel ? " open" : "")}>
			<section className="list">
				<div className="bar"><h1>資產管理 <span className="count">{data.total}</span></h1></div>
				<div className="filters">
					<input placeholder="搜尋名稱、編號、品牌、保管人、位置" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
					<select value={cat} onChange={(e) => { setCat(e.target.value); setPage(1); }}><option value="">全部類別</option>{data.categories.map((c) => <option key={c.category} value={c.category}>{c.category}（{c.n}）</option>)}</select>
					<select value={st} onChange={(e) => { setSt(e.target.value); setPage(1); }}><option value="">全部狀態</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
				</div>
				<div className="rows">
					{data.rows.map((r) => (
						<div key={r.id} className={"row" + (sel === r.id ? " on" : "")} onClick={() => setSel(r.id)}>
							<div className="thumb">{r.image_id ? <img loading="lazy" src={`/api/img/${r.image_id}`} alt="" /> : null}</div>
							<div className="nm"><b>{r.name}</b><small>{[r.asset_no, r.brand, r.model].filter(Boolean).join("・")}</small></div>
							<div className="cu">{r.custodian || r.location || "—"}</div>
							<span className={"pill " + r.status}>{STATUS[r.status]}</span>
						</div>))}
					{!data.rows.length && <div className="empty">沒有資料。管理者可到「匯入」上傳資產清冊。</div>}
				</div>
				<div className="pager"><button className="btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>上一頁</button><span>{page} / {pages}</span><button className="btn" disabled={page >= pages} onClick={() => setPage(page + 1)}>下一頁</button></div>
			</section>
			{sel && <Detail id={sel} admin={admin} onClose={() => setSel(null)} onChanged={load} />}
		</div>
	);
}

export default function App() {
	const [me, setMe] = useState(undefined), [tab, setTab] = useState("assets");
	const refresh = () => api("/me").then(setMe).catch(() => setMe(null));
	useEffect(() => { refresh(); }, []);
	if (me === undefined) return <div className="login muted">載入中…</div>;
	if (!me) return <Login onOk={refresh} />;
	const admin = me.role === "admin";
	return (
		<div className="shell">
			<nav>
				<div className="brand"><img src="/favicon.svg" width="40" alt="" /><div><b>EMC Asset</b><small>凱曜網路</small></div></div>
				<a className={tab === "assets" ? "on" : ""} onClick={() => setTab("assets")}>資產管理</a>
				{admin && <a className={tab === "import" ? "on" : ""} onClick={() => setTab("import")}>匯入清冊</a>}
				<div className="grow" />
				<div className="me">{me.name}<small>{admin ? "管理" : "檢視"}</small><a onClick={async () => { await api("/logout"); setMe(null); }}>登出</a></div>
			</nav>
			<main>{tab === "import" && admin ? <Import /> : <Assets admin={admin} />}</main>
		</div>
	);
}
