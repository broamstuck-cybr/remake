import { useId, type CSSProperties, type ReactNode } from "react";
import "./storybook-hero.css";

/**
 * Storybook Hero — ported from PinUI `blocx/storybook-hero/StorybookHero.tsx` (MIT).
 *
 * Editorial header with paper grain film, masked word-by-word rise reveal
 * (`sbh__word` / `sbh__wordInner`), and un-blurring subtitle + aside slot.
 */
export interface StorybookHeroProps {
  kicker?: string;
  title: string;
  subtitle?: string;
  children?: ReactNode;
}

export function StorybookHero({ kicker, title, subtitle, children }: StorybookHeroProps) {
  const titleId = useId();
  const words = title.trim().split(/\s+/).filter(Boolean);

  return (
    <section className="relative mx-auto w-full max-w-7xl py-4" aria-labelledby={titleId}>
      <div className="glass-tray">
        <div className="sbh">
          <div className="sbh__grain" aria-hidden="true" />
          <div className="sbh__glow" aria-hidden="true" />

          <div className="sbh__content">
            <div className="sbh__main">
              {kicker && <p className="sbh__kicker">{kicker}</p>}

              <h1 id={titleId} className="sbh__title">
                {words.map((word, i) => (
                  <span key={`${word}-${i}`} className="sbh__word">
                    <span className="sbh__wordInner" style={{ "--i": i } as CSSProperties}>
                      {word}
                    </span>
                  </span>
                ))}
              </h1>

              {subtitle && <p className="sbh__sub">{subtitle}</p>}
            </div>

            {children && <div className="sbh__aside">{children}</div>}
          </div>
        </div>
      </div>
    </section>
  );
}

export default StorybookHero;
