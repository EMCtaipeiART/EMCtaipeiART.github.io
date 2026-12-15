import { zipSync, strToU8 } from "fflate";
import { openWorkbook, readSheet } from "./xlsx.js";
import { api, STATUS } from "./api.js";

export const COLS = [["id", "ID（勿改）"], ["asset_no", "編號"], ["category", "類別"], ["name", "名稱"], ["brand", "品牌"], ["model", "型號"], ["qty", "數量"], ["vendor", "採購單位"], ["purchase_date", "採購日期"], ["price", "金額"], ["warranty", "保固"], ["location", "位置"], ["custodian", "保管人"], ["department", "部門"], ["status", "狀態"], ["note", "備註"], ["spec", "其他欄位"]];
const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
const colName = (i) => (i >= 26 ? String.fromCharCode(64 + Math.floor(i / 26)) : "") + String.fromCharCode(65 + (i % 26));

function specText(s) { try { return Object.entries(JSON.parse(s || "{}")).map(([k, v]) => `${k}：${v}`).join("\n"); } catch { return ""; } }

// 組出 .xlsx（單一工作表，文字儲存格）
export function buildXlsx(rows) {
	const data = [COLS.map((c) => c[1]), ...rows.map((r) => COLS.map(([k]) => (k === "status" ? STATUS[r.status] : k === "spec" ? specText(r.spec) : r[k] ?? "")))];
	const sheet = data.map((row, ri) => `<row r="${ri + 1}">${row.map((v, ci) => (v === "" ? "" : ci === 0 && ri > 0 ? `<c r="${colName(ci)}${ri + 1}"><v>${v}</v></c>` : `<c r="${colName(ci)}${ri + 1}" t="inlineStr"${ri === 0 ? ' s="1"' : ""}><is><t xml:space="preserve">${esc(v)}</t></is></c>`)).join("")}</row>`).join("");
	const widths = [8, 12, 16, 28, 12, 16, 8, 14, 12, 10, 12, 12, 12, 12, 10, 24, 30];
	const files = {
		"[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
		"_rels/.rels": `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
		"xl/workbook.xml": `<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="資產清冊" sheetId="1" r:id="rId1"/></sheets></workbook>`,
		"xl/_rels/workbook.xml.rels": `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
		"xl/styles.xml": `<?xml version="1.0" encoding="UTF-8"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Arial"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF159E31"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/></cellXfs></styleSheet>`,
		"xl/worksheets/sheet1.xml": `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>${sheet}</sheetData></worksheet>`,
	};
	return zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)])));
}

export function save(u8, name, type) {
	const a = document.createElement("a");
	a.href = URL.createObjectURL(new Blob([u8], { type }));
	a.download = name; document.body.appendChild(a); a.click(); a.remove();
	setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export async function downloadXlsx() {
	const { rows } = await api("/export");
	save(buildXlsx(rows), `資產清冊_${new Date().toISOString().slice(0, 10)}.xlsx`, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
	return rows.length;
}

// 讀系統格式的清冊：第一列標題需含「名稱」；有 ID 欄就是更新、沒有就是新增
export async function readSystemSheet(file) {
	const wb = openWorkbook(new Uint8Array(await file.arrayBuffer()));
	if (!wb.sheets.length) throw new Error("檔案裡沒有工作表");
	const { rows } = readSheet(wb, wb.sheets[0]);
	const lines = [...rows.entries()].sort((a, b) => a[0] - b[0]);
	if (!lines.length) throw new Error("工作表是空的");
	const [, head] = lines[0];
	const map = {};
	for (const [c, v] of Object.entries(head)) { const col = COLS.find(([, l]) => l === String(v).trim() || l.replace(/（.*?）/, "") === String(v).trim()); if (col) map[c] = col[0]; }
	if (!Object.values(map).includes("name")) throw new Error("找不到「名稱」欄，請使用本系統匯出的清冊格式");
	const hasCol = new Set(Object.values(map));
	return lines.slice(1).map(([ln, r]) => {
		const o = { _line: ln };
		for (const k of hasCol) o[k] = "";
		for (const [c, k] of Object.entries(map)) if (r[c] != null) o[k] = k === "id" ? String(Math.round(+r[c]) || "") : String(r[c]);
		return o;
	}).filter((o) => Object.entries(o).some(([k, v]) => k !== "_line" && v !== ""));
}
