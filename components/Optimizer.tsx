"use client";
import { useRef, useState } from "react";
import JSZip from "jszip";

// Real client-side optimizer, ported from the working prototype.
// Records each completed batch to /api/batches (no-op if not signed in).
type FileItem = { file: File; name: string; bytes: number; url: string };
const PRESETS: Record<string, number> = { shopify: 2048, amazon: 1600, instagram: 1080 };

export default function Optimizer() {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [results, setResults] = useState<any[]>([]);
  const [preset, setPreset] = useState("shopify");
  const [format, setFormat] = useState<"jpeg" | "webp" | "png">("jpeg");
  const [quality, setQuality] = useState(82);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const fmt = (b: number) => b < 1024 ? b + " B" : b < 1048576 ? (b/1024).toFixed(0)+" KB" : (b/1048576).toFixed(1)+" MB";

  const ingest = (list: FileList | null) => {
    const imgs = Array.from(list || []).filter(f => f.type.startsWith("image/"));
    setFiles(prev => [...prev, ...imgs.map(f => ({ file: f, name: f.name, bytes: f.size, url: URL.createObjectURL(f) }))]);
    setResults([]);
  };

  const loadImg = (url: string) => new Promise<HTMLImageElement>((res, rej) => {
    const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = url;
  });

  const processOne = async (f: FileItem) => {
    const img = await loadImg(f.url);
    const max = PRESETS[preset] || 1200;
    const ratio = Math.min(max / img.width, max / img.height, 1);
    const w = Math.round(img.width * ratio), h = Math.round(img.height * ratio);
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    const ctx = cv.getContext("2d")!; ctx.imageSmoothingQuality = "high";
    if (format === "jpeg") { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h); }
    ctx.drawImage(img, 0, 0, w, h);
    const mime = format === "png" ? "image/png" : format === "webp" ? "image/webp" : "image/jpeg";
    const blob = await new Promise<Blob>(r => cv.toBlob(b => r(b!), mime, quality / 100));
    const ext = format === "png" ? "png" : format === "webp" ? "webp" : "jpg";
    return { name: f.name.replace(/\.[^.]+$/, "") + "." + ext, blob, bytesIn: f.bytes, bytesOut: blob.size };
  };

  const run = async () => {
    if (!files.length || busy) return;
    setBusy(true);
    const out = [];
    for (const f of files) out.push(await processOne(f));
    setResults(out);
    setBusy(false);
    // record batch (ignored if unauthenticated)
    fetch("/api/batches", { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ count: out.length, preset, format,
        bytesIn: out.reduce((a, o) => a + o.bytesIn, 0), bytesOut: out.reduce((a, o) => a + o.bytesOut, 0) }) }).catch(() => {});
  };

  const download = async () => {
    const zip = new JSZip();
    results.forEach(r => zip.file(r.name, r.blob));
    const blob = await zip.generateAsync({ type: "blob" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "pixpress-optimized.zip"; a.click();
  };

  return (
    <div>
      <input ref={inputRef} type="file" accept="image/*" multiple hidden onChange={e => ingest(e.target.files)} />
      <div onClick={() => inputRef.current?.click()} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); ingest(e.dataTransfer.files); }}
        style={{ border: "2px dashed #e2dacb", borderRadius: 16, padding: 48, textAlign: "center", cursor: "pointer" }}>
        {files.length ? `${files.length} images · ${fmt(files.reduce((a, f) => a + f.bytes, 0))}` : "Drop images or click to browse"}
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <select value={preset} onChange={e => setPreset(e.target.value)}>
          <option value="shopify">Shopify 2048</option><option value="amazon">Amazon 1600</option><option value="instagram">Instagram 1080</option>
        </select>
        <select value={format} onChange={e => setFormat(e.target.value as any)}>
          <option value="jpeg">JPEG</option><option value="webp">WebP</option><option value="png">PNG</option>
        </select>
        <input type="range" min={30} max={100} value={quality} onChange={e => setQuality(+e.target.value)} />
        <button onClick={run} disabled={!files.length || busy}>{busy ? "Processing…" : "Process"}</button>
      </div>
      {results.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <button onClick={download}>Download ZIP ({fmt(results.reduce((a, r) => a + r.bytesOut, 0))})</button>
        </div>
      )}
    </div>
  );
}
