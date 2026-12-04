"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { animate, type AnimationPlaybackControlsWithThen } from "motion/react";
import "./reader-card.css";

/* ── Optical liquid-glass engine (inlined from PinUI reader-card-glass.ts) ── */
const SVG_NS = "http://www.w3.org/2000/svg";
const GLASS_CLASS = "prc-lg";
const SHEEN_CLASS = "prc-lg__sheen";

type GlassOptions = {
  radius: number | null;
  thickness: number;
  ior: number;
  refraction: number;
  dispersion: number;
  blur: number;
  saturate: number;
  fresnel: number;
  fresnelRange: number;
  fresnelHardness: number;
  glare: number;
  glareRange: number;
  glareHardness: number;
  glareAngle: number;
  glareConvergence: number;
  glareOpposite: number;
};

type Glass = { update: () => void; destroy: () => void };

const DEFAULTS: GlassOptions = {
  radius: null,
  thickness: 16,
  ior: 1.4,
  refraction: 18,
  dispersion: 0.14,
  blur: 1,
  saturate: 1.35,
  fresnel: 0.32,
  fresnelRange: 7,
  fresnelHardness: 1.6,
  glare: 0.85,
  glareRange: 4,
  glareHardness: 1.25,
  glareAngle: -135,
  glareConvergence: 2.2,
  glareOpposite: 0.55,
};

let svgBackdrop: boolean | null = null;
function supportsSvgBackdrop(): boolean {
  if (svgBackdrop !== null) return svgBackdrop;
  const brands =
    (navigator as Navigator & { userAgentData?: { brands?: { brand: string }[] } }).userAgentData?.brands?.map(
      (b) => b.brand,
    ) ?? [];
  const chromium = brands.some((b) => /Chromium|Google Chrome|Microsoft Edge/.test(b));
  svgBackdrop = chromium && CSS.supports("backdrop-filter", "url(#x)");
  return svgBackdrop;
}

let defs: SVGDefsElement | null = null;
let users = 0;
function acquireDefs(): SVGDefsElement {
  users++;
  if (defs) return defs;
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.setAttribute("aria-hidden", "true");
  svg.style.position = "absolute";
  svg.style.pointerEvents = "none";
  defs = document.createElementNS(SVG_NS, "defs");
  svg.appendChild(defs);
  document.body.appendChild(svg);
  return defs;
}
function releaseDefs() {
  users = Math.max(0, users - 1);
  if (users === 0 && defs) {
    defs.ownerSVGElement?.remove();
    defs = null;
  }
}

function roundedRect(px: number, py: number, hw: number, hh: number, r: number) {
  const qx = Math.abs(px) - (hw - r);
  const qy = Math.abs(py) - (hh - r);
  const sx = Math.sign(px) || 1;
  const sy = Math.sign(py) || 1;
  if (qx > 0 && qy > 0) {
    const l = Math.hypot(qx, qy);
    return { d: l - r, nx: (qx / l) * sx, ny: (qy / l) * sy };
  }
  if (qx > qy) return { d: qx - r, nx: sx, ny: 0 };
  return { d: qy - r, nx: 0, ny: sy };
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function edgeFactor(depth: number, thickness: number, ior: number) {
  if (depth >= thickness) return 0;
  const x = 1 - depth / thickness;
  const thetaI = Math.asin(Math.min(1, x * x));
  const thetaT = Math.asin(Math.sin(thetaI) / ior);
  return -Math.tan(thetaT - thetaI);
}

function bake(w: number, h: number, radius: number, o: GlassOptions, withMap: boolean) {
  const W = Math.max(2, Math.round(w));
  const H = Math.max(2, Math.round(h));
  const r = Math.min(radius, W / 2, H / 2);

  const light = document.createElement("canvas");
  light.width = W;
  light.height = H;
  const lctx = light.getContext("2d")!;
  const L = lctx.createImageData(W, H);

  let disp: HTMLCanvasElement | null = null;
  let D: ImageData | null = null;
  if (withMap) {
    disp = document.createElement("canvas");
    disp.width = W;
    disp.height = H;
    D = disp.getContext("2d")!.createImageData(W, H);
  }

  const maxEF = edgeFactor(0, o.thickness, o.ior) || 1;
  const glareA = (o.glareAngle * Math.PI) / 180;
  const reach = Math.max(o.fresnelRange, o.glareRange, withMap ? o.thickness : 0) + 1;

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const { d, nx, ny } = roundedRect(x + 0.5 - W / 2, y + 0.5 - H / 2, W / 2, H / 2, r);
      const depth = -d;

      if (D) {
        const ef = depth > 0 ? edgeFactor(depth, o.thickness, o.ior) / maxEF : 0;
        D.data[i] = 128 + Math.round(-nx * ef * 127);
        D.data[i + 1] = 128 + Math.round(-ny * ef * 127);
        D.data[i + 2] = 128;
        D.data[i + 3] = 255;
      }

      if (depth > -1 && depth < reach) {
        const aa = clamp01(depth + 0.5);
        const fres = Math.pow(clamp01(1 - depth / o.fresnelRange), o.fresnelHardness);
        const geo = Math.pow(clamp01(1 - depth / o.glareRange), o.glareHardness);
        const facing = Math.cos(Math.atan2(ny, nx) - glareA);
        const side = facing >= 0 ? 1 : o.glareOpposite;
        const g = Math.pow(Math.abs(facing), o.glareConvergence) * side;
        const alpha = clamp01(fres * o.fresnel + geo * g * o.glare) * aa;
        L.data[i] = 255;
        L.data[i + 1] = 255;
        L.data[i + 2] = 255;
        L.data[i + 3] = Math.round(alpha * 255);
      }
    }
  }
  lctx.putImageData(L, 0, 0);
  let map = "";
  if (disp && D) {
    disp.getContext("2d")!.putImageData(D, 0, 0);
    map = disp.toDataURL();
  }
  return { W, H, map, light: light.toDataURL() };
}

let uid = 0;

function addSheen(el: HTMLElement) {
  el.classList.add(GLASS_CLASS);
  const sheen = document.createElement("span");
  sheen.className = SHEEN_CLASS;
  sheen.setAttribute("aria-hidden", "true");
  el.prepend(sheen);
  return sheen;
}

function readRadius(el: HTMLElement, o: GlassOptions) {
  return o.radius ?? (parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0);
}

function liquidGlass(el: HTMLElement, options: Partial<GlassOptions> = {}): Glass {
  const o = { ...DEFAULTS, ...options };
  const sheen = addSheen(el);
  const full = supportsSvgBackdrop();

  let filter: SVGFilterElement | null = null;
  let feImage: SVGFEImageElement | null = null;
  let maps: SVGFEDisplacementMapElement[] = [];

  if (full) {
    filter = document.createElementNS(SVG_NS, "filter");
    filter.id = `prc-lg-${++uid}`;
    filter.setAttribute("filterUnits", "userSpaceOnUse");
    filter.setAttribute("primitiveUnits", "userSpaceOnUse");
    filter.setAttribute("color-interpolation-filters", "sRGB");
    filter.innerHTML = `
      <feGaussianBlur in="SourceGraphic" stdDeviation="${o.blur}" result="b"/>
      <feImage x="0" y="0" preserveAspectRatio="none" result="m"/>
      <feDisplacementMap in="b" in2="m" xChannelSelector="R" yChannelSelector="G" result="dr"/>
      <feDisplacementMap in="b" in2="m" xChannelSelector="R" yChannelSelector="G" result="dg"/>
      <feDisplacementMap in="b" in2="m" xChannelSelector="R" yChannelSelector="G" result="db"/>
      <feColorMatrix in="dr" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/>
      <feColorMatrix in="dg" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g"/>
      <feColorMatrix in="db" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="bl"/>
      <feBlend in="r" in2="g" mode="screen" result="rg"/>
      <feBlend in="rg" in2="bl" mode="screen" result="rgb"/>
      <feColorMatrix in="rgb" type="saturate" values="${o.saturate}"/>`;
    acquireDefs().appendChild(filter);
    feImage = filter.querySelector("feImage");
    maps = [...filter.querySelectorAll("feDisplacementMap")];
    const s = o.refraction * 2;
    maps[0].setAttribute("scale", String(s * (1 + o.dispersion)));
    maps[1].setAttribute("scale", String(s));
    maps[2].setAttribute("scale", String(s * (1 - o.dispersion)));
  }

  let lastKey = "";
  function update() {
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    if (!w || !h) return;
    const radius = readRadius(el, o);
    const key = `${w}x${h}r${radius}`;
    if (key === lastKey) return;
    lastKey = key;
    const { W, H, map, light } = bake(w, h, radius, o, full);
    sheen.style.backgroundImage = `url(${light})`;
    if (filter && feImage) {
      filter.setAttribute("x", "0");
      filter.setAttribute("y", "0");
      filter.setAttribute("width", String(W));
      filter.setAttribute("height", String(H));
      feImage.setAttribute("width", String(W));
      feImage.setAttribute("height", String(H));
      feImage.setAttribute("href", map);
      el.style.backdropFilter = `url(#${filter.id})`;
    } else {
      const frost = `blur(${Math.max(6, o.blur * 3)}px) saturate(${o.saturate + 0.25})`;
      el.style.backdropFilter = frost;
      el.style.setProperty("-webkit-backdrop-filter", frost);
    }
  }

  let raf = 0;
  const ro = new ResizeObserver(() => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(update);
  });
  ro.observe(el);
  update();

  return {
    update,
    destroy() {
      ro.disconnect();
      cancelAnimationFrame(raf);
      sheen.remove();
      el.classList.remove(GLASS_CLASS);
      el.style.backdropFilter = "";
      el.style.removeProperty("-webkit-backdrop-filter");
      if (filter) {
        filter.remove();
        releaseDefs();
      }
    },
  };
}

function glassSheet(el: HTMLElement, options: Partial<GlassOptions> = {}): Glass {
  const o = { ...DEFAULTS, ...options };
  const sheen = addSheen(el);
  const frost = `blur(${o.blur}px) saturate(${o.saturate})`;
  el.style.backdropFilter = frost;
  el.style.setProperty("-webkit-backdrop-filter", frost);

  let lastKey = "";
  function update() {
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    if (!w || !h) return;
    const radius = readRadius(el, o);
    const key = `${w}x${h}r${radius}`;
    if (key === lastKey) return;
    lastKey = key;
    sheen.style.backgroundImage = `url(${bake(w, h, radius, o, false).light})`;
  }

  let timer = 0;
  const ro = new ResizeObserver(() => {
    window.clearTimeout(timer);
    timer = window.setTimeout(update, 140);
  });
  ro.observe(el);
  update();

  return {
    update,
    destroy() {
      ro.disconnect();
      window.clearTimeout(timer);
      sheen.remove();
      el.classList.remove(GLASS_CLASS);
      el.style.backdropFilter = "";
      el.style.removeProperty("-webkit-backdrop-filter");
    },
  };
}

/* ── ReaderCard component ────────────────────────────────────────────────── */

export interface ReaderCardProps {
  title?: string;
  meta?: string;
  badge?: string;
  children?: ReactNode;
  theme?: "light" | "dark";
  fill?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const snappy = { type: "spring", stiffness: 520, damping: 32, mass: 0.7 } as const;
const soft = { type: "spring", stiffness: 240, damping: 26, mass: 0.9 } as const;
const bouncy = { type: "spring", stiffness: 420, damping: 18, mass: 0.8 } as const;
const morphOpen = { type: "spring", visualDuration: 0.52, bounce: 0.16 } as const;
const morphClose = { type: "spring", visualDuration: 0.4, bounce: 0 } as const;
const outQuint = [0.22, 1, 0.36, 1] as const;

const EXCERPT_TOP = 72.5;
const EXCERPT_PAD_BOTTOM = 118;
const EXCERPT_LINE = 23;
const CARD_RADIUS = 40;

const SIZES = [14, 15.5, 17, 19, 21];
const START_SIZE = 1;

type Rect = { left: number; top: number; width: number; height: number };
type Panel = Rect & { radius: number };
type State = "closed" | "opening" | "open" | "closing";

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const CARD_LINES = [
  "những con sóng bình minh đang dâng",
  "ngoài cửa biển xanh thẳm, nơi ánh",
  "đèn hải đăng cổ vẫn giữ nhịp soi",
  "đường cho đoàn thuyền trở về bến.",
  "Lan bước lên những bậc thang xoắn",
  "bằng đồng cũ, lắng nghe tiếng gió",
  "vượt qua khung cửa kính đầy sương.",
  "Trong thấu kính thứ ba, cô thấy",
  "một đường sáng mảnh như sợi chỉ",
  "phản chiếu tia nắng đầu ngày.",
];

function useResolvedTheme(explicit?: "light" | "dark"): "light" | "dark" {
  const [docTheme, setDocTheme] = useState<"light" | "dark">(() => {
    if (typeof document === "undefined") return "dark";
    return document.documentElement.dataset.theme === "light" ? "light" : "dark";
  });

  useEffect(() => {
    if (explicit || typeof document === "undefined") return;
    const read = () => setDocTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, [explicit]);

  return explicit ?? docTheme;
}

function ProgressiveBlur({ edge, className = "" }: { edge: "top" | "bottom"; className?: string }) {
  return (
    <div className={`prc__pblur prc__pblur--${edge} ${className}`} aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </div>
  );
}

/**
 * Reader Card — restored from PinUI `registry/reader-card/ReaderCard.tsx` (MIT).
 *
 * When `children` is supplied (as in TabMethodology), renders the liquid-glass
 * editorial reader container immediately with baked Fresnel rim, font steppers,
 * and live scroll progress. When `children` is omitted, renders the full PinUI
 * story-card-to-reader clip-path morph scene.
 */
export function ReaderCard({
  title = "Người giữ hải đăng",
  meta = "Tư liệu đọc hiểu · Chương II",
  badge,
  children,
  theme,
  fill = false,
  onOpenChange,
}: ReaderCardProps) {
  const resolvedTheme = useResolvedTheme(theme);

  if (children !== undefined) {
    return (
      <InlineGlassReader title={title} meta={meta} badge={badge} theme={resolvedTheme}>
        {children}
      </InlineGlassReader>
    );
  }

  return (
    <MorphReaderScene
      title={title}
      meta={meta}
      theme={resolvedTheme}
      fill={fill}
      onOpenChange={onOpenChange}
    />
  );
}

function InlineGlassReader({
  title,
  meta,
  badge,
  theme,
  children,
}: {
  title: string;
  meta?: string;
  badge?: string;
  theme: "light" | "dark";
  children: ReactNode;
}) {
  const [sizeIdx, setSizeIdx] = useState(START_SIZE);
  const [progress, setProgress] = useState(0);
  const glassRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const glasses: Glass[] = [];
    if (glassRef.current) {
      glasses.push(
        glassSheet(glassRef.current, {
          thickness: 28,
          refraction: 24,
          ior: 1.45,
          blur: 20,
          saturate: 1.55,
          fresnel: 0.22,
          fresnelRange: 10,
          glare: 0.5,
          glareRange: 8,
        }),
      );
    }
    if (toolbarRef.current) {
      glasses.push(liquidGlass(toolbarRef.current, { thickness: 14, refraction: 12, blur: 1.4, glare: 0.75 }));
    }
    return () => glasses.forEach((g) => g.destroy());
  }, []);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const max = el.scrollHeight - el.clientHeight;
    setProgress(max > 0 ? Math.min(100, Math.round((el.scrollTop / max) * 100)) : 0);
  };

  return (
    <article className="prc prc--inline" data-theme={theme} aria-label={title}>
      <div className="prc__ambient" aria-hidden="true">
        <span className="prc__orb prc__orb--a" />
        <span className="prc__orb prc__orb--b" />
        <span className="prc__orb prc__orb--c" />
      </div>

      <div className="prc__inlineShell">
        <div ref={glassRef} className="prc__glass" aria-hidden="true" />

        <header className="prc__inlineHeader">
          <div style={{ minWidth: 0, flex: "1 1 260px" }}>
            {(badge || meta) && (
              <div className="prc__inlineMetaRow">
                {badge && <span className="prc__inlineBadge">{badge}</span>}
                {meta && <span className="prc__inlineMeta">{meta}</span>}
              </div>
            )}
            <h2 className="prc__inlineTitle">{title}</h2>
          </div>

          <div ref={toolbarRef} className="prc__inlineToolbar" role="toolbar" aria-label="Điều khiển đọc">
            <button
              type="button"
              className="prc__tool"
              aria-label="Giảm cỡ chữ"
              disabled={sizeIdx === 0}
              onClick={() => setSizeIdx((i) => Math.max(0, i - 1))}
            >
              <span className="prc__toolA prc__toolA--sm">A</span>
            </button>
            <button
              type="button"
              className="prc__tool"
              aria-label="Tăng cỡ chữ"
              disabled={sizeIdx === SIZES.length - 1}
              onClick={() => setSizeIdx((i) => Math.min(SIZES.length - 1, i + 1))}
            >
              <span className="prc__toolA prc__toolA--lg">A</span>
            </button>
            <span className="prc__sep" aria-hidden="true" />
            <div className="prc__progress">
              <span className="prc__progressTrack">
                <span
                  className="prc__progressFill"
                  style={{ transform: `scaleX(${progress / 100})` }}
                />
              </span>
              <span className="prc__progressText">{progress}%</span>
            </div>
          </div>
        </header>

        <div className="prc__inlineProgressBar" aria-hidden="true">
          <div
            className="prc__inlineProgressFill"
            style={{ transform: `scaleX(${progress / 100})` }}
          />
        </div>

        <div
          ref={scrollRef}
          onScroll={onScroll}
          className="prc__inlineBody glass-scroll"
          style={{ ["--prc-size" as string]: `${SIZES[sizeIdx]}px` }}
        >
          {children}
        </div>
      </div>
    </article>
  );
}

function MorphReaderScene({
  title,
  meta,
  theme,
  fill,
  onOpenChange,
}: {
  title: string;
  meta: string;
  theme: "light" | "dark";
  fill: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const onOpenChangeRef = useRef(onOpenChange);
  useEffect(() => {
    onOpenChangeRef.current = onOpenChange;
  }, [onOpenChange]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const q = <T extends HTMLElement = HTMLElement>(sel: string) => root.querySelector(sel) as T;

    const stage = q(".prc__stage");
    const card = q(".prc__card");
    const cardContent = q(".prc__content");
    const excerpt = q(".prc__excerpt");
    const excerptAnchor = q(".prc__lines");
    const openPill = q<HTMLButtonElement>(".prc__open");
    const bounds = q(".prc__bounds");
    const scrim = q(".prc__scrim");
    const shadow = q(".prc__shadow");
    const reader = q(".prc__reader");
    const glassEl = q(".prc__glass");
    const solid = q(".prc__solid");
    const previewHost = q(".prc__previewHost");
    const inner = q(".prc__inner");
    const scroller = q(".prc__scroll");
    const prose = q(".prc__prose");
    const exStart = q("[data-ex-start]");
    const exEnd = q("[data-resume]");
    const resumeMark = q(".prc__resume");
    const closeBtn = q<HTMLButtonElement>(".prc__close");
    const toolbar = q(".prc__toolbar");
    const fontBtns = [...root.querySelectorAll<HTMLButtonElement>("[data-font]")];
    const progressFill = q(".prc__progressFill");
    const progressText = q(".prc__progressText");

    const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
    let disposed = false;
    const cleanups: (() => void)[] = [];
    const listen = <K extends keyof HTMLElementEventMap>(
      el: HTMLElement,
      type: K,
      fn: (e: HTMLElementEventMap[K]) => void,
      opts?: AddEventListenerOptions,
    ) => {
      el.addEventListener(type, fn, opts);
      cleanups.push(() => el.removeEventListener(type, fn, opts));
    };

    const glasses: Glass[] = [liquidGlass(openPill, { thickness: 14, refraction: 14, blur: 0.6, glareRange: 5 })];
    let panelGlass = false;
    function ensureReaderGlass() {
      if (panelGlass || disposed) return;
      panelGlass = true;
      glasses.push(
        glassSheet(glassEl, {
          thickness: 28,
          refraction: 26,
          ior: 1.45,
          blur: 22,
          saturate: 1.6,
          fresnel: 0.22,
          fresnelRange: 10,
          glare: 0.55,
          glareRange: 8,
        }),
        liquidGlass(closeBtn, { thickness: 13, refraction: 12, blur: 1.2, glare: 0.9 }),
        liquidGlass(toolbar, { thickness: 14, refraction: 14, blur: 1.5, glare: 0.75 }),
      );
    }
    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(ensureReaderGlass, { timeout: 1500 })
      : window.setTimeout(ensureReaderGlass, 200);
    cleanups.push(() =>
      window.cancelIdleCallback ? window.cancelIdleCallback(idle) : window.clearTimeout(idle),
    );

    function liquidPress(el: HTMLElement) {
      let down = false;
      const release = () => {
        if (!down) return;
        down = false;
        if (!reduce()) animate(el, { scaleX: 1, scaleY: 1 }, bouncy);
      };
      listen(el, "pointerdown", (e) => {
        if (e.button !== 0) return;
        down = true;
        if (!reduce()) animate(el, { scaleX: 1.06, scaleY: 0.92 }, snappy);
      });
      listen(el, "pointerup", release);
      listen(el, "pointerleave", release);
      listen(el, "pointercancel", release);
    }

    const fontsReady = Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))]);
    fontsReady.then(() => {
      if (disposed) return;
      resetExcerpt();
      if (reduce()) {
        card.style.opacity = "1";
        return;
      }
      animate(
        card,
        { opacity: [0, 1], y: [16, 0], scale: [0.97, 1], filter: ["blur(8px)", "blur(0px)"] },
        soft,
      ).then(() => {
        if (!disposed) card.style.filter = "";
      });
      animate(openPill, { opacity: [0, 1], scale: [0.6, 1] }, { ...bouncy, delay: 0.25 });
    });

    function resetExcerpt() {
      excerpt.scrollTop = excerptAnchor.offsetTop - EXCERPT_TOP;
    }
    resetExcerpt();

    let rt: Panel = { left: 0, top: 0, width: 0, height: 0, radius: CARD_RADIUS };
    function local(r: DOMRect): Rect {
      const o = root!.getBoundingClientRect();
      return { left: r.left - o.left, top: r.top - o.top, width: r.width, height: r.height };
    }
    function targetRect(): Panel {
      const b = local(bounds.getBoundingClientRect());
      const width = Math.min(680, b.width);
      const height = Math.min(860, b.height);
      return {
        left: b.left + (b.width - width) / 2,
        top: b.top + (b.height - height) / 2,
        width,
        height,
        radius: root!.clientWidth < 560 ? 32 : CARD_RADIUS,
      };
    }
    function layoutReader() {
      rt = targetRect();
      for (const el of [reader, shadow]) {
        el.style.left = `${rt.left}px`;
        el.style.top = `${rt.top}px`;
        el.style.width = `${rt.width}px`;
        el.style.height = `${rt.height}px`;
        el.style.borderRadius = `${rt.radius}px`;
      }
    }
    layoutReader();

    function clipAt(r: Rect, p: number) {
      const top = lerp(r.top - rt.top, 0, p);
      const left = lerp(r.left - rt.left, 0, p);
      const right = lerp(rt.left + rt.width - (r.left + r.width), 0, p);
      const bottom = lerp(rt.top + rt.height - (r.top + r.height), 0, p);
      const radius = lerp(CARD_RADIUS, rt.radius, clamp01(p));
      return `inset(${top}px ${right}px ${bottom}px ${left}px round ${radius}px)`;
    }

    function updateProgress() {
      const max = scroller.scrollHeight - scroller.clientHeight;
      const p = max > 0 ? clamp01(scroller.scrollTop / max) : 0;
      progressFill.style.transform = `scaleX(${p})`;
      progressText.textContent = `${Math.round(p * 100)}%`;
    }
    listen(scroller, "scroll", updateProgress, { passive: true });

    let sizeIdx = 2;
    let holdRaf = 0;
    const READ_SIZES = [16, 17.5, 19, 21, 23];
    function setSize(idx: number) {
      sizeIdx = Math.max(0, Math.min(READ_SIZES.length - 1, idx));
      const max = scroller.scrollHeight - scroller.clientHeight;
      const ratio = max > 0 ? scroller.scrollTop / max : 0;
      prose.style.setProperty("--prc-size", `${READ_SIZES[sizeIdx]}px`);
      const t0 = performance.now();
      cancelAnimationFrame(holdRaf);
      const hold = () => {
        scroller.scrollTop = ratio * (scroller.scrollHeight - scroller.clientHeight);
        if (performance.now() - t0 < 320) holdRaf = requestAnimationFrame(hold);
        else updateProgress();
      };
      holdRaf = requestAnimationFrame(hold);
      fontBtns[0].disabled = sizeIdx === 0;
      fontBtns[1].disabled = sizeIdx === READ_SIZES.length - 1;
    }
    cleanups.push(() => cancelAnimationFrame(holdRaf));
    fontBtns.forEach((b) => listen(b, "click", () => setSize(sizeIdx + Number(b.dataset.font))));

    function syncReaderToCard() {
      const contentH = excerpt.scrollHeight - EXCERPT_TOP - EXCERPT_PAD_BOTTOM;
      const readLine = excerpt.scrollTop + 2 * EXCERPT_LINE;
      const f = clamp01(readLine / contentH);
      const start = exStart.offsetTop;
      const end = exEnd.offsetTop + exEnd.offsetHeight;
      scroller.scrollTop = Math.max(0, lerp(start, end, f) - rt.height * 0.3);
      updateProgress();
    }

    function makePreview(r: Rect) {
      const preview = cardContent.cloneNode(true) as HTMLElement;
      preview.className = "prc__preview";
      preview.setAttribute("aria-hidden", "true");
      preview.querySelectorAll(".prc__pblur").forEach((n) => n.remove());
      preview.querySelectorAll("[tabindex]").forEach((n) => n.removeAttribute("tabindex"));
      preview.style.left = `${r.left - rt.left}px`;
      preview.style.top = `${r.top - rt.top}px`;
      previewHost.appendChild(preview);
      (preview.querySelector(".prc__excerpt") as HTMLElement).scrollTop = excerpt.scrollTop;
      return preview;
    }

    let state: State = "closed";
    let token = 0;
    let cardRect: Rect = { left: 0, top: 0, width: 0, height: 0 };
    let preview: HTMLElement | null = null;
    const running = new Set<AnimationPlaybackControlsWithThen>();
    const run = (anim: AnimationPlaybackControlsWithThen) => {
      running.add(anim);
      anim.then(
        () => running.delete(anim),
        () => running.delete(anim),
      );
      return anim;
    };
    const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));

    const ensurePreview = (opacity: number) => {
      if (!preview) {
        preview = makePreview(cardRect);
        preview.style.opacity = String(opacity);
      }
      return preview;
    };
    const dropPreview = () => {
      preview?.remove();
      preview = null;
    };
    const pblurs = [...inner.querySelectorAll<HTMLElement>(".prc__pblur")];

    async function openReader() {
      if (state === "open" || state === "opening") return;
      const t = ++token;
      const fromClosed = state === "closed";
      const still = reduce();
      state = "opening";

      if (fromClosed) {
        ensureReaderGlass();
        layoutReader();
        cardRect = local(card.getBoundingClientRect());
        reader.classList.add("is-morphing");
        reader.style.clipPath = clipAt(cardRect, 0);
        solid.style.opacity = "1";
        inner.style.opacity = "0";
        shadow.style.opacity = "0";
        scrim.style.opacity = "0";
        ensurePreview(1);
        reader.dataset.state = "open";
        reader.inert = false;
        scrim.hidden = false;
        syncReaderToCard();
        card.style.visibility = "hidden";
        stage.inert = true;
        root!.dataset.open = "";
      } else {
        reader.classList.add("is-morphing");
        ensurePreview(1);
      }

      if (still) {
        reader.style.clipPath = "";
        inner.style.opacity = "1";
        scrim.style.opacity = "1";
      } else {
        run(animate(scrim, { opacity: 1 }, { duration: 0.3, ease: "easeOut" }));
        run(animate(preview!, { opacity: 0 }, { duration: 0.2, ease: "easeOut" }));
        run(
          animate(
            inner,
            { opacity: 1, transform: ["translateY(14px)", "translateY(0px)"] },
            { duration: 0.42, delay: fromClosed ? 0.1 : 0, ease: outQuint },
          ),
        );
        await run(animate(reader, { clipPath: clipAt(cardRect, 1) }, morphOpen));
        if (t !== token) return;
      }

      dropPreview();
      reader.classList.remove("is-morphing");
      if (!still) {
        pblurs.forEach((p) => {
          p.style.opacity = "0";
          p.style.visibility = "hidden";
        });
        await nextFrame();
        if (t !== token) return;
        reader.style.clipPath = "";
        run(animate(shadow, { opacity: 1 }, { duration: 0.25 }));
        await run(animate(solid, { opacity: 0 }, { duration: 0.26, ease: "easeOut" }));
        if (t !== token) return;
        pblurs.forEach((p) => (p.style.visibility = "visible"));
        run(animate(pblurs, { opacity: 1 }, { duration: 0.22, ease: "easeOut" }));
      } else {
        reader.style.clipPath = "";
        solid.style.opacity = "0";
        shadow.style.opacity = "1";
      }
      resumeMark.classList.remove("is-flash");
      void resumeMark.offsetWidth;
      resumeMark.classList.add("is-flash");
      state = "open";
      closeBtn.focus({ preventScroll: true });
      onOpenChangeRef.current?.(true);
    }

    async function closeReader() {
      if (state === "closed" || state === "closing") return;
      const t = ++token;
      const fromOpen = state === "open";
      const still = reduce();
      state = "closing";
      if (fromOpen) onOpenChangeRef.current?.(false);

      if (!still) {
        run(animate(inner, { opacity: 0, transform: "translateY(8px)" }, { duration: 0.16, ease: "easeIn" }));
        run(animate(shadow, { opacity: 0 }, { duration: 0.16 }));
        if (fromOpen) {
          await run(animate(solid, { opacity: 1 }, { duration: 0.12, ease: "easeOut" }));
          if (t !== token) return;
        }
      }
      solid.style.opacity = "1";
      reader.classList.add("is-morphing");
      pblurs.forEach((p) => {
        p.style.opacity = "";
        p.style.visibility = "";
      });
      ensurePreview(0);

      if (!still) {
        run(animate(scrim, { opacity: 0 }, { duration: 0.32, ease: "easeOut" }));
        run(animate(preview!, { opacity: 1 }, { duration: 0.2, delay: fromOpen ? 0.14 : 0, ease: "easeOut" }));
        await run(animate(reader, { clipPath: clipAt(cardRect, 0) }, morphClose));
        if (t !== token) return;
      }

      reader.dataset.state = "closed";
      reader.inert = true;
      scrim.hidden = true;
      dropPreview();
      reader.classList.remove("is-morphing");
      requestAnimationFrame(() => {
        if (state === "closed") reader.style.clipPath = "";
      });
      card.style.visibility = "";
      stage.inert = false;
      delete root!.dataset.open;
      state = "closed";
      openPill.focus({ preventScroll: true });
    }

    liquidPress(openPill);
    liquidPress(closeBtn);
    listen(openPill, "click", () => void openReader());
    listen(closeBtn, "click", () => void closeReader());
    listen(scrim, "click", () => void closeReader());

    listen(root, "keydown", (e) => {
      if (state === "closed") return;
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        void closeReader();
        return;
      }
      if (e.key === "Tab" && state === "open") {
        const items: HTMLElement[] = [scroller, closeBtn, ...fontBtns.filter((b) => !b.disabled)];
        const i = items.indexOf(document.activeElement as HTMLElement);
        e.preventDefault();
        items[(i + (e.shiftKey ? -1 : 1) + items.length) % items.length].focus();
      }
    });

    let resizeRaf = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        if (state === "opening" || state === "closing") return;
        layoutReader();
      });
    });
    ro.observe(root);

    return () => {
      disposed = true;
      token++;
      ro.disconnect();
      cancelAnimationFrame(resizeRaf);
      running.forEach((a) => a.stop());
      running.clear();
      cleanups.forEach((fn) => fn());
      glasses.forEach((g) => g.destroy());
      dropPreview();
      reader.dataset.state = "closed";
      reader.inert = true;
      reader.classList.remove("is-morphing");
      reader.style.clipPath = "";
      scrim.hidden = true;
      card.style.visibility = "";
      stage.inert = false;
      delete root.dataset.open;
    };
  }, []);

  return (
    <div ref={rootRef} className="prc" data-theme={theme} data-fill={fill || undefined}>
      <div className="prc__ambient" aria-hidden="true">
        <span className="prc__orb prc__orb--a" />
        <span className="prc__orb prc__orb--b" />
        <span className="prc__orb prc__orb--c" />
      </div>

      <div className="prc__stage">
        <article className="prc__card" aria-label={title}>
          <div className="prc__content">
            <div className="prc__excerpt" tabIndex={0} aria-label="Bản xem trước có thể cuộn">
              <p className="prc__wrap">
                Lan leo lên con dốc phủ sương với giỏ bánh mì trên một tay và cuộn dây thừng bên tay kia. Cô đã hứa với ông
                sẽ kiểm tra ngọn đèn hải đăng trước buổi trưa, dù từng bước chân trên lối đá ướt dễ làm trượt gót.
              </p>
              <p className="prc__wrap">
                Bên trong toà tháp thoang thoảng mùi muối biển và dầu đèn. Cô bắt đầu bước lên dãy cầu thang xoắn, đếm từng
                nấc như thói quen thuở nhỏ. Ở trên cao, cánh cửa chớp khẽ rung trong gió, gợi nhớ tới
              </p>
              <div className="prc__lines">
                {CARD_LINES.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </div>
              <p className="prc__wrap prc__cont">
                ánh sáng lam biếc dịu mắt hiếm thấy, khiến mặt kính như bừng tỉnh dưới bầu trời buổi sớm.
              </p>
            </div>
            <ProgressiveBlur edge="top" />
            <ProgressiveBlur edge="bottom" />
            <div className="prc__fade prc__fade--top" aria-hidden="true" />
            <div className="prc__fade prc__fade--bottom" aria-hidden="true" />
            <h2 className="prc__title">{title}</h2>
          </div>

          <button type="button" className="prc__open" aria-haspopup="dialog">
            <span className="prc__openLabel">
              Mở đọc
              <svg
                viewBox="0 0 24 24"
                width="15"
                height="15"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
              </svg>
            </span>
          </button>
        </article>
      </div>

      <div className="prc__bounds" aria-hidden="true" />
      <div className="prc__scrim" hidden />
      <div className="prc__shadow" aria-hidden="true" />

      <section
        className="prc__reader"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        data-state="closed"
        inert
      >
        <div className="prc__glass" />
        <div className="prc__solid" />
        <div className="prc__previewHost" />

        <div className="prc__inner">
          <div className="prc__scroll" tabIndex={0} aria-label="Nội dung văn bản">
            <article className="prc__prose">
              <p className="prc__chapter">Chương Hai</p>
              <p className="prc__dropcap">
                Cơn bão đã tan hẳn từ rạng sáng, mặt biển trải phẳng như tấm gương bạc dưới nền trời mờ sương. Đàn hải âu
                chao liệng phía trên bến cảng, còn những con thuyền đánh cá khẽ nhấp nhô bên cầu tàu như vừa trải qua một đêm
                dài thức trắng.
              </p>
              <p data-ex-start="">
                Lan leo lên con dốc phủ sương với giỏ bánh mì trên một tay và cuộn dây thừng bên tay kia. Cô đã hứa với ông
                sẽ kiểm tra ngọn đèn hải đăng trước buổi trưa, dù từng bước chân trên lối đá ướt dễ làm trượt gót. Lên tới
                đỉnh đồi, cô dừng lại hít một hơi thật sâu và ngoái nhìn ngôi làng nhỏ bé bên dưới.
              </p>
              <p data-resume="">
                Bên trong toà tháp thoang thoảng mùi muối biển và dầu đèn. Cô bắt đầu bước lên dãy cầu thang xoắn, đếm từng
                nấc như thói quen thuở nhỏ.{" "}
                <mark className="prc__resume">
                  Những con sóng bình minh đang dâng ngoài cửa biển xanh thẳm, nơi ánh đèn hải đăng cổ vẫn giữ nhịp soi
                  đường cho đoàn thuyền trở về bến.
                </mark>{" "}
                Lan lau sạch từng lớp thấu kính. Trong tấm kính thứ ba, tia nắng ban mai khúc xạ thành một dải màu lam biếc
                dịu mắt chưa từng thấy.
              </p>
              <p className="prc__end" aria-hidden="true">
                ❦
              </p>
            </article>
          </div>

          <ProgressiveBlur edge="top" className="prc__pblur--readerTop" />
          <ProgressiveBlur edge="bottom" className="prc__pblur--readerBottom" />
          <div className="prc__rfade prc__rfade--top" aria-hidden="true" />
          <div className="prc__rfade prc__rfade--bottom" aria-hidden="true" />

          <header className="prc__head">
            <h2 className="prc__rtitle">{title}</h2>
            <p className="prc__meta">{meta}</p>
          </header>

          <button type="button" className="prc__close" aria-label="Đóng trình đọc">
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>

          <div className="prc__toolbar" role="toolbar" aria-label="Điều khiển đọc">
            <button type="button" className="prc__tool" data-font="-1" aria-label="Giảm cỡ chữ">
              <span className="prc__toolA prc__toolA--sm">A</span>
            </button>
            <button type="button" className="prc__tool" data-font="1" aria-label="Tăng cỡ chữ">
              <span className="prc__toolA prc__toolA--lg">A</span>
            </button>
            <span className="prc__sep" aria-hidden="true" />
            <div className="prc__progress">
              <span className="prc__progressTrack">
                <span className="prc__progressFill" />
              </span>
              <span className="prc__progressText">0%</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default ReaderCard;
