// 圖片縮到最長邊 900px 的 JPEG（上傳前）
export async function shrink(input, max = 900, q = 0.8) {
	const bmp = await createImageBitmap(new Blob([input]));
	const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
	const c = document.createElement("canvas");
	c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
	c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
	return new Promise((ok) => c.toBlob(ok, "image/jpeg", q));
}
export async function uploadImage(file) {
	const blob = await shrink(await file.arrayBuffer());
	const r = await fetch("/api/import/image", { method: "POST", credentials: "same-origin", headers: { "content-type": "image/jpeg" }, body: blob });
	if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || "圖片上傳失敗");
	const id = (await r.json()).id;
	await putThumb(id, blob).catch(() => {});
	return id;
}

async function putThumb(id, fullBlob) {
	const t = await shrink(await fullBlob.arrayBuffer(), 200, 0.7);
	await fetch("/api/thumb/" + id, { method: "PUT", credentials: "same-origin", headers: { "content-type": "image/jpeg" }, body: t });
}

// 管理者登入後，在背景為還沒有縮圖的圖片補縮圖（列表載入會快很多）
let running = false;
export async function backfillThumbs() {
	if (running) return; running = true;
	try {
		const failed = new Set();
		for (let n = 0; n < 40; n++) {
			const r = await fetch("/api/thumbs", { credentials: "same-origin" });
			if (!r.ok) break;
			const ids = (await r.json()).ids.filter((x) => !failed.has(x));
			if (!ids.length) break;
			for (const id of ids) {
				try { const img = await fetch("/api/img/" + id, { credentials: "same-origin" }); await putThumb(id, await img.blob()); }
				catch { failed.add(id); }
			}
		}
	} finally { running = false; }
}
