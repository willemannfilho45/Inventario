import { AbsoluteFill, random, useCurrentFrame } from "remotion";
import { CONFIG } from "../config";
import { C, W, easeIn, easeOut, prog, sec } from "../lib";
import { TITLE } from "../fonts";
import { Storefront } from "../components/Storefront";

/** Cena 1 — GANCHO: loja fechada à noite, placa balançando, luz piscando, zoom rápido. */
export const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const end = sec(CONFIG.scenes.hook.end);
  const T = sec(CONFIG.transitionSeconds);

  // zoom rápido de entrada + leve aproximação contínua
  const zoomIn = prog(f, 0, 16, easeOut);
  const storeScale = 1.7 - 0.7 * zoomIn + 0.06 * prog(f, 16, end, (x) => x);

  // placa balançando (amortecida, nunca para totalmente)
  const signAngle = 16 * Math.sin((2 * Math.PI * f) / 24) * Math.exp(-f / 55) + 4 * Math.sin((2 * Math.PI * f) / 30);

  // luz piscando (determinístico)
  const flick = random(`flick-${Math.floor(f / 2)}`);
  const light = flick > 0.72 ? 0.08 : flick > 0.6 ? 0.45 : 0.95;

  // saída: zoom-through
  const out = prog(f, end - T / 2, T, easeIn);

  // título palavra por palavra
  const lines = splitTitle(CONFIG.texts.hookTitle);
  let wi = 0;

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(120% 70% at 50% 60%, ${C.navySoft} 0%, ${C.navy} 55%, ${C.navyDeep} 100%)`,
        transform: `scale(${1 + out * 0.5})`,
        opacity: 1 - out,
        filter: `blur(${out * 12}px)`,
      }}
    >
      {/* grade sutil de pontos */}
      <AbsoluteFill
        style={{
          backgroundImage: `radial-gradient(rgba(247,245,239,0.07) 2px, transparent 2px)`,
          backgroundSize: "54px 54px",
          maskImage: "radial-gradient(70% 60% at 50% 60%, black, transparent)",
        }}
      />

      {/* título */}
      <div style={{ position: "absolute", top: 290, left: 70, width: W - 140, textAlign: "center" }}>
        {lines.map((line, li) => (
          <div key={li} style={{ display: "block", lineHeight: 1.08 }}>
            {line.map((word) => {
              const i = wi++;
              const p = prog(f, 3 + i * 3, 14, easeOut);
              const isKey = /internet/i.test(word);
              return (
                <span
                  key={word + i}
                  style={{ display: "inline-block", overflow: "hidden", verticalAlign: "top", padding: "0.02em 0.02em 0.1em", margin: "0 16px" }}
                >
                  <span
                    style={{
                      display: "inline-block",
                      transform: `translateY(${(1 - p) * 110}%)`,
                      fontFamily: TITLE,
                      fontWeight: 600,
                      fontStyle: isKey ? "italic" : "normal",
                      fontSize: 124,
                      letterSpacing: "-0.02em",
                      color: isKey ? C.gold : C.offWhite,
                    }}
                  >
                    {word}
                  </span>
                </span>
              );
            })}
          </div>
        ))}
      </div>

      {/* loja */}
      <div
        style={{
          position: "absolute",
          left: 0,
          width: W,
          top: 830,
          display: "flex",
          justifyContent: "center",
          transform: `scale(${storeScale})`,
          transformOrigin: "50% 60%",
          opacity: prog(f, 0, 6),
        }}
      >
        <Storefront
          width={800}
          variant="night"
          boardText="SUA LOJA"
          signText={CONFIG.texts.hookSign}
          signAngle={signAngle}
          light={light}
          windowGlow={0}
        />
      </div>
    </AbsoluteFill>
  );
};

/** Quebra o título em linhas equilibradas (~12 caracteres por linha). */
function splitTitle(text: string): string[][] {
  const words = text.split(" ");
  const lines: string[][] = [[]];
  for (const w of words) {
    const cur = lines[lines.length - 1];
    if (cur.join(" ").length + w.length > 13 && cur.length) lines.push([w]);
    else cur.push(w);
  }
  return lines;
}
