"use client";
import { useRef, useState } from "react";

// Makes big photos smaller in the browser before upload (max 1600 px, WebP), so uploads stay small and fast.
async function shrink(file: File, maxDim = 1600): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, maxDim / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    canvas.getContext("2d")?.drawImage(bmp, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.85));
    if (!blob || (scale === 1 && blob.size >= file.size)) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + (blob.type === "image/webp" ? ".webp" : ".png"), { type: blob.type });
  } catch {
    return file;
  }
}

export function FileField({ name, clearName, current, label, help }: { name: string; clearName: string; current: string; label: string; help?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState(current);
  const [info, setInfo] = useState("");
  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const out = await shrink(f);
    if (out !== f && input.current) {
      const dt = new DataTransfer();
      dt.items.add(out);
      input.current.files = dt.files;
    }
    setPreview(URL.createObjectURL(out));
    setInfo(`${out.name}, ${Math.max(1, Math.round(out.size / 1024))} KB`);
  }
  return (
    <div className="rounded-xl border border-line p-4">
      <p className="text-sm font-semibold text-ink">{label}</p>
      {help && <p className="text-xs">{help}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <div className="grid h-24 w-40 place-items-center overflow-hidden rounded-lg border border-line bg-mist">
          {preview ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={preview} alt="" className="max-h-full max-w-full object-contain" /> : <span className="px-2 text-center text-xs">Built-in image</span>}
        </div>
        <div className="grid gap-2 text-sm">
          <input ref={input} type="file" name={name} accept="image/png,image/jpeg,image/webp" onChange={onChange} />
          {info && <span className="text-xs">{info}</span>}
          {current && <label className="flex items-center gap-2"><input type="checkbox" name={clearName} /> Remove this image (use the built-in one)</label>}
        </div>
      </div>
    </div>
  );
}

// Student photo: the browser shrinks it until it is 100 KB or smaller.
async function shrinkTo(file: File, maxBytes: number): Promise<File | null> {
  try {
    const bmp = await createImageBitmap(file);
    for (const dim of [480, 360, 280]) {
      const scale = Math.min(1, dim / Math.max(bmp.width, bmp.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bmp.width * scale); canvas.height = Math.round(bmp.height * scale);
      canvas.getContext("2d")?.drawImage(bmp, 0, 0, canvas.width, canvas.height);
      for (const q of [0.85, 0.7, 0.55, 0.4]) {
        const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", q));
        if (blob && blob.size <= maxBytes) return new File([blob], "photo.jpg", { type: "image/jpeg" });
      }
    }
  } catch { /* fall through */ }
  return null;
}

export function PhotoField({ name, current }: { name: string; current: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState(current);
  const [msg, setMsg] = useState("");
  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const out = await shrinkTo(f, 100 * 1024);
    if (!out) { setMsg("This photo could not be made small enough. Please choose another photo."); if (input.current) input.current.value = ""; return; }
    const dt = new DataTransfer();
    dt.items.add(out);
    if (input.current) input.current.files = dt.files;
    setPreview(URL.createObjectURL(out));
    setMsg(`Photo ready (${Math.max(1, Math.round(out.size / 1024))} KB, limit 100 KB).`);
  }
  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="grid h-28 w-24 place-items-center overflow-hidden rounded-lg border border-line bg-mist">
        {preview ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={preview} alt="Your photo" className="h-full w-full object-cover" /> : <span className="text-xs">No photo</span>}
      </div>
      <div className="grid gap-2 text-sm">
        <input ref={input} type="file" name={name} accept="image/png,image/jpeg,image/webp" onChange={onChange} />
        {msg && <span role="status" className="text-xs">{msg}</span>}
        {current && <label className="flex items-center gap-2"><input type="checkbox" name="remove_photo" /> Remove my photo</label>}
      </div>
    </div>
  );
}
