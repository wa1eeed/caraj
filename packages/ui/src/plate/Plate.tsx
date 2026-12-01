'use client';
/**
 * Saudi licence plate — faithful port of design-source/Plate.dc.html
 * (authoritative visual reference; owner's spec in reference/plate-rendering.md,
 * CLAUDE.md §10). Vector SVG face + HTML-overlay Arial-Bold glyphs (#0E1013) with
 * embossed text-shadow. v1 supports standard/long formats; private/transport/truck;
 * palm-swords emblem (black/gold) or none. Renders identically at any width via viewBox.
 */
import { useId, useMemo } from 'react';
import { LATIN_TO_ARABIC, toLatinLetters, normalizePlateNumbers } from './letter-map';
import { PALM_SWORDS_PNG } from './emblem-data';

export type PlateType = 'private' | 'transport' | 'truck';
export type PlateFormat = 'standard' | 'long';
export type PlateEmblem = 'palm-swords-black' | 'palm-swords-gold' | 'none';

export interface PlateProps {
  /** Letters as Latin ("ZEA") or Arabic ("ز ع ا"); normalised to the plate table. */
  letters?: string;
  /** Digits, any numeral system (Arabic-Indic rows are derived automatically). */
  digits?: string;
  type?: PlateType;
  format?: PlateFormat;
  emblem?: PlateEmblem;
  /** Container width in px; height follows the viewBox aspect. */
  width?: number;
  className?: string;
  style?: React.CSSProperties;
}

const IND = '٠١٢٣٤٥٦٧٨٩';
const rd = (n: number) => Math.round(n * 10) / 10;

// Arial Bold metrics: [advance, ascent ink, descent ink] in em.
const AR: Record<string, [number, number, number]> = {
  ا: [0.22, 0.72, 0], ب: [0.86, 0.3, 0.2], ح: [0.64, 0.42, 0.34], د: [0.48, 0.45, 0],
  ر: [0.42, 0.24, 0.26], س: [1.0, 0.3, 0.26], ص: [1.06, 0.33, 0.26], ط: [0.8, 0.72, 0],
  ع: [0.56, 0.5, 0.32], ق: [0.74, 0.45, 0.3], ك: [0.86, 0.72, 0], ل: [0.6, 0.75, 0.26],
  م: [0.5, 0.3, 0.36], ن: [0.58, 0.42, 0.26], ه: [0.52, 0.44, 0], و: [0.48, 0.34, 0.26],
  ى: [0.76, 0.36, 0.26],
};
const LA: Record<string, number> = {
  A: 0.722, B: 0.722, J: 0.556, D: 0.722, R: 0.722, S: 0.667, X: 0.667, T: 0.611, E: 0.667,
  G: 0.778, K: 0.722, L: 0.611, Z: 0.611, N: 0.722, H: 0.722, U: 0.722, V: 0.667,
};

interface Cell { x: number; y: number; w: number; h: number; rx: number }
interface Mark { x: number; y: number; w: number; h: number }
interface Glyph { c: string; x: number; y: number; fs: number; ls: number }

interface PlateModel {
  W: number; H: number; vb: string; w: number; h: number;
  gid: string; frameR: number;
  face: Cell; strip: Cell; stripFill: string;
  cells: Cell[]; marks: Mark[]; glyphs: Glyph[];
  rootStyle: React.CSSProperties; glossStyle: React.CSSProperties;
  label: string; gold: boolean; sc: number;
}

function computePlate(props: PlateProps, uid: string): PlateModel {
  const type: PlateType = ['transport', 'truck'].includes(props.type as string)
    ? (props.type as PlateType)
    : 'private';
  const format: PlateFormat = props.format === 'long' ? 'long' : 'standard';
  const emblem: PlateEmblem = props.emblem ?? 'palm-swords-black';
  const commercial = type !== 'private';

  const letters = toLatinLetters(props.letters ?? 'ZEA');
  if (!letters.length) letters.push('A');
  const digits = normalizePlateNumbers(props.digits ?? '999').split('');
  if (!digits.length) digits.push('1');
  const show = (c: string) => (c === 'ه' ? 'هـ' : c);

  // geometry
  const g =
    format === 'standard'
      ? { W: 460, H: 230, cells: 'block' as const, center: 0, strip: 70, split: 0.57 }
      : { W: 930, H: 200, cells: commercial, center: 132, strip: 98, split: 0 };
  const { W, H } = g;
  const block = g.cells === 'block';
  const hasCells = g.cells === true; // long + commercial → separated cells
  const f = Math.round((W * (block ? 4.5 : 7)) / 930 * 10) / 10;
  const X0 = f, Y0 = f, X1 = W - f, Y1 = H - f;
  const gap = block ? H * 0.012 : 0;
  const dw = block ? gap : Math.max(3, f * 0.85);
  const sx = X1 - gap - g.strip;
  const mX1 = sx - dw;
  const cx = (X0 + mX1) / 2;
  let nums: [number, number];
  let lets: [number, number];
  if (g.center) {
    nums = [X0, cx - g.center / 2];
    lets = [cx + g.center / 2, mX1];
  } else if (block) {
    const sp = X0 + gap + (mX1 - X0 - gap) * g.split;
    nums = [X0 + gap, sp - gap / 2];
    lets = [sp + gap / 2, mX1];
  } else {
    nums = [X0, cx];
    lets = [cx, mX1];
  }
  const midY = (Y0 + Y1) / 2;
  const rows: [number, number][] = block
    ? [[Y0 + gap, midY - gap / 2], [midY + gap / 2, Y1 - gap]]
    : [[Y0, midY], [midY, Y1]];
  const rIn = block ? H * 0.05 : H * 0.035;

  const cells: Cell[] = [];
  const ink: Glyph[] = [];
  interface Item { c: string; m: [number, number, number] }
  interface Group { key: 'ar' | 'la'; items: Item[]; x0: number; A: number; cy: number; ch: number }
  const groups: Group[] = [];

  const place = (region: [number, number], row: [number, number], items: Item[], key: 'ar' | 'la') => {
    const n = items.length;
    const [a, b] = region;
    const [t, u] = row;
    if (block) {
      cells.push({ x: rd(a), y: rd(t), w: rd(b - a), h: rd(u - t), rx: rd(rIn) });
      const ip = (u - t) * 0.1;
      groups.push({ key, items, x0: a + ip, A: b - a - 2 * ip, cy: (t + u) / 2, ch: u - t });
      return;
    }
    const pad = (u - t) * (hasCells ? 0.085 : 0.06);
    const ch = u - t - 2 * pad;
    if (hasCells) {
      const cw = (b - a - pad * (n + 1)) / n;
      items.forEach((it, i) => {
        const x = a + pad + i * (cw + pad);
        cells.push({ x: rd(x), y: rd(t + pad), w: rd(cw), h: rd(ch), rx: rd(rIn * 0.6) });
        groups.push({ key, items: [it], x0: x + cw * 0.06, A: cw * 0.88, cy: t + pad + ch / 2, ch });
      });
      return;
    }
    groups.push({ key, items, x0: a + pad, A: b - a - 2 * pad, cy: t + pad + ch / 2, ch });
  };

  const arLetters = letters.map((l) => LATIN_TO_ARABIC[l]).reverse(); // right-to-left = Latin order
  place(nums, rows[0], digits.map((d) => ({ c: IND[+d], m: [0.556, 0.58, 0] })), 'ar');
  place(lets, rows[0], arLetters.map((c) => ({ c: show(c), m: AR[c] })), 'ar');
  place(nums, rows[1], digits.map((d) => ({ c: d, m: [0.556, 0.716, 0] })), 'la');
  place(lets, rows[1], letters.map((l) => ({ c: l, m: [LA[l], 0.716, 0] })), 'la');

  const K = 1.2; // Arabic size / Latin size for equal visual height
  const fit = (grp: Group) =>
    ((grp.A * 0.96) / grp.items.reduce((s, it) => s + it.m[0], 0)) * (grp.items.length > 1 ? 0.86 : 1);
  const chRow = groups[0].ch;
  let fsLa = (chRow * (block ? 0.6 : 0.7)) / 0.716;
  groups.forEach((grp) => {
    fsLa = Math.min(fsLa, grp.key === 'la' ? fit(grp) : fit(grp) / K);
  });
  const fsOf = { la: fsLa, ar: fsLa * K };
  const baseOf = { la: 0.358, ar: 0.29 };
  groups.forEach((grp) => {
    const fs = fsOf[grp.key];
    const ws = grp.items.map((it) => it.m[0] * fs);
    const gapW = (grp.A - ws.reduce((s, w) => s + w, 0)) / (grp.items.length + 1);
    let x = grp.x0 + gapW;
    grp.items.forEach((it, i) => {
      ink.push({ c: it.c, x: rd(x + ws[i] / 2), y: rd(grp.cy + baseOf[grp.key] * fs), fs: rd(fs), ls: 0 });
      x += ws[i] + gapW;
    });
  });

  // country block
  const sw = g.strip, SY0 = Y0 + gap, SY1 = Y1 - gap, sh = SY1 - SY0;
  const narrow = sw < sh * 0.45;
  const scx = sx + sw / 2;
  const marks: Mark[] = [];
  const AS = 736 / 768; // emblem art aspect
  if (narrow) {
    const ew = sw * 0.74, eh = ew / AS, ey = SY0 + sh * 0.05;
    marks.push({ x: rd(scx - ew / 2), y: rd(ey), w: rd(ew), h: rd(eh) });
    const fsA = sw * 0.2, yA = ey + eh + fsA * 1.15;
    ink.push({ c: 'السعودية', x: rd(scx), y: rd(yA), fs: rd(fsA), ls: 0 });
    const top = yA + fsA * 0.4, bot = SY1 - sh * 0.04, step = (bot - top) / 3;
    const fsK = Math.min((step * 0.8) / 0.716, sw * 0.46);
    ['K', 'S', 'A'].forEach((k, i) =>
      ink.push({ c: k, x: rd(scx), y: rd(top + step * (i + 0.5) + fsK * 0.358), fs: rd(fsK), ls: 0 }),
    );
  } else {
    const ew = sw * 0.56, eh = ew / AS, ey = SY0 + sh * 0.07;
    marks.push({ x: rd(scx - ew / 2), y: rd(ey), w: rd(ew), h: rd(eh) });
    const fsA = sw * 0.2;
    ink.push({ c: 'السعودية', x: rd(scx), y: rd(ey + eh + sh * 0.16), fs: rd(fsA), ls: 0 });
    const top = ey + eh + sh * 0.2, bot = SY1 - sh * 0.05, step = (bot - top) / 3;
    const fsK = Math.min((step * 0.8) / 0.716, sw * 0.3);
    ['K', 'S', 'A'].forEach((k, i) =>
      ink.push({ c: k, x: rd(scx), y: rd(top + step * (i + 0.5) + fsK * 0.358), fs: rd(fsK), ls: 0 }),
    );
  }
  if (g.center && emblem !== 'none') {
    let eh = (Y1 - Y0) * 0.8;
    let ew = eh * AS;
    if (ew > g.center * 0.86) {
      ew = g.center * 0.86;
      eh = ew / AS;
    }
    marks.push({ x: rd(cx - ew / 2), y: rd(midY - eh / 2), w: rd(ew), h: rd(eh) });
  }

  const face: Cell = hasCells
    ? { x: 0, y: 0, w: 0, h: 0, rx: 0 }
    : { x: X0, y: Y0, w: rd(mX1 - X0), h: rd(Y1 - Y0), rx: rd(rIn) };
  const strip: Cell = { x: rd(sx), y: rd(SY0), w: rd(sw), h: rd(sh), rx: rd(rIn) };
  const width = Math.max(80, Number(props.width ?? 160));
  const h = rd((width * H) / W);
  const sc = width / W;
  const gold = emblem === 'palm-swords-gold';
  const gid = `${uid}g`;
  const latinLabel = `${letters.join(' ')} ${digits.join('')}`;
  const typeAr = { private: 'خصوصي', transport: 'نقل خفيف', truck: 'شاحنة' }[type];

  return {
    W, H, vb: `0 0 ${W} ${H}`, w: width, h, gid, frameR: rd(H * 0.075),
    face, strip,
    stripFill: type === 'transport' ? '#3F8EDB' : type === 'truck' ? '#F2C230' : `url(#${gid})`,
    cells, marks, glyphs: ink, sc, gold,
    label: `لوحة ${typeAr} ${latinLabel}`,
    rootStyle: { position: 'relative', flexShrink: 0, width, height: h },
    glossStyle: {
      position: 'absolute', inset: 0, pointerEvents: 'none', borderRadius: rd(H * 0.075 * sc),
      background:
        'linear-gradient(118deg, rgba(255,255,255,0) 22%, rgba(255,255,255,0.28) 38%, rgba(255,255,255,0.06) 50%, rgba(255,255,255,0) 62%)',
      mixBlendMode: 'screen',
    },
  };
}

function glyphStyle(gl: Glyph, sc: number): React.CSSProperties {
  const px = gl.fs * sc;
  const o = Math.max(0.4, px * 0.035);
  return {
    position: 'absolute',
    left: rd(gl.x * sc),
    top: rd((gl.y - 0.8465 * gl.fs) * sc),
    transform: 'translateX(-50%)',
    fontFamily: "Arial, 'Arial Unicode MS', 'Helvetica Neue', Helvetica, sans-serif",
    fontWeight: 700,
    lineHeight: 1,
    whiteSpace: 'nowrap',
    fontSize: rd(px),
    letterSpacing: rd(gl.ls * sc),
    color: '#0E1013',
    textShadow: `${rd(-o * 0.6)}px ${rd(-o * 0.6)}px 0 rgba(255,255,255,0.9),${rd(o * 0.8)}px ${rd(o)}px ${rd(o * 1.6)}px rgba(10,13,18,0.32)`,
  };
}

function markStyle(m: Mark, sc: number, gold: boolean): React.CSSProperties {
  return {
    position: 'absolute',
    display: 'block',
    objectFit: 'contain',
    left: rd(m.x * sc),
    top: rd(m.y * sc),
    width: rd(m.w * sc),
    height: rd(m.h * sc),
    ...(gold
      ? { filter: 'invert(48%) sepia(60%) saturate(520%) hue-rotate(10deg) brightness(92%)' }
      : { opacity: 0.92 }),
  };
}

const CELL_STROKE: React.CSSProperties = { stroke: 'rgba(10,13,18,0.16)', strokeWidth: '1px' };

export function Plate(props: PlateProps) {
  const reactId = useId();
  const uid = `plt${reactId.replace(/[^a-zA-Z0-9]/g, '')}`;
  const m = useMemo(() => computePlate(props, uid), [props, uid]);
  return (
    <div role="img" aria-label={m.label} dir="ltr" className={props.className} style={{ ...m.rootStyle, ...props.style }}>
      <svg
        aria-hidden="true"
        width={m.w}
        height={m.h}
        viewBox={m.vb}
        style={{ position: 'absolute', left: 0, top: 0, display: 'block' }}
      >
        <defs>
          <linearGradient id={m.gid} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={m.W} y2={m.H}>
            <stop offset={0} stopColor="#FFFFFF" />
            <stop offset={0.42} stopColor="#F1F2F4" />
            <stop offset={0.7} stopColor="#FCFCFD" />
            <stop offset={1} stopColor="#E9EBEE" />
          </linearGradient>
        </defs>
        <rect x={0} y={0} width={m.W} height={m.H} rx={m.frameR} fill="#121417" />
        {m.face.w > 0 && (
          <rect x={m.face.x} y={m.face.y} width={m.face.w} height={m.face.h} rx={m.face.rx} fill={`url(#${m.gid})`} style={CELL_STROKE} />
        )}
        {m.cells.map((c, i) => (
          <rect key={i} x={c.x} y={c.y} width={c.w} height={c.h} rx={c.rx} fill={`url(#${m.gid})`} style={CELL_STROKE} />
        ))}
        <rect x={m.strip.x} y={m.strip.y} width={m.strip.w} height={m.strip.h} rx={m.strip.rx} fill={m.stripFill} />
      </svg>
      {m.marks.map((mk, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={i} src={PALM_SWORDS_PNG} alt="" style={markStyle(mk, m.sc, m.gold)} />
      ))}
      {m.glyphs.map((gl, i) => (
        <span key={i} aria-hidden="true" style={glyphStyle(gl, m.sc)}>
          {gl.c}
        </span>
      ))}
      <span aria-hidden="true" style={m.glossStyle} />
    </div>
  );
}
