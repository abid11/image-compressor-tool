import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Download, FileText, Film, Image as ImageIcon, Loader2, PenLine, ShieldCheck, Sparkles, Trash2, Upload, X } from 'lucide-react';

// All tools run 100% in the browser. PDF libraries are loaded from a CDN on
// first use; user files are never uploaded anywhere.
const PDF_LIB = 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/+esm';
const PDF_JS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.2.67/+esm';
const PDF_WORKER = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.2.67/build/pdf.worker.min.mjs';
const JSZIP = 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const load = (url: string): Promise<any> => import(/* @vite-ignore */ url);
const pdfLib = () => load(PDF_LIB);
async function pdfJs() { const m = await load(PDF_JS); m.GlobalWorkerOptions.workerSrc = PDF_WORKER; return m; }

type Tool = { path: string; name: string; cat: 'Images' | 'PDF' | 'Video'; desc: string; accept: string; multi: boolean; cta: string };
export const TOOLS: Tool[] = [
  { path: '/', name: 'Image Compressor', cat: 'Images', desc: 'Compress JPG, PNG and WebP in bulk with quality, resize and target-KB modes.', accept: 'image/*', multi: true, cta: 'Compress images' },
  { path: '/image-resizer', name: 'Image Resizer', cat: 'Images', desc: 'Resize images by exact pixels or percentage, keeping the aspect ratio.', accept: 'image/*', multi: true, cta: 'Resize images' },
  { path: '/image-converter', name: 'Image Converter', cat: 'Images', desc: 'Convert between JPG, PNG and WebP right in your browser.', accept: 'image/*', multi: true, cta: 'Convert images' },
  { path: '/split-pdf', name: 'Split PDF', cat: 'PDF', desc: 'Extract a page range or split a PDF into one file per page.', accept: 'application/pdf', multi: false, cta: 'Split PDF' },
  { path: '/merge-pdf', name: 'Merge PDF', cat: 'PDF', desc: 'Combine several PDFs into one, in the order you choose.', accept: 'application/pdf', multi: true, cta: 'Merge PDFs' },
  { path: '/jpg-to-pdf', name: 'JPG to PDF', cat: 'PDF', desc: 'Turn JPG, PNG or WebP images into a clean PDF document.', accept: 'image/*', multi: true, cta: 'Create PDF' },
  { path: '/pdf-to-jpg', name: 'PDF to JPG', cat: 'PDF', desc: 'Render every PDF page to a JPG or PNG image you can download.', accept: 'application/pdf', multi: false, cta: 'Convert pages' },
  { path: '/sign-pdf', name: 'Sign PDF', cat: 'PDF', desc: 'Draw or type your signature and place it on any page.', accept: 'application/pdf', multi: false, cta: 'Sign & download' },
  { path: '/pdf-maker', name: 'PDF Maker', cat: 'PDF', desc: 'Write text, add images, and download a ready-made PDF.', accept: 'image/*', multi: true, cta: 'Make PDF' },
  { path: '/compress-pdf', name: 'Compress PDF', cat: 'PDF', desc: 'Re-save and optimise a PDF, or re-render pages smaller for big savings.', accept: 'application/pdf', multi: false, cta: 'Compress PDF' },
  { path: '/video-compressor', name: 'Video Compressor', cat: 'Video', desc: 'Shrink videos by resolution and bitrate — re-encoded on your device.', accept: 'video/*', multi: false, cta: 'Compress video' },
  { path: '/extract-thumbnail', name: 'Extract Thumbnail', cat: 'Video', desc: 'Grab any frame of a video as a JPG thumbnail image.', accept: 'video/*', multi: false, cta: 'Save frame' },
];
export const TOOL_TITLES: Record<string, string> = Object.fromEntries(TOOLS.filter(t => t.path !== '/').map(t => [t.path, `${t.name} — Free Online | ShrinkPic`]));
const fmt = (n: number) => n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(2)} MB`;
const base = (name: string) => name.replace(/\.[^.]+$/, '') || 'file';
type Result = { name: string; url: string; size: number };

function ToolCard({ t }: { t: Tool }) {
  const Icon = t.cat === 'PDF' ? FileText : t.cat === 'Video' ? Film : ImageIcon;
  return <a href={t.path} className="group rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-lg">
    <span className="inline-flex rounded-2xl bg-emerald-50 p-3 text-emerald-700"><Icon size={24} /></span>
    <h3 className="mt-4 text-lg font-extrabold text-slate-900 group-hover:text-emerald-800">{t.name}</h3>
    <p className="mt-1 text-sm leading-6 text-slate-600">{t.desc}</p>
    <span className="mt-3 inline-block text-sm font-bold text-emerald-700">Open tool →</span></a>;
}
export function ToolsHub() {
  return <section className="mx-auto max-w-6xl px-4 py-14" aria-label="All tools">
    <p className="text-center text-sm font-bold uppercase tracking-widest text-emerald-700">Free tools hub</p>
    <h2 className="mt-2 text-center text-3xl font-black text-slate-950 sm:text-4xl">Image, PDF &amp; Video Tools</h2>
    <p className="mx-auto mt-3 max-w-2xl text-center text-slate-600">Every tool runs locally in your browser — files never leave your device, nothing is uploaded, and there are no sign-ups or watermarks.</p>
    {(['Images', 'PDF', 'Video'] as const).map(cat => <div key={cat} className="mt-10">
      <h3 className="text-xl font-extrabold text-slate-900">{cat} tools</h3>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{TOOLS.filter(t => t.cat === cat).map(t => <ToolCard key={t.path} t={t} />)}</div>
    </div>)}
  </section>;
}

const inputCls = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800 outline-none focus:border-emerald-500';
const labelCls = 'mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500';
function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="block"><span className={labelCls}>{label}</span>{children}</label>; }

function parseRanges(text: string, total: number): number[][] {
  return text.split(',').map(s => s.trim()).filter(Boolean).map(part => {
    const m = part.match(/^(\d+)\s*-\s*(\d+)$/); const single = part.match(/^\d+$/);
    let pages: number[] = [];
    if (m) { const a = +m[1], b = +m[2]; for (let i = Math.min(a, b); i <= Math.max(a, b); i++) pages.push(i - 1); }
    else if (single) pages = [+part - 1];
    else throw new Error(`Could not read "${part}". Use pages like 1-3, 5, 8-10.`);
    if (pages.some(p => p < 0 || p >= total)) throw new Error(`Page out of range — this PDF has ${total} page${total === 1 ? '' : 's'}.`);
    return pages;
  });
}
async function imageBitmap(file: Blob): Promise<ImageBitmap> { return createImageBitmap(file); }
async function canvasBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((res, rej) => canvas.toBlob(b => b ? res(b) : rej(new Error('Could not create the output file.')), type, quality));
}


export function ToolPage({ path }: { path: string }) {
  const tool = TOOLS.find(t => t.path === path) || TOOLS[3];
  const [files, setFiles] = useState<File[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(-1);
  const [drag, setDrag] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const sigRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false); const cancelRef = useRef(false);
  const [hasSig, setHasSig] = useState(false);
  // options
  const [range, setRange] = useState('1-2'); const [splitMode, setSplitMode] = useState('range');
  const [pageSize, setPageSize] = useState('a4'); const [orientation, setOrientation] = useState('auto'); const [margin, setMargin] = useState(36);
  const [format, setFormat] = useState(path === '/pdf-to-jpg' ? 'jpg' : 'webp'); const [quality, setQuality] = useState(80);
  const [width, setWidth] = useState(''); const [height, setHeight] = useState(''); const [percent, setPercent] = useState(50); const [resizeMode, setResizeMode] = useState('percent');
  const [title, setTitle] = useState('My document'); const [body, setBody] = useState('');
  const [sigName, setSigName] = useState(''); const [sigPage, setSigPage] = useState(1); const [sigPos, setSigPos] = useState('bottom-right'); const [sigSize, setSigSize] = useState(160);
  const [compressMode, setCompressMode] = useState('strong');
  const [resolution, setResolution] = useState(720); const [bitrate, setBitrate] = useState(1200);
  const [thumbTime, setThumbTime] = useState(0); const [duration, setDuration] = useState(0);
  const videoUrl = useMemo(() => files[0] && tool.cat === 'Video' ? URL.createObjectURL(files[0]) : '', [files, tool.cat]);
  useEffect(() => { setFiles([]); setResults([]); setStatus(''); setProgress(-1); }, [path]);
  const addResult = (name: string, blob: Blob) => setResults(r => [...r, { name, url: URL.createObjectURL(blob), size: blob.size }]);
  const pick = (list: FileList | File[]) => { const arr = Array.from(list); setFiles(tool.multi ? [...files, ...arr] : arr.slice(0, 1)); setResults([]); setStatus(''); };
  const move = (i: number, d: number) => { const n = [...files]; const j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; setFiles(n); };

  async function sample() {
    setBusy(true); setStatus('Creating a sample file…');
    try {
      if (tool.cat === 'PDF' && path !== '/jpg-to-pdf' && path !== '/pdf-maker') {
        const { PDFDocument, StandardFonts, rgb } = await pdfLib(); const doc = await PDFDocument.create();
        const font = await doc.embedFont(StandardFonts.HelveticaBold);
        for (let i = 1; i <= 3; i++) { const p = doc.addPage([595, 842]); p.drawText(`ShrinkPic sample — page ${i} of 3`, { x: 56, y: 760, size: 22, font, color: rgb(0.02, 0.4, 0.3) }); p.drawText('This sample PDF was generated in your browser for testing.', { x: 56, y: 720, size: 12, font }); }
        const bytes = await doc.save(); pick([new File([bytes as BlobPart], 'sample.pdf', { type: 'application/pdf' })]);
      } else if (tool.cat === 'Video') {
        const c = document.createElement('canvas'); c.width = 640; c.height = 360; const ctx = c.getContext('2d')!;
        const stream = c.captureStream(30); const rec = new MediaRecorder(stream, { mimeType: 'video/webm' }); const chunks: Blob[] = [];
        rec.ondataavailable = e => chunks.push(e.data);
        const done = new Promise<void>(r => { rec.onstop = () => r(); }); rec.start();
        const t0 = performance.now();
        await new Promise<void>(res => { const tick = () => { const t = (performance.now() - t0) / 1000; const g = ctx.createLinearGradient(0, 0, 640, 360); g.addColorStop(0, '#047857'); g.addColorStop(1, '#0ea5e9'); ctx.fillStyle = g; ctx.fillRect(0, 0, 640, 360); ctx.fillStyle = '#fff'; ctx.font = 'bold 42px sans-serif'; ctx.fillText('ShrinkPic sample video', 60, 170); ctx.font = '28px sans-serif'; ctx.fillText(t.toFixed(1) + 's', 60, 220); if (t < 2.5) requestAnimationFrame(tick); else res(); }; tick(); });
        rec.stop(); await done;
        pick([new File([new Blob(chunks, { type: 'video/webm' })], 'sample-video.webm', { type: 'video/webm' })]);
      } else {
        const c = document.createElement('canvas'); c.width = 1200; c.height = 800; const ctx = c.getContext('2d')!;
        const g = ctx.createLinearGradient(0, 0, 1200, 800); g.addColorStop(0, '#047857'); g.addColorStop(1, '#f59e0b'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1200, 800);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 64px sans-serif'; ctx.fillText('ShrinkPic sample image', 80, 400);
        const blob = await canvasBlob(c, 'image/jpeg', 0.92); pick([new File([blob], 'sample-image.jpg', { type: 'image/jpeg' })]);
      }
      setStatus('Sample ready — now press the green button below.');
    } catch (e) { setStatus(e instanceof Error ? e.message : 'Could not create a sample.'); }
    setBusy(false);
  }

  async function zipResults(items: { name: string; blob: Blob }[], zipName: string) {
    const JSZip = (await load(JSZIP)).default; const zip = new JSZip();
    items.forEach(i => zip.file(i.name, i.blob));
    addResult(zipName, await zip.generateAsync({ type: 'blob' }));
  }
  async function embedImage(doc: any, file: File) {
    if (file.type === 'image/jpeg') return doc.embedJpg(await file.arrayBuffer());
    if (file.type === 'image/png') return doc.embedPng(await file.arrayBuffer());
    const bmp = await imageBitmap(file); const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
    c.getContext('2d')!.drawImage(bmp, 0, 0); const blob = await canvasBlob(c, 'image/jpeg', 0.92);
    return doc.embedJpg(await blob.arrayBuffer());
  }

  async function runPdf() {
    const { PDFDocument, StandardFonts, rgb } = await pdfLib();
    if (path === '/split-pdf') {
      const src = await PDFDocument.load(await files[0].arrayBuffer()); const total = src.getPageCount();
      let groups: number[][];
      if (splitMode === 'every') groups = Array.from({ length: total }, (_, i) => [i]);
      else groups = parseRanges(range, total);
      const parts: { name: string; blob: Blob }[] = [];
      for (let g = 0; g < groups.length; g++) {
        const out = await PDFDocument.create(); const pages = await out.copyPages(src, groups[g]); pages.forEach((p: any) => out.addPage(p));
        const blob = new Blob([await out.save() as BlobPart], { type: 'application/pdf' });
        const label = groups[g].length === 1 ? `page-${groups[g][0] + 1}` : `pages-${groups[g][0] + 1}-${groups[g][groups[g].length - 1] + 1}`;
        parts.push({ name: `${base(files[0].name)}-${label}.pdf`, blob }); setProgress(Math.round(((g + 1) / groups.length) * 100));
      }
      if (parts.length === 1) addResult(parts[0].name, parts[0].blob); else { parts.forEach(p => addResult(p.name, p.blob)); await zipResults(parts, `${base(files[0].name)}-split.zip`); }
      setStatus(`Done — split into ${parts.length} file${parts.length === 1 ? '' : 's'} from ${total} pages.`);
    } else if (path === '/merge-pdf') {
      const out = await PDFDocument.create(); let total = 0;
      for (let i = 0; i < files.length; i++) { const src = await PDFDocument.load(await files[i].arrayBuffer()); const pages = await out.copyPages(src, src.getPageIndices()); pages.forEach((p: any) => out.addPage(p)); total += src.getPageCount(); setProgress(Math.round(((i + 1) / files.length) * 100)); }
      addResult('merged.pdf', new Blob([await out.save() as BlobPart], { type: 'application/pdf' }));
      setStatus(`Done — merged ${files.length} PDFs (${total} pages) into one file.`);
    } else if (path === '/jpg-to-pdf') {
      const doc = await PDFDocument.create(); const sizes: Record<string, [number, number]> = { a4: [595, 842], letter: [612, 792], a5: [420, 595] };
      for (let i = 0; i < files.length; i++) {
        const img = await embedImage(doc, files[i]);
        let pw: number, ph: number;
        if (pageSize === 'fit') { pw = img.width + margin * 2; ph = img.height + margin * 2; }
        else { [pw, ph] = sizes[pageSize]; const landscape = orientation === 'landscape' || (orientation === 'auto' && img.width > img.height); if (landscape) [pw, ph] = [ph, pw]; }
        const page = doc.addPage([pw, ph]); const scale = Math.min((pw - margin * 2) / img.width, (ph - margin * 2) / img.height);
        const w = img.width * scale, h = img.height * scale;
        page.drawImage(img, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
        setProgress(Math.round(((i + 1) / files.length) * 100));
      }
      addResult('images.pdf', new Blob([await doc.save() as BlobPart], { type: 'application/pdf' }));
      setStatus(`Done — created a ${files.length}-page PDF.`);
    } else if (path === '/pdf-maker') {
      const doc = await PDFDocument.create(); const font = await doc.embedFont(StandardFonts.Helvetica); const bold = await doc.embedFont(StandardFonts.HelveticaBold);
      let page = doc.addPage([595, 842]); let y = 780;
      const wrap = (text: string, size: number, f: any) => text.split(/\s+/).reduce((lines: string[], w: string) => { const last = lines[lines.length - 1]; if (last && f.widthOfTextAtSize(last + ' ' + w, size) < 483) lines[lines.length - 1] = last + ' ' + w; else lines.push(w); return lines; }, ['']);
      const write = (text: string, size: number, f: any, gap: number) => { for (const para of text.split('\n')) { for (const line of wrap(para || ' ', size, f)) { if (y < 64) { page = doc.addPage([595, 842]); y = 780; } page.drawText(line, { x: 56, y, size, font: f, color: rgb(0.1, 0.12, 0.16) }); y -= size + 6; } } y -= gap; };
      if (title.trim()) write(title.trim(), 24, bold, 10);
      if (body.trim()) write(body.trim(), 12, font, 6);
      for (const f of files) { const img = await embedImage(doc, f); const p = doc.addPage([595, 842]); const s = Math.min(483 / img.width, 730 / img.height); p.drawImage(img, { x: (595 - img.width * s) / 2, y: (842 - img.height * s) / 2, width: img.width * s, height: img.height * s }); }
      addResult(`${base(title.trim() || 'document')}.pdf`, new Blob([await doc.save() as BlobPart], { type: 'application/pdf' }));
      setStatus('Done — your PDF is ready to download.');
    } else if (path === '/sign-pdf') {
      const doc = await PDFDocument.load(await files[0].arrayBuffer()); const total = doc.getPageCount();
      if (sigPage < 1 || sigPage > total) throw new Error(`Choose a page between 1 and ${total}.`);
      let sigBlob: Blob;
      if (hasSig && sigRef.current) sigBlob = await canvasBlob(sigRef.current, 'image/png');
      else if (sigName.trim()) { const c = document.createElement('canvas'); c.width = 600; c.height = 180; const ctx = c.getContext('2d')!; ctx.font = 'italic 72px "Segoe Script", "Brush Script MT", cursive'; ctx.fillStyle = '#1e3a8a'; ctx.fillText(sigName.trim(), 16, 112); sigBlob = await canvasBlob(c, 'image/png'); }
      else throw new Error('Draw your signature in the box, or type your name.');
      const img = await doc.embedPng(await sigBlob.arrayBuffer());
      const page = doc.getPage(sigPage - 1); const { width: pw, height: ph } = page.getSize();
      const w = sigSize, h = w * (img.height / img.width);
      const x = sigPos.endsWith('left') ? 48 : sigPos.endsWith('center') ? (pw - w) / 2 : pw - w - 48;
      const y = sigPos.startsWith('top') ? ph - h - 48 : 48;
      page.drawImage(img, { x, y, width: w, height: h });
      addResult(`${base(files[0].name)}-signed.pdf`, new Blob([await doc.save() as BlobPart], { type: 'application/pdf' }));
      setStatus(`Done — signature placed on page ${sigPage} of ${total}.`);
    } else if (path === '/compress-pdf') {
      const before = files[0].size;
      if (compressMode === 'light') {
        const src = await PDFDocument.load(await files[0].arrayBuffer()); const out = await PDFDocument.create();
        const pages = await out.copyPages(src, src.getPageIndices()); pages.forEach((p: any) => out.addPage(p));
        out.setTitle(''); out.setAuthor(''); out.setSubject(''); out.setKeywords([]); out.setProducer('ShrinkPic'); out.setCreator('ShrinkPic');
        const blob = new Blob([await out.save({ useObjectStreams: true }) as BlobPart], { type: 'application/pdf' });
        addResult(`${base(files[0].name)}-optimised.pdf`, blob);
        setStatus(`Done — ${fmt(before)} → ${fmt(blob.size)} (${blob.size < before ? Math.round((1 - blob.size / before) * 100) + '% smaller' : 'no saving; this PDF was already optimised — try Strong mode'}). Text stays selectable.`);
      } else {
        const pdfjs = await pdfJs(); const src = await pdfjs.getDocument({ data: await files[0].arrayBuffer() }).promise;
        const out = await PDFDocument.create();
        for (let i = 1; i <= src.numPages; i++) {
          const pg = await src.getPage(i); const vp1 = pg.getViewport({ scale: 1 }); const vp = pg.getViewport({ scale: 1.6 });
          const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
          await pg.render({ canvasContext: c.getContext('2d'), viewport: vp, canvas: c }).promise;
          const jpg = await canvasBlob(c, 'image/jpeg', quality / 100); const img = await out.embedJpg(await jpg.arrayBuffer());
          const page = out.addPage([vp1.width, vp1.height]); page.drawImage(img, { x: 0, y: 0, width: vp1.width, height: vp1.height });
          setProgress(Math.round((i / src.numPages) * 100));
        }
        const blob = new Blob([await out.save({ useObjectStreams: true }) as BlobPart], { type: 'application/pdf' });
        addResult(`${base(files[0].name)}-compressed.pdf`, blob);
        setStatus(`Done — ${fmt(before)} → ${fmt(blob.size)} (${blob.size < before ? Math.round((1 - blob.size / before) * 100) + '% smaller' : 'larger than the original — try a lower quality'}). Note: pages become images, so text is no longer selectable.`);
      }
    } else if (path === '/pdf-to-jpg') {
      const pdfjs = await pdfJs(); const src = await pdfjs.getDocument({ data: await files[0].arrayBuffer() }).promise;
      const items: { name: string; blob: Blob }[] = [];
      for (let i = 1; i <= src.numPages; i++) {
        const pg = await src.getPage(i); const vp = pg.getViewport({ scale: 2 });
        const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
        const ctx = c.getContext('2d')!; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
        await pg.render({ canvasContext: ctx, viewport: vp, canvas: c }).promise;
        const blob = await canvasBlob(c, format === 'png' ? 'image/png' : 'image/jpeg', quality / 100);
        items.push({ name: `${base(files[0].name)}-page-${i}.${format}`, blob }); setProgress(Math.round((i / src.numPages) * 100));
      }
      items.forEach(i => addResult(i.name, i.blob));
      if (items.length > 1) await zipResults(items, `${base(files[0].name)}-images.zip`);
      setStatus(`Done — converted ${items.length} page${items.length === 1 ? '' : 's'} to ${format.toUpperCase()}.`);
    }
  }

  async function runImages() {
    for (let i = 0; i < files.length; i++) {
      const bmp = await imageBitmap(files[i]); let w = bmp.width, h = bmp.height;
      if (path === '/image-resizer') {
        if (resizeMode === 'percent') { w = Math.max(1, Math.round(w * percent / 100)); h = Math.max(1, Math.round(h * percent / 100)); }
        else { const tw = parseInt(width) || 0, th = parseInt(height) || 0; if (!tw && !th) throw new Error('Enter a width, a height, or both.'); if (tw && th) { w = tw; h = th; } else if (tw) { h = Math.round(h * tw / w); w = tw; } else { w = Math.round(w * th / h); h = th; } }
      }
      const c = document.createElement('canvas'); c.width = w; c.height = h; const ctx = c.getContext('2d')!;
      const outFmt = path === '/image-converter' ? format : (files[i].type === 'image/png' ? 'png' : files[i].type === 'image/webp' ? 'webp' : 'jpg');
      if (outFmt === 'jpg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); }
      ctx.drawImage(bmp, 0, 0, w, h);
      const blob = await canvasBlob(c, outFmt === 'png' ? 'image/png' : outFmt === 'webp' ? 'image/webp' : 'image/jpeg', quality / 100);
      addResult(`${base(files[i].name)}${path === '/image-resizer' ? `-${w}x${h}` : ''}.${outFmt}`, blob);
      setProgress(Math.round(((i + 1) / files.length) * 100));
    }
    setStatus(`Done — processed ${files.length} image${files.length === 1 ? '' : 's'}.`);
  }

  async function runVideo() {
    const video = videoRef.current; if (!video || !files[0]) throw new Error('Choose a video first.');
    if (path === '/extract-thumbnail') {
      video.currentTime = Math.min(thumbTime, Math.max(0, video.duration - 0.05));
      await new Promise<void>(r => { video.onseeked = () => r(); });
      const c = document.createElement('canvas'); c.width = video.videoWidth; c.height = video.videoHeight;
      c.getContext('2d')!.drawImage(video, 0, 0);
      addResult(`${base(files[0].name)}-thumbnail.jpg`, await canvasBlob(c, 'image/jpeg', 0.92));
      setStatus(`Done — saved the frame at ${thumbTime.toFixed(1)}s (${c.width}×${c.height}).`); return;
    }
    // video compressor: canvas + MediaRecorder, realtime on-device re-encode
    cancelRef.current = false;
    const scale = Math.min(1, resolution / (video.videoHeight || resolution));
    const w = Math.max(2, Math.round(video.videoWidth * scale / 2) * 2), h = Math.max(2, Math.round(video.videoHeight * scale / 2) * 2);
    const c = document.createElement('canvas'); c.width = w; c.height = h; const ctx = c.getContext('2d')!;
    const stream = c.captureStream(30);
    try { const vs = (video as any).captureStream ? (video as any).captureStream() : null; vs?.getAudioTracks().forEach((t: MediaStreamTrack) => stream.addTrack(t)); } catch { /* video-only output */ }
    const mimes = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    const mime = mimes.find(m => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m));
    if (!mime) throw new Error('This browser cannot re-encode video (MediaRecorder is unavailable). Try Chrome or Edge.');
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: bitrate * 1000, audioBitsPerSecond: 128000 });
    const chunks: Blob[] = []; rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    const stopped = new Promise<void>(r => { rec.onstop = () => r(); });
    video.currentTime = 0; video.volume = 0.001; setStatus(`Compressing to ${w}×${h}… this plays through in real time on your device — keep this tab open.`);
    rec.start(500); await video.play();
    await new Promise<void>(res => { const tick = () => { ctx.drawImage(video, 0, 0, w, h); if (video.duration) setProgress(Math.min(100, Math.round(video.currentTime / video.duration * 100))); if (!video.ended && !cancelRef.current) requestAnimationFrame(tick); else res(); }; tick(); });
    video.pause(); rec.stop(); await stopped;
    if (cancelRef.current) { setStatus('Cancelled — no file was created.'); return; }
    const ext = mime.includes('mp4') ? 'mp4' : 'webm';
    const blob = new Blob(chunks, { type: mime.split(';')[0] });
    addResult(`${base(files[0].name)}-${h}p.${ext}`, blob);
    setStatus(`Done — ${fmt(files[0].size)} → ${fmt(blob.size)} (${blob.size < files[0].size ? Math.round((1 - blob.size / files[0].size) * 100) + '% smaller' : 'larger than the original — try a lower resolution or bitrate'}), output ${ext.toUpperCase()} ${w}×${h}.`);
  }

  async function run() {
    if (path !== '/pdf-maker' && !files.length) { setStatus('Choose a file first, or try a sample.'); return; }
    if (path === '/merge-pdf' && files.length < 2) { setStatus('Add at least two PDFs to merge.'); return; }
    setBusy(true); setResults([]); setProgress(0); setStatus('Working locally in your browser…');
    try { if (tool.cat === 'PDF') await runPdf(); else if (tool.cat === 'Video') await runVideo(); else await runImages(); }
    catch (e) { setStatus(e instanceof Error ? e.message : 'Something went wrong. The file may be protected or unsupported.'); }
    setBusy(false); setProgress(-1);
  }

  const sigPoint = (e: React.PointerEvent) => { const c = sigRef.current!; const r = c.getBoundingClientRect(); return { x: (e.clientX - r.left) * c.width / r.width, y: (e.clientY - r.top) * c.height / r.height }; };
  const needsFile = path !== '/pdf-maker';
  return <div className="mx-auto max-w-4xl px-4 py-10 sm:py-14">
    <p className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-1.5 text-sm font-bold text-emerald-800"><ShieldCheck size={16} /> 100% private — files never leave your device</p>
    <h1 className="mt-4 text-4xl font-black tracking-tight text-slate-950 sm:text-5xl">{tool.name}</h1>
    <p className="mt-3 max-w-2xl text-lg leading-8 text-slate-600">{tool.desc} Free, no sign-up, no watermark — everything is processed locally in your browser.</p>
    {path === '/video-compressor' && <p className="mt-3 max-w-2xl rounded-2xl bg-amber-50 p-4 text-sm leading-6 text-amber-900"><strong>Honest note:</strong> compression happens on your device in real time (a 1-minute video takes about 1 minute), so large files may be slow. Output is MP4 if your browser supports recording it, otherwise WebM — WhatsApp and most players accept WebM, and 720p at ~1200 kbps is a good WhatsApp setting.</p>}
    {path === '/compress-pdf' && <p className="mt-3 max-w-2xl rounded-2xl bg-amber-50 p-4 text-sm leading-6 text-amber-900"><strong>Honest note:</strong> “Light” re-saves and optimises the PDF structure and strips metadata — text stays selectable, but already-optimised PDFs may barely shrink. “Strong” re-renders each page as a JPEG image, which usually shrinks scanned PDFs a lot, but text is no longer selectable.</p>}
    <div className="mt-8 rounded-[2rem] border border-emerald-100 bg-white p-5 shadow-xl shadow-emerald-900/5 sm:p-8">
      {needsFile && <div onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={e => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files); }}
        className={`rounded-3xl border-2 border-dashed p-8 text-center transition ${drag ? 'border-emerald-500 bg-emerald-50' : 'border-emerald-200 bg-emerald-50/40'}`}>
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-700 text-white">{tool.cat === 'PDF' ? <FileText size={26} /> : tool.cat === 'Video' ? <Film size={26} /> : <ImageIcon size={26} />}</span>
        <h2 className="mt-4 text-xl font-extrabold text-slate-900">Drop {tool.multi ? 'files' : 'a file'} here</h2>
        <p className="mt-1 text-sm text-slate-600">Processed locally; nothing is uploaded.</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <button onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-2 rounded-full bg-emerald-700 px-6 py-3 font-bold text-white hover:bg-emerald-800"><Upload size={18} /> Select {tool.multi ? 'files' : 'file'}</button>
          <button onClick={sample} disabled={busy} className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-6 py-3 font-bold text-emerald-800 hover:border-emerald-400 disabled:opacity-50"><Sparkles size={18} /> Try a sample</button>
        </div>
        <input ref={fileRef} type="file" accept={tool.accept} multiple={tool.multi} className="hidden" aria-label={`Select ${tool.name} file`} onChange={e => { if (e.target.files) pick(e.target.files); e.target.value = ''; }} />
      </div>}
      {files.length > 0 && <ul className="mt-5 space-y-2">{files.map((f, i) => <li key={i} className="flex items-center gap-3 rounded-2xl bg-slate-50 px-4 py-3 text-sm">
        <span className="min-w-0 flex-1 truncate font-semibold text-slate-800">{i + 1}. {f.name}</span><span className="text-slate-500">{fmt(f.size)}</span>
        {path === '/merge-pdf' && <><button aria-label="Move up" onClick={() => move(i, -1)} className="rounded-lg p-1.5 hover:bg-white"><ArrowUp size={16} /></button><button aria-label="Move down" onClick={() => move(i, 1)} className="rounded-lg p-1.5 hover:bg-white"><ArrowDown size={16} /></button></>}
        <button aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, j) => j !== i))} className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-red-600"><Trash2 size={16} /></button></li>)}</ul>}
      {tool.cat === 'Video' && files[0] && <video ref={videoRef} src={videoUrl} controls playsInline className="mt-5 max-h-80 w-full rounded-3xl bg-black" onLoadedMetadata={e => { const d = Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0; setDuration(d); setThumbTime(Math.min(1, (d || 2) / 2)); }} />}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {path === '/split-pdf' && <><Field label="Split mode"><select className={inputCls} value={splitMode} onChange={e => setSplitMode(e.target.value)}><option value="range">Extract page ranges</option><option value="every">Every page as its own PDF</option></select></Field>
          {splitMode === 'range' && <Field label="Pages (e.g. 1-3, 5)"><input className={inputCls} value={range} onChange={e => setRange(e.target.value)} /></Field>}</>}
        {path === '/jpg-to-pdf' && <><Field label="Page size"><select className={inputCls} value={pageSize} onChange={e => setPageSize(e.target.value)}><option value="a4">A4</option><option value="letter">US Letter</option><option value="a5">A5</option><option value="fit">Fit image</option></select></Field>
          <Field label="Orientation"><select className={inputCls} value={orientation} onChange={e => setOrientation(e.target.value)}><option value="auto">Auto</option><option value="portrait">Portrait</option><option value="landscape">Landscape</option></select></Field>
          <Field label="Margin (points)"><input type="number" min={0} max={144} className={inputCls} value={margin} onChange={e => setMargin(Math.max(0, +e.target.value || 0))} /></Field></>}
        {path === '/pdf-to-jpg' && <><Field label="Image format"><select className={inputCls} value={format} onChange={e => setFormat(e.target.value)}><option value="jpg">JPG</option><option value="png">PNG</option></select></Field>
          <Field label={`JPG quality ${quality}%`}><input type="range" min={40} max={100} value={quality} onChange={e => setQuality(+e.target.value)} className="w-full accent-emerald-700" /></Field></>}
        {path === '/compress-pdf' && <><Field label="Mode"><select className={inputCls} value={compressMode} onChange={e => setCompressMode(e.target.value)}><option value="strong">Strong — re-render pages as images</option><option value="light">Light — optimise structure only</option></select></Field>
          {compressMode === 'strong' && <Field label={`Image quality ${quality}%`}><input type="range" min={30} max={95} value={quality} onChange={e => setQuality(+e.target.value)} className="w-full accent-emerald-700" /></Field>}</>}
        {path === '/image-converter' && <><Field label="Convert to"><select className={inputCls} value={format} onChange={e => setFormat(e.target.value)}><option value="jpg">JPG</option><option value="png">PNG</option><option value="webp">WebP</option></select></Field>
          <Field label={`Quality ${quality}%`}><input type="range" min={40} max={100} value={quality} onChange={e => setQuality(+e.target.value)} className="w-full accent-emerald-700" /></Field></>}
        {path === '/image-resizer' && <><Field label="Resize by"><select className={inputCls} value={resizeMode} onChange={e => setResizeMode(e.target.value)}><option value="percent">Percentage</option><option value="pixels">Exact pixels</option></select></Field>
          {resizeMode === 'percent' ? <Field label={`Scale ${percent}%`}><input type="range" min={5} max={200} value={percent} onChange={e => setPercent(+e.target.value)} className="w-full accent-emerald-700" /></Field>
            : <><Field label="Width (px)"><input type="number" min={1} className={inputCls} value={width} onChange={e => setWidth(e.target.value)} placeholder="e.g. 1200" /></Field><Field label="Height (px, optional)"><input type="number" min={1} className={inputCls} value={height} onChange={e => setHeight(e.target.value)} placeholder="auto" /></Field></>}</>}
        {path === '/video-compressor' && <><Field label="Resolution"><select className={inputCls} value={resolution} onChange={e => setResolution(+e.target.value)}><option value={1080}>1080p Full HD</option><option value={720}>720p HD (WhatsApp friendly)</option><option value={480}>480p</option><option value={360}>360p smallest</option></select></Field>
          <Field label="Video bitrate"><select className={inputCls} value={bitrate} onChange={e => setBitrate(+e.target.value)}><option value={2500}>2500 kbps — high quality</option><option value={1200}>1200 kbps — balanced</option><option value={700}>700 kbps — small</option><option value={400}>400 kbps — tiny</option></select></Field></>}
        {path === '/extract-thumbnail' && <Field label={`Frame at ${thumbTime.toFixed(1)}s${duration ? ` of ${duration.toFixed(1)}s` : ''}`}><input type="range" min={0} max={Math.max(0.1, duration)} step={0.1} value={thumbTime} onChange={e => { const v = +e.target.value; setThumbTime(v); if (videoRef.current) videoRef.current.currentTime = v; }} className="w-full accent-emerald-700" /></Field>}
        {path === '/sign-pdf' && <><Field label="Page number"><input type="number" min={1} className={inputCls} value={sigPage} onChange={e => setSigPage(Math.max(1, +e.target.value || 1))} /></Field>
          <Field label="Position"><select className={inputCls} value={sigPos} onChange={e => setSigPos(e.target.value)}><option value="bottom-right">Bottom right</option><option value="bottom-left">Bottom left</option><option value="bottom-center">Bottom center</option><option value="top-right">Top right</option><option value="top-left">Top left</option></select></Field>
          <Field label={`Signature width ${sigSize}pt`}><input type="range" min={80} max={280} value={sigSize} onChange={e => setSigSize(+e.target.value)} className="w-full accent-emerald-700" /></Field></>}
      </div>
      {path === '/sign-pdf' && <div className="mt-5">
        <span className={labelCls}><PenLine size={13} className="mr-1 inline" /> Draw your signature</span>
        <canvas ref={sigRef} width={640} height={200} className="h-40 w-full touch-none rounded-2xl border-2 border-dashed border-slate-300 bg-white"
          onPointerDown={e => { drawing.current = true; const c = sigRef.current!; const ctx = c.getContext('2d')!; ctx.strokeStyle = '#1e3a8a'; ctx.lineWidth = 3; ctx.lineCap = 'round'; const p = sigPoint(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); }}
          onPointerMove={e => { if (!drawing.current) return; const ctx = sigRef.current!.getContext('2d')!; const p = sigPoint(e); ctx.lineTo(p.x, p.y); ctx.stroke(); setHasSig(true); }}
          onPointerUp={() => { drawing.current = false; }} onPointerLeave={() => { drawing.current = false; }} />
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label="…or type your name instead"><input className={inputCls} value={sigName} onChange={e => setSigName(e.target.value)} placeholder="Your name" /></Field>
          <button onClick={() => { const c = sigRef.current; if (c) c.getContext('2d')!.clearRect(0, 0, c.width, c.height); setHasSig(false); }} className="self-end rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 hover:border-slate-400">Clear drawing</button>
        </div></div>}
      {path === '/pdf-maker' && <div className="space-y-4">
        <Field label="Document title"><input className={inputCls} value={title} onChange={e => setTitle(e.target.value)} /></Field>
        <Field label="Text"><textarea className={`${inputCls} min-h-44`} value={body} onChange={e => setBody(e.target.value)} placeholder="Write or paste your text here. Blank lines start new paragraphs." /></Field>
        <div><span className={labelCls}>Optional images (each becomes a page)</span>
          <div className="flex flex-wrap gap-3"><button onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-2 rounded-full border border-emerald-200 px-5 py-2.5 font-bold text-emerald-800 hover:border-emerald-400"><Upload size={16} /> Add images</button>
          <button onClick={sample} disabled={busy} className="inline-flex items-center gap-2 rounded-full border border-emerald-200 px-5 py-2.5 font-bold text-emerald-800 hover:border-emerald-400 disabled:opacity-50"><Sparkles size={16} /> Try a sample image</button></div>
          <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" aria-label="Add images to PDF" onChange={e => { if (e.target.files) pick(e.target.files); e.target.value = ''; }} /></div>
      </div>}
      {progress >= 0 && <div className="mt-6"><div className="h-3 overflow-hidden rounded-full bg-emerald-100"><div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${progress}%` }} /></div><p className="mt-1 text-sm font-semibold text-emerald-800">{progress}%</p></div>}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button onClick={run} disabled={busy} className="inline-flex items-center gap-2 rounded-full bg-emerald-700 px-7 py-3.5 font-bold text-white shadow-lg shadow-emerald-700/20 hover:bg-emerald-800 disabled:opacity-60">{busy ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />} {tool.cta}</button>
        {busy && path === '/video-compressor' && <button onClick={() => { cancelRef.current = true; }} className="inline-flex items-center gap-1 rounded-full border border-red-200 px-5 py-3 font-bold text-red-700"><X size={16} /> Cancel</button>}
        {status && <p role="status" className="min-w-0 flex-1 text-sm font-semibold leading-6 text-slate-700">{status}</p>}
      </div>
      {results.length > 0 && <ul className="mt-6 space-y-2">{results.map((r, i) => <li key={i} className="flex items-center gap-3 rounded-2xl bg-emerald-50 px-4 py-3">
        <span className="min-w-0 flex-1 truncate text-sm font-bold text-slate-800">{r.name}</span><span className="text-sm text-slate-500">{fmt(r.size)}</span>
        <a href={r.url} download={r.name} className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800"><Download size={15} /> Download</a></li>)}</ul>}
    </div>
    <section className="mt-12 grid gap-4 sm:grid-cols-3">
      {[['1. Add your file', 'Drop it above or try the built-in sample. It is read into memory only.'], ['2. Choose options', 'Pick the settings that fit your goal — defaults are sensible for most people.'], ['3. Download', 'Your finished file is created on this device and saved straight to your downloads.']].map(([h, p]) => <div key={h} className="rounded-3xl border border-emerald-100 bg-white p-6"><h2 className="font-extrabold text-slate-900">{h}</h2><p className="mt-1 text-sm leading-6 text-slate-600">{p}</p></div>)}
    </section>
    <section className="mt-10">
      <h2 className="text-2xl font-black text-slate-950">More free tools</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{TOOLS.filter(t => t.path !== path).slice(0, 6).map(t => <ToolCard key={t.path} t={t} />)}</div>
    </section>
  </div>;
}
