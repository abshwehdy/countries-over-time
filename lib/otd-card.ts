import { SITE } from '@/site.config';
/**
 * "On this day" social images, drawn in the browser on a <canvas>.
 *
 * Drawn on the visitor's device rather than the server so that Arabic text is shaped and
 * joined properly (the server's image renderer cannot) and so it costs the Worker nothing.
 * Uses the fonts the site already loads.
 */

export type OtdItem = {
  year: number;
  ago: string;          // "113 years ago" / "قبل 113 سنة"
  title: string;
  summary: string | null;
  status: 'verified' | 'needs_review';
  href: string;         // absolute URL of the entry
};
export type OtdCardInput = {
  lang: 'en' | 'ar';
  format: 'story' | 'post';
  day: number;
  month: string;        // "December" / "ديسمبر"
  items: OtdItem[];     // story shows the first (pass the one to share); post up to three
  labels: { eyebrow: string; siteName: string; referenced: string; review: string };
};

const SIZE = { story: [1080, 1920], post: [1080, 1350] } as const;
const C = { bg: '#FBF8F3', ink: '#1A1C1E', soft: '#46494E', mute: '#72767C', ox: '#9B2C2C', rule: '#E2DED6', okBg: '#E4EFE8', ok: '#1E5A44', revBg: '#F1EDD9', rev: '#5E5220' };
const AR = /[؀-ۿ]/;
const SERIF_EN = '"Newsreader Variable", Georgia, serif';
const SERIF_AR = '"Noto Naskh Arabic Variable", "IBM Plex Sans Arabic", serif';
const SANS_EN = '"IBM Plex Sans", system-ui, sans-serif';
const SANS_AR = '"IBM Plex Sans Arabic", "IBM Plex Sans", system-ui, sans-serif';
const serif = (s: string) => (AR.test(s) ? SERIF_AR : SERIF_EN);
const sans = (s: string) => (AR.test(s) ? SANS_AR : SANS_EN);

async function fontsReady(sample: string) {
  if (typeof document === 'undefined' || !document.fonts) return;
  const loads = [`500 40px ${SERIF_EN}`, `400 40px ${SANS_EN}`, `500 40px ${SANS_EN}`, `500 40px ${SERIF_AR}`, `400 40px ${SANS_AR}`, `500 40px ${SANS_AR}`]
    .map((f) => document.fonts.load(f, sample).catch(() => []));
  await Promise.all(loads);
}

/** Splits text into lines that fit `max` px; the last allowed line ends with an ellipsis if cut. */
function wrap(ctx: CanvasRenderingContext2D, text: string, max: number, maxLines: number) {
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  const lines: string[] = [];
  let line = '';
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width <= max || !line) { line = test; continue; }
    lines.push(line);
    line = words[i];
    if (lines.length === maxLines) { line = ''; break; }
  }
  if (line) lines.push(line);
  const all = words.join(' ');
  if (lines.length > maxLines || lines.join(' ').length < all.length) {
    const kept = lines.slice(0, maxLines);
    let last = kept[maxLines - 1] ?? '';
    while (last && ctx.measureText(`${last}…`).width > max) last = last.replace(/\s*\S+$/, '');
    kept[maxLines - 1] = `${last}…`;
    return kept;
  }
  return lines;
}

/** Biggest font size (stepping down) at which `text` fits in `maxLines`. */
function fit(ctx: CanvasRenderingContext2D, text: string, family: string, weight: number, sizes: number[], max: number, maxLines: number) {
  for (const s of sizes) {
    ctx.font = `${weight} ${s}px ${family}`;
    const l = wrap(ctx, text, max, 99);
    if (l.length <= maxLines) return { size: s, lines: l };
  }
  const s = sizes[sizes.length - 1];
  ctx.font = `${weight} ${s}px ${family}`;
  return { size: s, lines: wrap(ctx, text, max, maxLines) };
}

const LOGO_FRAME = 'M12 10C22 7 42 7 52 11C56 22 57 42 52 52C42 57 22 56 12 52C7 42 8 22 12 10Z';
const LOGO_SPIRAL = 'M32 14C43 14 50 22 50 32C50 43 41 50 31 50C21 50 15 42 15 33C15 24 22 19 30 19C37 19 42 24 42 31C42 37 37 41 31 41C26 41 23 37 23 32';
function logo(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 64, size / 64);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.globalAlpha = 0.35; ctx.strokeStyle = '#C86D51'; ctx.lineWidth = 2; ctx.stroke(new Path2D(LOGO_FRAME));
  ctx.globalAlpha = 1; ctx.lineWidth = 2.5; ctx.stroke(new Path2D(LOGO_SPIRAL));
  for (const [cx, cy, r, f] of [[32, 14, 2.5, '#1F1D1B'], [48, 39, 2.5, '#1F1D1B'], [17, 40, 2.5, '#1F1D1B'], [31, 19, 2, '#D99B52'], [31, 32, 3.5, '#C86D51']] as const) {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = f; ctx.fill();
  }
  ctx.restore();
}

export async function renderOtdCard(input: OtdCardInput): Promise<Blob> {
  const { lang, format, items, labels } = input;
  const [W, H] = SIZE[format];
  const rtl = lang === 'ar';
  await fontsReady(`${labels.siteName} ${items.map((i) => i.title).join(' ')} ${input.month} 0123456789`);

  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const PAD = 96;
  const inner = W - PAD * 2;
  // Positions are written for left-to-right; in Arabic everything is mirrored.
  const X = (x: number) => (rtl ? W - x : x);
  const text = (s: string, x: number, y: number, font: string, color: string, opts: { spacing?: number } = {}) => {
    ctx.font = font; ctx.fillStyle = color;
    ctx.direction = AR.test(s) ? 'rtl' : 'ltr';
    ctx.textAlign = rtl ? 'right' : 'left';
    (ctx as any).letterSpacing = !rtl && opts.spacing ? `${opts.spacing}px` : '0px';
    ctx.fillText(s, X(x), y);
    (ctx as any).letterSpacing = '0px';
    ctx.font = font;
    return ctx.measureText(s).width;
  };

  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = C.ox; ctx.fillRect(0, 0, W, 16);

  const eyebrow = rtl ? labels.eyebrow : labels.eyebrow.toUpperCase();
  const first = items[0];

  // Footer: logo, site name, address.
  const footY = format === 'story' ? H - 300 : H - 110;
  ctx.fillStyle = C.rule; ctx.fillRect(PAD, footY - 46, inner, 2);
  logo(ctx, rtl ? W - PAD - 64 : PAD, footY - 18, 64);
  text(labels.siteName, PAD + 80, footY + 30, `500 44px ${serif(labels.siteName)}`, C.ink);
  ctx.font = `400 30px ${SANS_EN}`; ctx.fillStyle = C.mute; ctx.direction = 'ltr';
  ctx.textAlign = rtl ? 'left' : 'right';
  ctx.fillText(SITE.domain, rtl ? PAD : W - PAD, footY + 28);

  const badge = (item: OtdItem, y: number) => {
    const label = item.status === 'verified' ? labels.referenced : labels.review;
    const font = `500 28px ${sans(label)}`;
    ctx.font = font;
    const w = ctx.measureText(label).width + 44;
    const bx = rtl ? W - PAD - w : PAD;
    ctx.fillStyle = item.status === 'verified' ? C.okBg : C.revBg;
    ctx.beginPath(); (ctx as any).roundRect ? (ctx as any).roundRect(bx, y - 36, w, 52, 26) : ctx.rect(bx, y - 36, w, 52); ctx.fill();
    ctx.fillStyle = item.status === 'verified' ? C.ok : C.rev;
    ctx.direction = AR.test(label) ? 'rtl' : 'ltr'; ctx.textAlign = 'center';
    ctx.fillText(label, bx + w / 2, y);
  };

  if (format === 'story') {
    // Instagram covers roughly the top and bottom 250 px of a story with its own controls.
    let y = 330;
    text(eyebrow, PAD, y, `500 34px ${sans(eyebrow)}`, C.mute, { spacing: 6 });
    y += 210;
    text(String(input.day), PAD, y, `500 220px ${SERIF_EN}`, C.ink);
    y += 120;
    text(input.month, PAD, y, `500 104px ${serif(input.month)}`, C.ink);
    y += 150;
    const yw = text(String(first.year), PAD, y, `500 96px ${SERIF_EN}`, C.ox);
    text(first.ago, PAD + yw + 28, y, `400 36px ${sans(first.ago)}`, C.mute);
    y += 40;
    ctx.fillStyle = C.rule; ctx.fillRect(PAD, y, 120, 4);
    y += 30;
    const tf = serif(first.title);
    const t = fit(ctx, first.title, tf, 500, [80, 72, 64, 58, 52], inner, 4);
    for (const l of t.lines) { y += t.size * 1.18; text(l, PAD, y, `500 ${t.size}px ${tf}`, C.ink); }
    if (first.summary) {
      y += 30;
      const sf = sans(first.summary);
      ctx.font = `400 38px ${sf}`;
      const room = Math.max(1, Math.min(6, Math.floor((footY - 150 - y) / 56)));
      for (const l of wrap(ctx, first.summary, inner, room)) { y += 56; text(l, PAD, y, `400 38px ${sf}`, C.soft); }
    }
    badge(first, Math.min(y + 100, footY - 90));
  } else {
    let y = 150;
    const head = rtl ? `${labels.eyebrow} · ${input.day} ${input.month}` : `${eyebrow} · ${input.day} ${input.month.toUpperCase()}`;
    text(head, PAD, y, `500 32px ${sans(head)}`, C.mute, { spacing: 5 });
    const list = items.slice(0, 3);
    if (list.length === 1) {
      y += 190;
      const yw = text(String(first.year), PAD, y, `500 150px ${SERIF_EN}`, C.ox);
      text(first.ago, PAD + yw + 28, y, `400 34px ${sans(first.ago)}`, C.mute);
      y += 30;
      const tf = serif(first.title);
      const t = fit(ctx, first.title, tf, 500, [72, 64, 58, 52, 46], inner, 4);
      for (const l of t.lines) { y += t.size * 1.18; text(l, PAD, y, `500 ${t.size}px ${tf}`, C.ink); }
      if (first.summary) {
        y += 24;
        const sf = sans(first.summary);
        ctx.font = `400 34px ${sf}`;
        const room = Math.max(1, Math.min(5, Math.floor((footY - 140 - y) / 50)));
        for (const l of wrap(ctx, first.summary, inner, room)) { y += 50; text(l, PAD, y, `400 34px ${sf}`, C.soft); }
      }
      badge(first, Math.min(y + 90, footY - 90));
    } else {
      y += 40;
      const gap = (footY - 90 - y) / list.length;
      list.forEach((it, i) => {
        let yy = y + gap * i + 80;
        if (i > 0) { ctx.fillStyle = C.rule; ctx.fillRect(PAD, y + gap * i, inner, 2); }
        const yw = text(String(it.year), PAD, yy, `500 72px ${SERIF_EN}`, C.ox);
        text(it.ago, PAD + yw + 22, yy, `400 28px ${sans(it.ago)}`, C.mute);
        const tf = serif(it.title);
        const t = fit(ctx, it.title, tf, 500, [52, 46, 42], inner, list.length === 2 ? 3 : 2);
        for (const l of t.lines) { yy += t.size * 1.2; text(l, PAD, yy, `500 ${t.size}px ${tf}`, C.ink); }
      });
    }
  }

  return await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('Could not draw the image.'))), 'image/png'));
}

export function otdFileName(input: Pick<OtdCardInput, 'format' | 'lang' | 'day' | 'items'>, monthNumber: number) {
  // A story shows one event, so its year goes in the name (a day can have several stories).
  const year = input.format === 'story' && input.items[0] ? `-${input.items[0].year}` : '';
  return `${SITE.fileSlug}-${String(monthNumber).padStart(2, '0')}-${String(input.day).padStart(2, '0')}-${input.format}${year}${input.lang === 'ar' ? '-ar' : ''}.png`;
}

/** Caption for the post, in the card's language. */
export function otdCaption(input: OtdCardInput, dateWithYear: (year: number) => string) {
  const ar = input.lang === 'ar';
  const lines = input.items.slice(0, 3).map((i) => `${dateWithYear(i.year)}: ${i.title}${i.summary && input.items.length === 1 ? `\n\n${i.summary}` : ''}\n${i.href}`);
  const head = ar ? `في مثل هذا اليوم، ${input.day} ${input.month}` : `On this day, ${input.day} ${input.month}`;
  const tags = SITE.hashtags[ar ? 'ar' : 'en'].join(' ');
  return `${head}\n\n${lines.join('\n\n')}\n\n${tags}`;
}
