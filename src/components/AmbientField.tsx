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
            "radial-gradient(64vw 52vh at 14% 10%, var(--grad-sapphire), transparent 64%)",
            "radial-gradient(56vw 46vh at 88% 16%, var(--grad-amber), transparent 64%)",
            "radial-gradient(62vw 52vh at 24% 78%, var(--grad-gold), transparent 68%)",
            "radial-gradient(58vw 48vh at 82% 84%, var(--grad-sapphire), transparent 68%)",
            "radial-gradient(48vw 36vh at 50% 42%, var(--grad-cream), transparent 62%)",
            "linear-gradient(142deg, var(--grad-base) 0%, var(--grad-indigo) 48%, var(--grad-base) 100%)",
          ].join(","),
        }}
      >
        {/* Oblique Silk Aurora Ribbons (Mesh Aurora depth behind frosted glass) */}
        <div
          className="absolute -inset-x-[15%] top-[8%] h-[42vh] -rotate-6 opacity-80 blur-3xl"
          style={{
            background:
              "linear-gradient(95deg, transparent 5%, var(--grad-sapphire) 32%, var(--grad-gold) 58%, var(--grad-amber) 86%, transparent 98%)",
          }}
        />
        <div
          className="absolute -inset-x-[12%] bottom-[6%] h-[36vh] rotate-3 opacity-70 blur-3xl"
          style={{
            background:
              "linear-gradient(105deg, transparent 8%, var(--grad-gold) 28%, var(--grad-sapphire) 58%, var(--grad-amber) 84%, transparent 96%)",
          }}
        />
        <canvas ref={canvasRef} className="relative z-[1] block h-full w-full opacity-75" />
        <div
          className="absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
          }}
        />
      </div>

      {/* Global SVG Filters for Focal Liquid Glass Chromatic Dispersion (Planetary Pulse + CodeFronts) */}
      <svg aria-hidden="true" focusable="false" width="0" height="0" className="pointer-events-none fixed opacity-0">
        <defs>
          <filter id="liquid-glass-refraction" x="-30%" y="-30%" width="160%" height="160%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.012 0.015" numOctaves="3" result="noise" />
            <feColorMatrix
              in="SourceAlpha"
              type="matrix"
              result="boosted_alpha"
              values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 100 0"
            />
            <feGaussianBlur in="boosted_alpha" stdDeviation="45" result="blurred_alpha" />
            <feComponentTransfer in="blurred_alpha" result="edge_mask">
              <feFuncA type="linear" slope="-1.3" intercept="1" />
            </feComponentTransfer>
            <feComposite in="noise" in2="edge_mask" operator="arithmetic" k1="1" k2="0" k3="0" k4="0" result="masked_noise" />
            <feDisplacementMap in="SourceGraphic" in2="masked_noise" scale="65" xChannelSelector="R" yChannelSelector="G" result="red_displaced" />
            <feColorMatrix in="red_displaced" type="matrix" result="red" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" />
            <feDisplacementMap in="SourceGraphic" in2="masked_noise" scale="56" xChannelSelector="R" yChannelSelector="G" result="green_displaced" />
            <feColorMatrix in="green_displaced" type="matrix" result="green" values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0" />
            <feDisplacementMap in="SourceGraphic" in2="masked_noise" scale="47" xChannelSelector="R" yChannelSelector="G" result="blue_displaced" />
            <feColorMatrix in="blue_displaced" type="matrix" result="blue" values="0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0" />
            <feBlend in="red" in2="green" mode="screen" result="rg" />
            <feBlend in="rg" in2="blue" mode="screen" result="chromatic_dispersion" />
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
