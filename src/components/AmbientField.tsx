import { useEffect, useRef } from "react";

/**
 * AmbientField
 * Clean obsidian/paper ambient layer replacing legacy abstract plate images:
 * - Subtle radial depth washes (no purple AI glow, no GetLayers images)
 * - Low-density constellation dust canvas (from threeui/constellation-field)
 * - Fixed 2% micro-grain SVG noise overlay
 * - Shared SVG <defs> for #liquid-glass-refraction (Planetary Pulse) and #lg-warp-filter (CodeFronts)
 */
export function AmbientField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let w = 0;
    let h = 0;

    interface Star {
      x: number;
      y: number;
      r: number;
      a: number;
      vx: number;
      vy: number;
    }

    let stars: Star[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(72, Math.max(28, Math.floor((w * h) / 26000)));
      stars = Array.from({ length: count }, (_, i) => ({
        x: ((i * 7919) % 997) / 997 * w,
        y: ((i * 6271) % 991) / 991 * h,
        r: (i % 3 === 0 ? 1.4 : 0.9),
        a: 0.16 + ((i % 5) * 0.08),
        vx: ((i % 2 === 0 ? 1 : -1) * 0.055),
        vy: -0.04 - (i % 4) * 0.015,
      }));
    };

    const draw = () => {
      const isLight = document.documentElement.dataset.theme === "light";
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        if (!reduce.matches) {
          s.x = (s.x + s.vx + w) % w;
          s.y = (s.y + s.vy + h) % h;
        }
        ctx.fillStyle = isLight
          ? `rgba(16, 20, 31, ${(s.a * 0.45).toFixed(2)})`
          : `rgba(243, 239, 230, ${s.a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!reduce.matches && !document.hidden) {
        raf = requestAnimationFrame(draw);
      }
    };

    resize();
    draw();

    window.addEventListener("resize", resize);
    const onVis = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !reduce.matches) {
        raf = requestAnimationFrame(draw);
      }
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        style={{
          backgroundColor: "var(--grad-base)",
          backgroundImage: [
            "radial-gradient(68vw 56vh at 16% 12%, var(--grad-sapphire), transparent 68%)",
            "radial-gradient(58vw 48vh at 84% 18%, var(--grad-amber), transparent 68%)",
            "radial-gradient(64vw 50vh at 52% 86%, var(--grad-gold), transparent 72%)",
            "radial-gradient(46vw 36vh at 50% 44%, var(--grad-cream), transparent 64%)",
            "linear-gradient(155deg, var(--grad-base) 0%, var(--grad-indigo) 52%, var(--grad-base) 100%)",
          ].join(","),
        }}
      >
        <canvas ref={canvasRef} className="block h-full w-full opacity-80" />
        <div
          className="absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
          }}
        />
      </div>

      {/* Global SVG Filters for Focal Liquid Glass Refraction (Planetary Pulse + CodeFronts) */}
      <svg aria-hidden="true" focusable="false" width="0" height="0" className="pointer-events-none fixed opacity-0">
        <defs>
          <filter id="liquid-glass-refraction" x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.012 0.015" numOctaves="2" seed="9" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="16" xChannelSelector="R" yChannelSelector="G" result="disp" />
            <feGaussianBlur in="disp" stdDeviation="0.4" />
          </filter>
          <filter id="lg-warp-filter" x="-15%" y="-15%" width="130%" height="130%">
            <feTurbulence type="fractalNoise" baseFrequency="0.014 0.022" numOctaves="2" seed="7" result="warpNoise" />
            <feDisplacementMap in="SourceGraphic" in2="warpNoise" scale="11" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>
    </>
  );
}
