import { useEffect, useState, useCallback } from "react";
import { api, STATUS } from "./api.js";
import { Combo, DateField, Pick, plusDays } from "./Fields.jsx";

const todayStr = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);

function useOpt() {
	const [o, setO] = useState({});
	useEffect(() => { api("/options").then(setO).catch(() => {}); }, []);
	return o;
}

const KINDS = { location: "缺存放位置", custodian: "缺保管人", warranty: "保固資料不足" };

// ───────── 資料待補 ─────────
export function Gaps({ admin, kind0, dept0 }) {
	const [kind, setKind] = useState(KINDS[kind0] ? kind0 : "location"), [dept, setDept] = useState(dept0 || "");
	const [d, setD] = useState(null), [msg, setMsg] = useState(""), [vals, setVals] = useState({}), [rules, setRules] = useState(null);
	const opt = useOpt();
	const load = useCallback(() => { setD(null); api(`/gaps?kind=${kind}${dept ? "&dept=" + encodeURIComponent(dept) : ""}`).then(setD).catch((e) => setMsg(e.message)); }, [kind, dept]);
	useEffect(() => { load(); }, [load]);
	const field = kind === "warranty" ? "warranty" : kind;
	async function save(r) {
		const v = (vals[r.id] || "").trim(); if (!v) return;
		try {
			await api("/assets/" + r.id, { method: "PATCH", body: JSON.stringify({ [field]: v }) });
			setD((x) => ({ ...x, rows: x.rows.filter((y) => y.id !== r.id), summary: { ...x.summary, [kind]: Math.max(0, (x.summary[kind] || 0) - 1) } }));
		} catch (e) { setMsg(e.message); }
	}
	function exportCsv() {
		if (!d) return;
		const esc = (t) => `"${String(t ?? "").replace(/"/g, '""')}"`;
		const head = ["資產編號", "名稱", "類別", "部門", "狀態", "位置", "保管人", "保固", "待補：" + KINDS[kind]];
		const lines = [head, ...d.rows.map((r) => [r.asset_no, r.name, r.category, r.department, STATUS[r.status], r.location, r.custodian, r.warranty, ""])].map((l) => l.map(esc).join(","));
		const a = document.createElement("a");
		a.href = URL.createObjectURL(new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv" }));
		a.download = `資料待補_${KINDS[kind]}_${dept || "全部"}_${todayStr()}.csv`; a.click();
	}
	async function openRules() { setRules(await api("/rules").then((r) => r.rows)); }
	async function setRule(r, k, v) {
		const n = { ...r, [k]: v ? 1 : 0 };
		setRules((l) => l.map((x) => x.category === r.category ? n : x));
		try { await api("/rules", { method: "PUT", body: JSON.stringify(n) }); load(); } catch (e) { setMsg(e.message); }
	}
	const sm = d?.summary;
	return (<div className="page wide2">
		<h1>資料待補</h1><p className="muted">依類別規則判斷哪些資料真的缺：共用器材必填存放位置，個人配發的電腦必填保管人（在庫的電腦改要求位置）；規則可在最下方調整，不需要的欄位不會算缺。</p>
		<div className="tabs2">{Object.entries(KINDS).map(([k, l]) => <a key={k} className={kind === k ? "on" : ""} onClick={() => { setKind(k); setDept(""); }}>{l}{sm ? `（${sm[k] || 0}）` : ""}</a>)}</div>
		{kind === "warranty" && sm && <p className="note">需要追蹤保固的類別中：<b>確定未到期（超過 60 天）{sm.warrantyOk || 0} 筆</b>；<b>資料不足、無法判定 {sm.warranty || 0} 筆</b>（未填，或不是日期格式）。到期或快到期的請看首頁「保固」卡片。</p>}
		{d && d.byDept.length > 0 && <div className="chips" style={{ margin: "10px 0" }}><button className={"chip" + (!dept ? " on" : "")} onClick={() => setDept("")}>全部部門</button>{d.byDept.map((x) => <button key={x.d} className={"chip" + (dept === x.d ? " on" : "")} onClick={() => setDept(x.d)}>{x.d}・{x.n}</button>)}</div>}
		<div className="barbtns" style={{ margin: "6px 0" }}><button className="btn" onClick={exportCsv} disabled={!d || !d.rows.length}>匯出這份清單（給部門補登）</button></div>
		{msg && <p className="err">{msg}</p>}
		{!d ? <p className="muted">載入中…</p> : !d.rows.length ? <p className="empty2">這個條件下沒有待補的資料。</p> :
			<div className="rows tbl">
				<div className="row head" style={{ gridTemplateColumns: "minmax(0,1fr) 120px 110px minmax(180px,260px) 70px" }}><span>資產</span><span>類別</span><span>部門</span><span>{admin ? "直接補登" : "目前"}</span><span /></div>
				{d.rows.map((r) => (<div key={r.id} className="row" style={{ gridTemplateColumns: "minmax(0,1fr) 120px 110px minmax(180px,260px) 70px" }}>
					<span className="nm"><b>{r.name}</b><small>{[r.asset_no, STATUS[r.status], r.warranty && kind === "warranty" ? "目前寫：" + r.warranty : ""].filter(Boolean).join("・")}</small></span>
					<span className="cu">{r.category}</span><span className="cu">{r.department || "—"}</span>
					{admin ? (kind === "warranty" ? <input type="date" value={vals[r.id] || ""} onChange={(e) => setVals({ ...vals, [r.id]: e.target.value })} />
						: <select value={vals[r.id] || ""} onChange={(e) => setVals({ ...vals, [r.id]: e.target.value })}><option value="">選擇{kind === "location" ? "位置" : "保管人"}</option>{(kind === "location" ? opt.location || [] : (opt.staff || []).map((x) => x.name)).map((o) => <option key={o} value={o}>{o}</option>)}</select>) : <span className="muted">—</span>}
					{admin ? <button className="btn primary" disabled={!vals[r.id]} onClick={() => save(r)}>儲存</button> : <span />}
				</div>))}
			</div>}
		{admin && <details className="evlog" style={{ marginTop: 18 }} onToggle={(e) => e.target.open && !rules && openRules()}><summary>類別規則設定（哪些類別需要位置／保管人／保固）</summary>
			{!rules ? <p className="muted">載入中…</p> : <div className="rows tbl" style={{ marginTop: 8 }}>
				<div className="row head" style={{ gridTemplateColumns: "minmax(0,1fr) 60px 90px 90px 90px" }}><span>類別</span><span>筆數</span><span>必填位置</span><span>必填保管人</span><span>追蹤保固</span></div>
				{rules.map((r) => (<div key={r.category} className="row" style={{ gridTemplateColumns: "minmax(0,1fr) 60px 90px 90px 90px" }}><span>{r.category}</span><span>{r.n}</span>
					{["need_location", "need_custodian", "need_warranty"].map((k) => <span key={k}><input type="checkbox" checked={!!r[k]} onChange={(e) => setRule(r, k, e.target.checked)} /></span>)}</div>))}
			</div>}</details>}
	</div>);
}

// ───────── 人員交接 ─────────
const ACT = { transfer: "轉交", return: "收回", pending: "待補件" };
export function Handover({ admin }) {
	const opt = useOpt(), [who, setWho] = useState(""), [to, setTo] = useState(""), [date, setDate] = useState(todayStr()), [d, setD] = useState(null), [acts, setActs] = useState({}), [notes, setNotes] = useState({}), [msg, setMsg] = useState(""), [hist, setHist] = useState(null);
	const names = [...new Set([...(opt.staff || []).map((x) => x.name), ...(opt.custodian || [])])];
	const loadHist = useCallback(() => api("/records?kind=handover").then((r) => setHist(r.rows)).catch(() => {}), []);
	useEffect(() => { loadHist(); }, [loadHist]);
	const load = useCallback(() => { if (!who) { setD(null); return; } setD(null); setActs({}); api("/handover?who=" + encodeURIComponent(who)).then(setD).catch((e) => setMsg(e.message)); }, [who]);
	useEffect(() => { load(); }, [load]);
	const key = (t, id) => t + ":" + id;
	const items = d ? [...d.assets.map((a) => ({ t: "asset", id: a.id, name: a.name, sub: [a.asset_no, a.category, a.location].filter(Boolean).join("・"), tag: "長期保管" })), ...d.loans.map((l) => ({ t: "loan", id: l.id, name: l.name, sub: [l.asset_no, "預計 " + (l.due || "未定") + " 歸還"].join("・"), tag: "臨時借用" + (l.due && l.due < todayStr() ? "（逾期）" : "") }))] : [];
	const setAll = (act) => setActs(Object.fromEntries(items.map((i) => [key(i.t, i.id), act])));
	const chosen = items.filter((i) => acts[key(i.t, i.id)]);
	async function submit() {
		setMsg("");
		if (!chosen.length) return setMsg("請先替要處理的項目選擇「轉交／收回／待補件」");
		if (chosen.some((i) => acts[key(i.t, i.id)] === "transfer") && !to) return setMsg("有項目選了「轉交」，請先選接手人");
		const nt = chosen.filter((i) => acts[key(i.t, i.id)] === "transfer").length, nr = chosen.filter((i) => acts[key(i.t, i.id)] === "return").length, np = chosen.length - nt - nr;
		if (!confirm(`${who} 的交接：轉交 ${nt} 項${to ? `給 ${to}` : ""}、收回 ${nr} 項、待補件 ${np} 項。\n確定送出嗎？`)) return;
		try {
			const r = await api("/handover", { method: "POST", body: JSON.stringify({ who, to, date, items: chosen.map((i) => ({ t: i.t, id: i.id, name: i.name, act: acts[key(i.t, i.id)], note: notes[key(i.t, i.id)] })) }) });
			setMsg(`已完成交接${r.pending ? `，${r.pending} 項待補件會留在下方紀錄` : ""}`); load(); loadHist();
		} catch (e) { setMsg(e.message); }
	}
	async function closeH(id) { try { await api("/records/" + id, { method: "PATCH", body: "{}" }); loadHist(); } catch (e) { setMsg(e.message); } }
	const parse = (n) => { try { return JSON.parse(n || "[]"); } catch { return []; } };
	return (<div className="page wide2">
		<h1>人員交接</h1><p className="muted">離職或換部門時，選一位同仁，一次看到他長期保管的資產和還沒歸還的臨時借用，逐項選「轉交／收回／待補件」，並留下接手人與日期。</p>
		{admin && <div className="form card"><div className="two"><Combo label="交接人（離職／換部門）" value={who} set={setWho} options={names} hint="選一位同仁" />
			<Combo strict label="接手人（轉交時必填）" value={to} set={setTo} options={(opt.staff || []).map((x) => x.name)} hint="公司通訊錄" /></div>
			<DateField label="交接日期" value={date} set={setDate} extra={<button type="button" className="btn" onClick={() => setDate(todayStr())}>今天</button>} /></div>}
		{msg && <p className={/^已完成/.test(msg) ? "ok" : "err"}>{msg}</p>}
		{who && !d && <p className="muted">載入中…</p>}
		{d && (!items.length ? <p className="empty2">{who} 目前沒有長期保管的資產，也沒有未歸還的借用。</p> : <>
			<h2 className="sec">{who} 名下共 {items.length} 項（長期保管 {d.assets.length}、臨時借用 {d.loans.length}）</h2>
			{admin && <div className="barbtns" style={{ margin: "4px 0 8px" }}><span className="muted">全部設為：</span>{Object.entries(ACT).map(([k, v]) => <button key={k} className="btn" onClick={() => setAll(k)}>{v}</button>)}<button className="btn" onClick={() => setActs({})}>清除選擇</button></div>}
			<div className="rows tbl">{items.map((i) => { const k = key(i.t, i.id); return (<div key={k} className="row" style={{ gridTemplateColumns: "minmax(0,1fr) 110px 130px 150px" }}>
				<span className="nm"><b>{i.name}</b><small>{i.sub}</small></span><span className={"pill " + (i.t === "loan" ? "repair" : "in_use")}>{i.tag}</span>
				{admin ? <select value={acts[k] || ""} onChange={(e) => setActs({ ...acts, [k]: e.target.value })}><option value="">不處理</option>{Object.entries(ACT).map(([a, l]) => <option key={a} value={a}>{l}</option>)}</select> : <span />}
				{admin && acts[k] === "pending" ? <input placeholder="缺什麼／備註" value={notes[k] || ""} onChange={(e) => setNotes({ ...notes, [k]: e.target.value })} /> : <span className="muted">{acts[k] === "transfer" && to ? `→ ${to}` : ""}</span>}</div>); })}</div>
			{admin && <p><button className="btn primary" disabled={!chosen.length} onClick={submit}>送出交接（{chosen.length} 項）</button></p>}</>)}
		<h2 className="sec">交接紀錄</h2>
		{!hist ? <p className="muted">載入中…</p> : !hist.length ? <p className="empty2">還沒有交接紀錄。</p> : <div className="rows tbl">{hist.map((h) => { const l = parse(h.note); return (<div key={h.id} className="row" style={{ gridTemplateColumns: "minmax(0,1fr) 110px 90px" }}>
			<span className="nm"><b>{h.who}{h.a ? ` → ${h.a}` : ""}</b><small>{l.length} 項：{["transfer", "return", "pending"].map((a) => { const n = l.filter((x) => x.act === a).length; return n ? `${ACT[a]} ${n}` : ""; }).filter(Boolean).join("、")}{l.filter((x) => x.act === "pending").length ? `（待補：${l.filter((x) => x.act === "pending").map((x) => x.name + (x.note ? "－" + x.note : "")).join("、")}）` : ""}</small></span>
			<span className="muted">{h.b || h.created_at.slice(0, 10)}・{h.actor}</span>
			{h.status === "open" ? (admin ? <button className="btn" onClick={() => closeH(h.id)}>待補已處理</button> : <span className="late">待補件</span>) : <span className="muted">已完成</span>}</div>); })}</div>}
	</div>);
}

// ───────── 套組借用（放在借用管理頁） ─────────
export function KitPanel({ admin, onChanged }) {
	const opt = useOpt(), [kits, setKits] = useState(null), [sets, setSets] = useState(null), [msg, setMsg] = useState("");
	const [kid, setKid] = useState(""), [who, setWho] = useState(""), [due, setDue] = useState(""), [name, setName] = useState(""), [list, setList] = useState([]), [pick, setPick] = useState(null), [chk, setChk] = useState({});
	const load = useCallback(() => { api("/kits").then((r) => setKits(r.rows)); api("/loansets").then((r) => { setSets(r.rows); setChk((c) => { const n = { ...c }; r.rows.forEach((s) => s.items.forEach((i) => { if (!(i.lid in n)) n[i.lid] = true; })); return n; }); }); }, []);
	useEffect(() => { load(); }, [load]);
	useEffect(() => { if (pick) { if (!list.some((x) => x.id === pick.id)) setList([...list, pick]); setPick(null); } }, [pick]);
	async function lend() {
		setMsg("");
		try { const r = await api(`/kits/${kid}/loan`, { method: "POST", body: JSON.stringify({ who, a: due }) }); setMsg(`已借出 ${r.n} 件${r.skipped.length ? `；${r.skipped.length} 件不能借（${r.skipped.map((x) => `${x.name}－${x.reason}`).join("、")}）` : ""}`); setWho(""); setDue(""); load(); onChanged && onChanged(); } catch (e) { setMsg(e.message); }
	}
	async function create() { setMsg(""); try { await api("/kits", { method: "POST", body: JSON.stringify({ name, asset_ids: list.map((x) => x.id) }) }); setName(""); setList([]); load(); } catch (e) { setMsg(e.message); } }
	async function del(k) { if (!confirm(`刪除套組「${k.name}」？（資產本身不受影響）`)) return; await api("/kits/" + k.id, { method: "DELETE" }); load(); }
	async function back(s) {
		const ids = s.items.filter((i) => i.status === "open" && chk[i.lid]).map((i) => i.lid), left = s.items.filter((i) => i.status === "open" && !chk[i.lid]);
		if (!ids.length) return setMsg("請勾選已歸還的項目");
		if (!confirm(`確認歸還 ${ids.length} 件。${left.length ? `\n未勾選的 ${left.length} 件（${left.map((x) => x.name).join("、")}）會繼續算借出中，只追這幾件。` : "\n整組已全數點交。"}`)) return;
		try { await api(`/loansets/${s.id}/return`, { method: "POST", body: JSON.stringify({ ids }) }); setMsg("已完成點交"); load(); onChanged && onChanged(); } catch (e) { setMsg(e.message); }
	}
	const openSets = (sets || []).filter((s) => s.items.some((i) => i.status === "open"));
	return (<details className="evlog kitpanel" open={openSets.length > 0}><summary>整組借用／歸還點交（相機＋鏡頭＋電池＋記憶卡）{openSets.length ? `・借出中 ${openSets.length} 組` : ""}</summary>
		{msg && <p className={/^已/.test(msg) ? "ok" : "err"}>{msg}</p>}
		{openSets.map((s) => (<div key={s.id} className="form card" style={{ marginTop: 10 }}>
			<b>{s.name}</b><small className="muted">借給 {s.who}・預計 {s.due || "未定"} 歸還{s.due && s.due < todayStr() && s.items.some((i) => i.status === "open") ? "（已逾期）" : ""}</small>
			{s.items.map((i) => (<label key={i.lid} className="kitrow"><input type="checkbox" disabled={i.status !== "open" || !admin} checked={i.status !== "open" || !!chk[i.lid]} onChange={(e) => setChk({ ...chk, [i.lid]: e.target.checked })} /><span><b>{i.name}</b><small>{[i.asset_no, i.category].filter(Boolean).join("・")}</small></span><em className={i.status === "open" ? "late" : "muted"}>{i.status === "open" ? "未還" : "已還"}</em></label>))}
			{admin && <div><button className="btn primary" onClick={() => back(s)}>確認歸還勾選的項目</button></div>}</div>))}
		{admin && <div className="form card" style={{ marginTop: 10 }}><b>整組借出</b>
			{!kits ? <p className="muted">載入中…</p> : !kits.length ? <p className="muted">還沒有套組，請先在下方建立。</p> : <>
				<label>選擇套組<select value={kid} onChange={(e) => setKid(e.target.value)}><option value="">請選擇</option>{kits.map((k) => <option key={k.id} value={k.id}>{k.name}（{k.items.length} 件）</option>)}</select></label>
				<div className="two"><Combo strict label="借用人" value={who} set={setWho} options={(opt.staff || []).map((x) => x.name)} hint="公司通訊錄" /><DateField label="預計歸還日" value={due} set={setDue} extra={[1, 3, 7].map((n) => <button key={n} type="button" className="btn" onClick={() => setDue(plusDays(n))}>{n} 天</button>)} /></div>
				<div><button className="btn primary" disabled={!kid || !who} onClick={lend}>整組借出</button></div></>}</div>}
		<h3 className="sec">套組管理</h3>
		{kits && kits.map((k) => (<div key={k.id} className="kitline"><b>{k.name}</b><small>{k.items.map((i) => i.name + (i.loan_who ? `（借出：${i.loan_who}）` : i.status === "repair" ? "（維修中）" : "")).join("、")}</small>{admin && <a className="lnk" onClick={() => del(k)}>刪除</a>}</div>))}
		{admin && <div className="form card" style={{ marginTop: 10 }}><b>建立新套組</b>
			<label>套組名稱<input value={name} placeholder="例如：A7 攝影套組" onChange={(e) => setName(e.target.value)} /></label>
			<Pick pick={pick} setPick={setPick} />
			{list.length > 0 && <div className="chips">{list.map((x) => <button key={x.id} type="button" className="chip" title="點一下移除" onClick={() => setList(list.filter((y) => y.id !== x.id))}>{x.name} ✕</button>)}</div>}
			<div><button className="btn primary" disabled={!name || list.length < 2} onClick={create}>建立套組（{list.length} 件）</button></div></div>}
	</details>);
}
