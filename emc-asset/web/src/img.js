// 圖片縮到最長邊 900px 的 JPEG（上傳前）
export async function shrink(input) {
	const bmp = await createImageBitmap(new Blob([input]));
	const s = Math.min(1, 900 / Math.max(bmp.width, bmp.height));
	const c = document.createElement("canvas");
	c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
	c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
	return new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.8));
}
export async function uploadImage(file) {
	const blob = await shrink(await file.arrayBuffer());
	const r = await fetch("/api/import/image", { method: "POST", credentials: "same-origin", headers: { "content-type": "image/jpeg" }, body: blob });
	if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || "圖片上傳失敗");
	return (await r.json()).id;
}
