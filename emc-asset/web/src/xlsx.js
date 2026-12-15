// 讀 .xlsx（不依賴 SheetJS）：儲存格文字＋嵌入圖片（依錨定列對應到資料列）。
import { unzipSync, strFromU8 } from "fflate";

const SKIP = /借出|編列代碼|暫存|承揚\(舊\)|^承揚（舊）/;
const SYN = {
	asset_no: ["編號", "資產編號"],
	name: ["品名", "項目", "設備"],
	name2: ["品項"],
	brand: ["品牌", "廠牌"],
	model: ["型號/序號", "型號", "序號"],
	qty: ["數量"],
	vendor: ["採購單位", "購買廠商"],
	purchase_date: ["採購日期", "購買日期"],
	price: ["採購金額", "價格"],
	warranty: ["保固期", "保固日期"],
	location: ["位置", "區域"],
	custodian: ["保管人", "使用者"],
	department: ["部門", "使用組別"],
	status: ["狀態"],
	note: ["備註", "說明", "特殊說明"],
};
const HEAD = new Map();
for (const [f, arr] of Object.entries(SYN)) arr.forEach((h) => HEAD.set(h, f));
const norm = (s) => String(s ?? "").replace(/\s+/g, "").replace(/[（(].*?[)）]/g, "");

const colNum = (ref) => { let n = 0; for (const ch of /^[A-Z]+/.exec(ref)[0]) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
const serialToDate = (v) => { const d = new Date(Math.round((v - 25569) * 86400e3)); return d.toISOString().slice(0, 10); };

export function openWorkbook(u8, DP = globalThis.DOMParser) {
	const parse = (s) => new DP().parseFromString(s, "text/xml");
	const pick = (re) => unzipSync(u8, { filter: (f) => re.test(f.name) });
	const meta = pick(/^xl\/(workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|worksheets\/_rels\/.*|drawings\/_rels\/.*|drawings\/[^/]+\.xml|styles\.xml)$/);
	const txt = (n) => (meta[n] ? strFromU8(meta[n]) : null);
	const ss = [];
	if (txt("xl/sharedStrings.xml")) for (const si of parse(txt("xl/sharedStrings.xml")).getElementsByTagName("si")) ss.push([...si.getElementsByTagName("t")].map((t) => t.textContent).join(""));
	const rels = {};
	for (const r of parse(txt("xl/_rels/workbook.xml.rels")).getElementsByTagName("Relationship")) rels[r.getAttribute("Id")] = r.getAttribute("Target").replace(/^\/?(xl\/)?/, "xl/");
	const sheets = [...parse(txt("xl/workbook.xml")).getElementsByTagName("sheet")].map((s) => ({
		name: s.getAttribute("name"),
		path: rels[s.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id") || s.getAttribute("r:id")],
	}));
	return { u8, sheets, ss, meta, txt, parse };
}

export function readSheet(wb, sh) {
	const xml = strFromU8(unzipSync(wb.u8, { filter: (f) => f.name === sh.path })[sh.path]);
	const doc = wb.parse(xml);
	const rows = new Map();
	for (const c of doc.getElementsByTagName("c")) {
		const ref = c.getAttribute("r"), t = c.getAttribute("t");
		let v = null;
		const ve = c.getElementsByTagName("v")[0];
		if (t === "s" && ve) v = wb.ss[+ve.textContent];
		else if (t === "inlineStr") v = [...c.getElementsByTagName("t")].map((x) => x.textContent).join("");
		else if (ve) v = t === "str" || t === "b" || t === "e" ? ve.textContent : Number(ve.textContent);
		if (v === null || v === "") continue;
		const r = +/\d+/.exec(ref)[0];
		if (!rows.has(r)) rows.set(r, {});
		rows.get(r)[colNum(ref)] = v;
	}
	// 圖片：sheet → drawing → anchor row → media
	const imgs = new Map();
	const relName = sh.path.replace("worksheets/", "worksheets/_rels/") + ".rels";
	const relTxt = wb.txt(relName);
	const dRel = relTxt && [...wb.parse(relTxt).getElementsByTagName("Relationship")].find((r) => /drawing/.test(r.getAttribute("Type")));
	if (dRel) {
		const dPath = "xl/" + dRel.getAttribute("Target").replace(/^\.\.\//, "");
		const dXml = wb.txt(dPath), drTxt = wb.txt(dPath.replace("drawings/", "drawings/_rels/") + ".rels");
		if (dXml && drTxt) {
			const dr = {};
			for (const r of wb.parse(drTxt).getElementsByTagName("Relationship")) dr[r.getAttribute("Id")] = "xl/" + r.getAttribute("Target").replace(/^\.\.\//, "");
			const d = wb.parse(dXml);
			for (const tag of ["xdr:twoCellAnchor", "xdr:oneCellAnchor"]) for (const a of d.getElementsByTagName(tag)) {
				const row = a.getElementsByTagName("xdr:row")[0], blip = a.getElementsByTagName("a:blip")[0];
				if (!row || !blip) continue;
				const target = dr[blip.getAttribute("r:embed")];
				const r = +row.textContent + 1;
				if (target && !imgs.has(r)) imgs.set(r, target);
			}
		}
	}
	return { rows, imgs };
}

export function listSheets(wb) {
	return wb.sheets.map((s) => ({ name: s.name, skip: SKIP.test(s.name) }));
}

const out_n = (c) => (c >= 0 ? "2" : "");
const cleanCat = (n) => n.replace(/^資產清單_/, "").replace(/\(舊\)$/, "").replace(/（舊）$/, "").trim();

export function extractSheet(wb, sheetName) {
	const sh = wb.sheets.find((s) => s.name === sheetName);
	const { rows, imgs } = readSheet(wb, sh);
	const nums = [...rows.keys()].sort((a, b) => a - b);
	// 表頭列：前 8 列中認得最多欄名者
	let best = 0, hr = null;
	for (const r of nums.slice(0, 8)) {
		const n = Object.values(rows.get(r)).filter((v) => HEAD.has(norm(v))).length;
		if (n > best) { best = n; hr = r; }
	}
	if (!hr || best < 2) return { sheet: sheetName, rows: [], skipped: "找不到表頭" };
	const cols = {};
	const extra = {};
	for (const [c, v] of Object.entries(rows.get(hr))) {
		const f = HEAD.get(norm(v));
		if (f) (cols[f] ||= []).push(+c);
		else if (!/^(圖片|產品照|顏色|尺寸)$/.test(norm(v)) || true) extra[c] = String(v).replace(/\s+/g, " ").trim();
	}
	// 第二層表頭（例：外觀描述底下的「顏色／尺寸／圖片」）與沒有表頭但有資料的欄位，都收進規格，避免漏資料
	const sub = rows.get(hr + 1) || {};
	const subIsHeader = Object.values(sub).length > 0 && Object.values(sub).every((v) => typeof v === "string" && v.length <= 4);
	const known = new Set([...Object.values(cols).flat(), ...Object.keys(extra).map(Number)]);
	const dataRows = nums.filter((r) => r > hr + (subIsHeader ? 1 : 0));
	const seenCols = new Set();
	for (const r of dataRows) for (const c of Object.keys(rows.get(r))) seenCols.add(+c);
	for (const c of seenCols) {
		if (known.has(c)) continue;
		const subName = subIsHeader ? sub[c] : null;
		if (subName === "圖片") continue;
		if (subName) extra[c] = String(subName);
		else {
			const sample = dataRows.map((r) => rows.get(r)[c]).find((v) => v != null);
			extra[c] = typeof sample === "string" && /^\d+月\d+[號日]?$/.test(sample.trim()) ? "更新日期" : typeof sample === "string" && /^(承揚|凱曜|運釀)$/.test(sample.trim()) ? "事業體" : (/^(備註|說明)/.test(String(Object.values(rows.get(hr))[0] ?? "")) ? "備註" : `備註${out_n(c)}`);
		}
	}
	const disposed = /報廢/.test(sheetName);
	const cat = cleanCat(sheetName);
	const out = [];
	const usedKeys = new Set();
	for (const r of nums) {
		if (r <= hr) continue;
		const row = rows.get(r);
		const get = (f) => {
			const vals = (cols[f] || []).map((c) => row[c]).filter((x) => x != null && String(x).trim() !== "");
			if (!vals.length) return null;
			return vals.map((v) => (typeof v === "number" && /date|日期/.test(f) && v > 20000 && v < 80000 ? serialToDate(v) : String(v).trim())).join("\n");
		};
		const rec = { asset_no: get("asset_no"), brand: get("brand"), model: get("model"), qty: get("qty"), vendor: get("vendor"), purchase_date: get("purchase_date"), price: get("price"), warranty: get("warranty"), location: get("location"), custodian: get("custodian"), department: get("department"), note: get("note") };
		rec.name = get("name") || get("name2") || [rec.brand, rec.model].filter(Boolean).join(" ") || (rec.asset_no ? `${cat} ${rec.asset_no}` : null);
		const name2 = get("name2");
		const spec = {};
		if (name2 && name2 !== rec.name) spec["品項"] = name2;
		for (const [c, h] of Object.entries(extra)) if (row[c] != null && String(row[c]).trim() !== "") {
			const v = row[c];
			spec[h] = typeof v === "number" && /日期/.test(h) && v > 20000 && v < 80000 ? serialToDate(v) : String(v).trim().slice(0, 300);
		}
		const stText = get("status");
		if (stText) spec["狀態說明"] = stText;
		if (subIsHeader && r === hr + 1) continue;
		const hasAny = Object.keys(row).length >= 2 || rec.asset_no || rec.name;
		if (!hasAny) continue;
		if (!rec.name) rec.name = `（未命名）${cat} 第${r}列`;
		const base = rec.asset_no ? `${cat}|${rec.asset_no}` : `${cat}#${r}`;
		const key = usedKeys.has(base) ? `${base}#r${r}` : base;
		usedKeys.add(key);
		out.push({ ...rec, category: cat, status: disposed ? "disposed" : "in_use", spec, key, imagePath: imgs.get(r) || null, row: r });
	}
	return { sheet: sheetName, rows: out, hasImages: imgs.size };
}

export function readMedia(wb, path) {
	return unzipSync(wb.u8, { filter: (f) => f.name === path })[path];
}
