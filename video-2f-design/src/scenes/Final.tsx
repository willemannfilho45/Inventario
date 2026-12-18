import { Fragment } from "react";
import { AbsoluteFill, spring, useCurrentFrame } from "remotion";
import { CONFIG } from "../config";
import { C, FPS, W, easeInOut, easeOut, mix, prog, sec } from "../lib";
import { BODY } from "../fonts";
import { LogoSymbol, Wordmark } from "../components/Logo";
import { Cursor } from "../components/Cursor";
import { CLICK_TIME, wordTime } from "../timing";

const LOGO = 400;
const LOGO_TOP = 470;

/** Cena 4 — FINAL: logo se monta, nome, slogan e clique. */
export const Final: React.FC = () => {
  const f = useCurrentFrame();
  const start = sec(CONFIG.scenes.final.start);
  const T = sec(CONFIG.transitionSeconds);
  const enter = prog(f, start - T / 2, T, easeInOut);

  // montagem do símbolo
  const tl = start + 5;
  const left = prog(f, tl, 12, easeOut);
  const right = prog(f, tl + 4, 12, easeOut);
  const stem = spring({ frame: f - (tl + 10), fps: FPS, config: { damping: 11, stiffness: 160 } });
  const shine = prog(f, tl + 26, 16, (x) => x);

  // nome sincronizado com a palavra "Design" da narração
  const designAt = wordTime("final", "design", CONFIG.scenes.final.start + 0.9);
  const word = prog(f, sec(designAt) - 3, 16, easeOut);
  const rule = prog(f, sec(designAt) + 20, 14, easeOut);

  // slogan acompanha a fala "Sua loja..."
  const sloganWords = CONFIG.brand.slogan.split(" ");
  // quebra o slogan em 2 linhas equilibradas
  const half = CONFIG.brand.slogan.length / 2;
  let acc = 0;
  const breakAt = sloganWords.findIndex((w) => (acc += w.length + 1) >= half) + 1;
  const sloganStart = sec(wordTime("final", "sua", CONFIG.scenes.final.start + 1.6)) - 2;

  // clique
  const click = sec(CLICK_TIME);
  const cursorIn = prog(f, click - 22, 20, easeOut);
  const press = f >= click ? 1 - prog(f, click, 6) : prog(f, click - 3, 3);
  const ripple = prog(f, click, 20, easeOut);
  const cursorOut = prog(f, click + 16, 12);
  const target = { x: 770, y: 1248 }; // sobre a palavra "clique"
  const cx = mix(980, target.x, cursorIn);
  const cy = mix(1640, target.y, cursorIn);
  const clicked = f >= click;
  const pulse = clicked ? spring({ frame: f - click, fps: FPS, config: { damping: 9 } }) : 0;

  return (
    <AbsoluteFill style={{ transform: `translateY(${(1 - enter) * 1920}px)` }}>
      <AbsoluteFill
        style={{ background: `radial-gradient(80% 45% at 50% 38%, #1B2643 0%, ${C.navy} 60%, ${C.navyDeep} 100%)` }}
      />
      {/* brilho dourado atrás do símbolo */}
      <div
        style={{
          position: "absolute",
          left: W / 2 - 360,
          top: LOGO_TOP - 160,
          width: 720,
          height: 720,
          borderRadius: "50%",
          background: `radial-gradient(circle, rgba(217,162,58,${0.18 * stem}) 0%, rgba(217,162,58,0) 65%)`,
        }}
      />

      {/* símbolo */}
      <div style={{ position: "absolute", left: (W - LOGO) / 2, top: LOGO_TOP, width: LOGO, height: LOGO }}>
        <LogoSymbol size={LOGO} armColor={C.offWhite} leftArms={left} rightArms={right} stem={Math.min(stem, 1.05)} />
        {/* reflexo passando */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            overflow: "hidden",
            maskImage: "linear-gradient(black, black)",
            mixBlendMode: "screen",
            opacity: shine > 0 && shine < 1 ? 0.8 : 0,
          }}
        >
          <div
            style={{
              position: "absolute",
              top: -100,
              left: mix(-200, LOGO + 100, shine),
              width: 70,
              height: LOGO + 200,
              transform: "rotate(20deg)",
              background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.55), transparent)",
            }}
          />
        </div>
      </div>

      {/* nome 2F design */}
      <div
        style={{
          position: "absolute",
          top: 930,
          width: W,
          display: "flex",
          justifyContent: "center",
          overflow: "hidden",
          height: 190,
        }}
      >
        <div style={{ transform: `translateY(${(1 - word) * 100}%)`, opacity: word, paddingTop: 10 }}>
          <Wordmark fontSize={150} />
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          top: 1140,
          left: W / 2 - 90 * rule,
          width: 180 * rule,
          height: 4,
          borderRadius: 4,
          background: C.gold,
        }}
      />

      {/* slogan */}
      <div
        style={{
          position: "absolute",
          top: 1200,
          left: 90,
          width: W - 180,
          textAlign: "center",
          fontFamily: BODY,
          fontWeight: 500,
          fontSize: 66,
          lineHeight: 1.25,
          color: C.offWhite,
        }}
      >
        {sloganWords.map((w, i) => {
          const p = prog(f, sloganStart + i * 3, 12, easeOut);
          const isClick = /clique/i.test(w);
          return (
            <Fragment key={i}>
            {i === breakAt && <br />}
            <span
              key={i}
              style={{
                display: "inline-block",
                marginLeft: "0.13em",
                marginRight: "0.13em",
                opacity: p,
                transform: `translateY(${(1 - p) * 30}px) scale(${isClick ? 1 + pulse * 0.08 - (clicked ? 0.08 : 0) : 1})`,
                color: isClick && clicked ? C.gold : C.offWhite,
                
              }}
            >
              {w}
            </span>
            </Fragment>
          );
        })}
      </div>

      {/* clique */}
      {ripple > 0 && ripple < 1 && (
        <>
          {[0, 1].map((k) => {
            const r = Math.max(0, ripple - k * 0.2) / (1 - k * 0.2);
            return (
              <div
                key={k}
                style={{
                  position: "absolute",
                  left: target.x - 20 - r * 110,
                  top: target.y - 20 - r * 110,
                  width: 40 + r * 220,
                  height: 40 + r * 220,
                  borderRadius: "50%",
                  border: `5px solid ${C.gold}`,
                  opacity: (1 - r) * 0.9,
                }}
              />
            );
          })}
        </>
      )}
      {cursorIn > 0 && (
        <Cursor x={cx} y={cy} size={100} press={press} opacity={Math.min(1, cursorIn * 2) * (1 - cursorOut)} />
      )}
    </AbsoluteFill>
  );
};
