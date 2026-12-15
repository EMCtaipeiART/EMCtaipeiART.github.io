// 用法：node test/parse.test.mjs <xlsx 路徑>…（真實檔案不放進 repo）
import { readFileSync } from "node:fs";
import { DOMParser } from "@xmldom/xmldom";
import { openWorkbook, listSheets, extractSheet } from "../src/xlsx.js";
for (const f of process.argv.slice(2)) {
	const wb = openWorkbook(new Uint8Array(readFileSync(f)), DOMParser);
	console.log("==", f.split("/").pop());
	for (const s of listSheets(wb)) {
		if (s.skip) { console.log(" skip", s.name); continue; }
		const r = extractSheet(wb, s.name);
		const withImg = r.rows.filter((x) => x.imagePath).length;
		console.log(" ", s.name, "rows", r.rows.length, "imgs", withImg, r.skipped || "", r.rows[0] ? JSON.stringify({ k: r.rows[0].key, n: r.rows[0].name, b: r.rows[0].brand }) : "");
	}
}
