import { AbsoluteFill, interpolate, random, spring, useCurrentFrame } from "remotion";
import { CONFIG } from "../config";
import { C, FPS, W, easeIn, easeInOut, easeOut, prog, sec } from "../lib";
import { BODY, TITLE } from "../fonts";
import { GoldPill } from "../components/Pill";
import { Phone } from "../components/Phone";

const PUSH = 12; // frames da transição entre mini-cenas

/** Cena 3 — três mini-cenas: SITES, CARDÁPIOS DIGITAIS, ARTES. */
export const Services: React.FC = () => {
  const f = useCurrentFrame();
  const start = sec(CONFIG.scenes.services.start);
  const end = sec(CONFIG.scenes.services.end);
  const T = sec(CONFIG.transitionSeconds);

  // entrada: máscara circular abrindo do centro
  const reveal = prog(f, start - T / 2, T, easeInOut);
  // saída: sobe e escurece enquanto o final entra por baixo
  const exit = prog(f, end - T / 2, T, easeIn);

  const items = CONFIG.texts.services;
  const scenes = [Sites, Menu, Arts];

  return (
    <AbsoluteFill
      style={{
        clipPath: `circle(${reveal * 130}% at 50% 50%)`,
        transform: `translateY(${-exit * 260}px)`,
        filter: `brightness(${1 - exit * 0.5})`,
      }}
    >
      <AbsoluteFill
        style={{ background: `radial-gradient(110% 60% at 50% 55%, ${C.navySoft} 0%, ${C.navy} 60%, ${C.navyDeep} 100%)` }}
      />
      {items.map((it, i) => {
        const s = sec(it.start);
        const e = sec(it.end);
        const isFirst = i === 0;
        const isLast = i === items.length - 1;
        if (f < s - PUSH || f > e + PUSH) return null;
        const inP = isFirst ? 1 : prog(f, s - PUSH / 2, PUSH, easeInOut);
        const outP = isLast ? 0 : prog(f, e - PUSH / 2, PUSH, easeInOut);
        const x = (1 - inP) * W - outP * W;
        const Scene = scenes[i];
        const pillIn = prog(f, s + (isFirst ? 2 : 0), 12, easeOut);
        return (
          <AbsoluteFill key={it.label} style={{ transform: `translateX(${x}px)` }}>
            {/* número grande de fundo */}
            <div
              style={{
                position: "absolute",
                right: 40,
                top: 1380,
                fontFamily: TITLE,
                fontWeight: 700,
                fontSize: 300,
                lineHeight: 1,
                color: "transparent",
                WebkitTextStroke: `2px rgba(217,162,58,0.18)`,
              }}
            >
              0{i + 1}
            </div>
            <div
              style={{
                position: "absolute",
                top: 250,
                width: W,
                display: "flex",
                justifyContent: "center",
                transform: `translateY(${(1 - pillIn) * 40}px) scale(${0.9 + 0.1 * pillIn})`,
                opacity: pillIn,
              }}
            >
              <GoldPill text={it.label} fontSize={it.label.length > 12 ? 46 : 54} />
            </div>
            <Scene f={f - s} />
          </AbsoluteFill>
        );
      })}
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- SITES */

const Sites: React.FC<{ f: number }> = ({ f }) => {
  const appear = spring({ frame: f, fps: FPS, config: { damping: 16, stiffness: 120 } });
  const SW = 900;
  const SH = 580;
  const nav = prog(f, 6, 10);
  const hero = prog(f, 10, 12);
  const btn = prog(f, 16, 10);
  const cards = [0, 1, 2].map((i) => spring({ frame: f - 18 - i * 3, fps: FPS, config: { damping: 13 } }));
  const cardColors = [C.gold, "#E9785E", "#5B8DEF"];
  return (
    <div
      style={{
        position: "absolute",
        left: (W - 980) / 2,
        top: 540,
        width: 980,
        transform: `translateY(${(1 - appear) * 120}px) scale(${0.85 + 0.15 * appear})`,
        opacity: Math.min(1, appear * 1.5),
      }}
    >
      {/* tela */}
      <div
        style={{
          margin: "0 auto",
          width: SW + 36,
          height: SH + 36,
          background: "#0A0F1C",
          borderRadius: 28,
          padding: 18,
          boxSizing: "border-box",
          boxShadow: "0 50px 90px rgba(0,0,0,0.45), inset 0 0 0 2px rgba(255,255,255,0.08)",
        }}
      >
        <div style={{ position: "relative", width: SW, height: SH, background: C.offWhite, borderRadius: 10, overflow: "hidden" }}>
          {/* navbar */}
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: 70,
              background: C.navy,
              transform: `translateY(${(nav - 1) * 70}px)`,
              display: "flex",
              alignItems: "center",
              padding: "0 30px",
              gap: 14,
            }}
          >
            <div style={{ width: 26, height: 26, borderRadius: 99, background: C.gold }} />
            <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 24, color: C.offWhite, letterSpacing: "0.12em" }}>SUA LOJA</div>
            <div style={{ flex: 1 }} />
            {[70, 60, 80].map((w, i) => (
              <div key={i} style={{ width: w, height: 10, borderRadius: 9, background: "rgba(247,245,239,0.5)", marginLeft: 16 }} />
            ))}
          </div>
          {/* hero */}
          <div style={{ position: "absolute", top: 100, left: 40, width: 420, opacity: hero, transform: `translateX(${(1 - hero) * -40}px)` }}>
            <div style={{ fontFamily: TITLE, fontWeight: 600, fontSize: 54, lineHeight: 1.05, color: C.navy }}>
              Nova coleção
            </div>
            <div style={{ marginTop: 18, width: 340, height: 12, borderRadius: 9, background: "#C9C4B5" }} />
            <div style={{ marginTop: 12, width: 260, height: 12, borderRadius: 9, background: "#C9C4B5" }} />
            <div
              style={{
                marginTop: 26,
                width: 210 * btn,
                height: 58,
                borderRadius: 99,
                background: C.gold,
                overflow: "hidden",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: BODY,
                fontWeight: 800,
                fontSize: 24,
                color: C.navy,
                whiteSpace: "nowrap",
              }}
            >
              Comprar agora
            </div>
          </div>
          <div
            style={{
              position: "absolute",
              top: 100,
              right: 40,
              width: 360,
              height: 220,
              borderRadius: 18,
              background: `linear-gradient(135deg, ${C.navy} 0%, ${C.navySoft} 100%)`,
              opacity: hero,
              transform: `scale(${0.9 + 0.1 * hero})`,
              overflow: "hidden",
            }}
          >
            <div style={{ position: "absolute", width: 180, height: 180, borderRadius: 99, background: C.gold, right: -30, bottom: -60 }} />
            <div style={{ position: "absolute", width: 90, height: 90, borderRadius: 20, background: C.offWhite, left: 50, top: 60, transform: "rotate(12deg)" }} />
          </div>
          {/* produtos */}
          {cards.map((p, i) => (
            <div
              key={i}
              style={{
                position: "absolute",
                top: 350,
                left: 40 + i * 280,
                width: 260,
                height: 200,
                borderRadius: 18,
                background: "#FFFFFF",
                boxShadow: "0 10px 24px rgba(18,26,46,0.12)",
                transform: `translateY(${(1 - p) * 60}px) scale(${0.7 + 0.3 * p})`,
                opacity: Math.min(1, p * 1.5),
                overflow: "hidden",
              }}
            >
              <div style={{ height: 110, background: cardColors[i], opacity: 0.9 }} />
              <div style={{ margin: "16px 18px 0", width: 150, height: 12, borderRadius: 9, background: "#C9C4B5" }} />
              <div style={{ margin: "12px 18px 0", fontFamily: BODY, fontWeight: 800, fontSize: 26, color: C.navy }}>
                R$ {[49, 89, 129][i]},90
              </div>
            </div>
          ))}
        </div>
      </div>
      {/* base do notebook */}
      <div
        style={{
          margin: "0 auto",
          width: 980,
          height: 34,
          background: "linear-gradient(180deg, #2A3452 0%, #161D31 100%)",
          borderRadius: "0 0 30px 30px",
          position: "relative",
        }}
      >
        <div style={{ position: "absolute", left: "50%", top: 0, width: 160, height: 12, transform: "translateX(-50%)", background: "#0E1424", borderRadius: "0 0 12px 12px" }} />
      </div>
      <div style={{ margin: "26px auto 0", width: 760, height: 30, borderRadius: "50%", background: "rgba(0,0,0,0.35)", filter: "blur(14px)" }} />
    </div>
  );
};

/* ------------------------------------------------------- CARDÁPIOS DIGITAIS */

const MENU = [
  { name: "Pizza Margherita", price: "39,90", color: "#E9785E" },
  { name: "Burger da Casa", price: "32,00", color: C.gold },
  { name: "Salada Fresh", price: "24,50", color: C.success },
  { name: "Suco Natural", price: "12,00", color: "#F2B84B" },
];

const Menu: React.FC<{ f: number }> = ({ f }) => {
  const table = prog(f, 0, 14);
  const qr = spring({ frame: f - 3, fps: FPS, config: { damping: 14 } });
  const phone = spring({ frame: f - 6, fps: FPS, config: { damping: 16, stiffness: 110 } });
  const scan = prog(f, 4, 10, (x) => x);
  const sheet = prog(f, 14, 12, easeOut);
  return (
    <>
      {/* mesa */}
      <div
        style={{
          position: "absolute",
          left: 40,
          right: 40,
          top: 1230,
          height: 190,
          borderRadius: 36,
          background: "linear-gradient(180deg, #2B3656 0%, #1A2238 100%)",
          borderTop: `6px solid ${C.gold}`,
          transform: `scaleX(${0.6 + 0.4 * table})`,
          opacity: table,
        }}
      />
      {/* display com QR code */}
      <div
        style={{
          position: "absolute",
          left: 80,
          top: 820,
          width: 330,
          height: 430,
          borderRadius: 24,
          background: C.offWhite,
          boxShadow: "0 30px 60px rgba(0,0,0,0.4)",
          transform: `translateY(${(1 - qr) * 160}px) rotate(${(1 - qr) * -8 - 3}deg)`,
          opacity: Math.min(1, qr * 1.5),
          textAlign: "center",
          paddingTop: 30,
          boxSizing: "border-box",
        }}
      >
        <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 24, letterSpacing: "0.1em", color: C.navy }}>CARDÁPIO</div>
        <div style={{ position: "relative", width: 240, height: 240, margin: "22px auto 0" }}>
          <QR size={240} />
          <div
            style={{
              position: "absolute",
              left: -10,
              right: -10,
              top: scan * 240 - 3,
              height: 6,
              background: C.gold,
              boxShadow: `0 0 20px ${C.gold}`,
              opacity: scan > 0 && scan < 1 ? 1 : 0,
            }}
          />
        </div>
        <div style={{ marginTop: 22, fontFamily: BODY, fontWeight: 600, fontSize: 22, color: "#4A5468" }}>Aponte a câmera</div>
      </div>
      {/* celular */}
      <Phone
        width={460}
        height={860}
        screen="#0E1424"
        style={{
          left: 520,
          top: 420,
          transform: `translateX(${(1 - phone) * 300}px) rotate(${4 - 4 * phone}deg)`,
          opacity: Math.min(1, phone * 1.5),
        }}
      >
        {/* visor da câmera */}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg,#1B2438,#0E1424)" }}>
          <div style={{ position: "absolute", left: 90, top: 260, width: 250, height: 250 }}>
            {[0, 1, 2, 3].map((k) => (
              <div
                key={k}
                style={{
                  position: "absolute",
                  width: 60,
                  height: 60,
                  borderColor: C.gold,
                  borderStyle: "solid",
                  borderWidth: 0,
                  ...(k === 0 && { left: 0, top: 0, borderLeftWidth: 7, borderTopWidth: 7, borderTopLeftRadius: 18 }),
                  ...(k === 1 && { right: 0, top: 0, borderRightWidth: 7, borderTopWidth: 7, borderTopRightRadius: 18 }),
                  ...(k === 2 && { left: 0, bottom: 0, borderLeftWidth: 7, borderBottomWidth: 7, borderBottomLeftRadius: 18 }),
                  ...(k === 3 && { right: 0, bottom: 0, borderRightWidth: 7, borderBottomWidth: 7, borderBottomRightRadius: 18 }),
                }}
              />
            ))}
          </div>
        </div>
        {/* cardápio deslizando */}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: "100%",
            background: C.offWhite,
            borderRadius: "34px 34px 0 0",
            transform: `translateY(${(1 - sheet) * 100}%)`,
            padding: "80px 28px 0",
            boxSizing: "border-box",
          }}
        >
          <div style={{ fontFamily: TITLE, fontWeight: 600, fontSize: 50, color: C.navy }}>Cardápio</div>
          <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
            {["Pratos", "Bebidas", "Doces"].map((c, i) => (
              <div
                key={c}
                style={{
                  fontFamily: BODY,
                  fontWeight: 700,
                  fontSize: 20,
                  padding: "9px 16px",
                  borderRadius: 99,
                  background: i === 0 ? C.navy : "#E6E1D3",
                  color: i === 0 ? C.offWhite : C.navy,
                }}
              >
                {c}
              </div>
            ))}
          </div>
          {MENU.map((m, i) => {
            const p = prog(f, 18 + i * 2, 9);
            return (
              <div
                key={m.name}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                  marginTop: 20,
                  padding: 14,
                  borderRadius: 20,
                  background: "#FFFFFF",
                  boxShadow: "0 6px 16px rgba(18,26,46,0.08)",
                  opacity: p,
                  transform: `translateY(${(1 - p) * 30}px)`,
                }}
              >
                <div style={{ width: 70, height: 70, borderRadius: 16, background: m.color, flexShrink: 0 }} />
                <div style={{ fontFamily: BODY, flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 25, color: C.navy, whiteSpace: "nowrap" }}>{m.name}</div>
                  <div style={{ fontWeight: 800, fontSize: 23, color: "#9A6B14", marginTop: 4 }}>R$ {m.price}</div>
                </div>
              </div>
            );
          })}
        </div>
      </Phone>
    </>
  );
};

const QR: React.FC<{ size: number }> = ({ size }) => {
  const n = 21;
  const cell = size / n;
  const finder = (x: number, y: number) =>
    x < 7 && y < 7 ? [x, y] : x >= n - 7 && y < 7 ? [x - (n - 7), y] : x < 7 && y >= n - 7 ? [x, y - (n - 7)] : null;
  const rects: React.ReactNode[] = [];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const fd = finder(x, y);
      let on: boolean;
      if (fd) {
        const [a, b] = fd;
        on = a === 0 || a === 6 || b === 0 || b === 6 || (a >= 2 && a <= 4 && b >= 2 && b <= 4);
      } else {
        on = random(`qr-${x}-${y}`) > 0.52;
      }
      if (on) rects.push(<rect key={`${x}-${y}`} x={x * cell} y={y * cell} width={cell + 0.3} height={cell + 0.3} />);
    }
  }
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill={C.navy}>
      {rects}
    </svg>
  );
};

/* ---------------------------------------------------------------- ARTES */

const POSTS: { text: string; bg: string; fg: string; size: number }[] = [
  { text: "-30%", bg: C.gold, fg: C.navy, size: 66 },
  { text: "PROMO", bg: "#E0543F", fg: "#FFFFFF", size: 44 },
  { text: "NOVO", bg: C.navy, fg: C.gold, size: 50 },
  { text: "FRETE\nGRÁTIS", bg: C.success, fg: "#FFFFFF", size: 34 },
  { text: "-50%", bg: "#5B8DEF", fg: "#FFFFFF", size: 66 },
  { text: "PROMO", bg: C.navy, fg: C.offWhite, size: 44 },
  { text: "LEVE 3\nPAGUE 2", bg: C.navySoft, fg: C.offWhite, size: 32 },
  { text: "-20%", bg: "#E9785E", fg: "#FFFFFF", size: 66 },
  { text: "OFERTA", bg: C.gold, fg: C.navy, size: 40 },
];

const Arts: React.FC<{ f: number }> = ({ f }) => {
  const phone = spring({ frame: f, fps: FPS, config: { damping: 16, stiffness: 120 } });
  const PW = 640;
  const PH = 900;
  const inner = PW - 2 * Math.round(PW * 0.035); // largura útil da tela
  const grid = (inner - 2 * 14 - 8) / 3; // tamanho de cada post
  return (
    <Phone
      width={PW}
      height={PH}
      screen="#FFFFFF"
      style={{
        left: (W - PW) / 2,
        top: 470,
        transform: `translateY(${(1 - phone) * 200}px) scale(${0.9 + 0.1 * phone})`,
        opacity: Math.min(1, phone * 1.5),
      }}
    >
      {/* cabeçalho do perfil */}
      <div style={{ position: "absolute", top: 70, left: 26, right: 26, display: "flex", alignItems: "center", gap: 22 }}>
        <div
          style={{
            width: 110,
            height: 110,
            borderRadius: 99,
            padding: 5,
            background: `conic-gradient(${C.gold}, #E0543F, ${C.gold})`,
            boxSizing: "border-box",
          }}
        >
          <div style={{ width: "100%", height: "100%", borderRadius: 99, background: C.navy, border: "4px solid #fff", boxSizing: "border-box" }} />
        </div>
        <div style={{ fontFamily: BODY, color: C.navy }}>
          <div style={{ fontWeight: 800, fontSize: 32 }}>@sualoja</div>
          <div style={{ display: "flex", gap: 22, marginTop: 8, fontSize: 21, fontWeight: 500, color: "#4A5468" }}>
            <span>
              <b style={{ color: C.navy }}>{Math.round(interpolate(f, [8, 50], [12, 18], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }))}</b> posts
            </span>
            <span>
              <b style={{ color: C.navy }}>{(interpolate(f, [8, 50], [1.2, 3.8], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })).toFixed(1).replace(".", ",")} mil</b> seguidores
            </span>
          </div>
        </div>
      </div>
      <div style={{ position: "absolute", top: 210, left: 0, right: 0, height: 2, background: "#ECE8DD" }} />
      {/* grade 3x3 */}
      {Array.from({ length: 9 }, (_, k) => {
        const col = k % 3;
        const row = Math.floor(k / 3);
        const x = 14 + col * (grid + 4);
        const y = 232 + row * (grid + 4);
        const post = k < POSTS.length ? POSTS[k] : null;
        const t = 5 + k * 3;
        const p = post ? spring({ frame: f - t, fps: FPS, config: { damping: 12, stiffness: 140 } }) : 0;
        const fromX = (random(`px${k}`) - 0.5) * 700;
        const fromY = -500 - random(`py${k}`) * 300;
        const rot = (random(`pr${k}`) - 0.5) * 50;
        return (
          <div key={k} style={{ position: "absolute", left: x, top: y, width: grid, height: grid, zIndex: post && f >= t && p < 0.98 ? 20 - k : 1 }}>
            <div style={{ position: "absolute", inset: 0, borderRadius: 6, background: "#F0EDE4" }} />
            {post && f >= t && (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  borderRadius: 6,
                  background: post.bg,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  textAlign: "center",
                  whiteSpace: "pre-line",
                  fontFamily: post.text.startsWith("-") ? TITLE : BODY,
                  fontWeight: post.text.startsWith("-") ? 700 : 800,
                  fontSize: post.size,
                  lineHeight: 1.05,
                  color: post.fg,
                  transform: `translate(${(1 - p) * fromX}px, ${(1 - p) * fromY}px) rotate(${(1 - p) * rot}deg) scale(${1 + (1 - p) * 0.5})`,
                  boxShadow: p < 0.95 ? "0 30px 50px rgba(0,0,0,0.3)" : "none",
                }}
              >
                {post.text}
              </div>
            )}
          </div>
        );
      })}
      {/* curtida */}
      <Heart f={f - 40} />
    </Phone>
  );
};

const Heart: React.FC<{ f: number }> = ({ f }) => {
  if (f < 0) return null;
  const p = spring({ frame: f, fps: FPS, config: { damping: 8 } });
  const fade = 1 - prog(f, 16, 10);
  return (
    <svg
      width={180}
      height={180}
      viewBox="0 0 24 24"
      style={{
        position: "absolute",
        left: "50%",
        top: 440,
        transform: `translateX(-50%) scale(${p})`,
        opacity: fade,
        filter: "drop-shadow(0 10px 20px rgba(0,0,0,0.3))",
      }}
    >
      <path
        d="M12 21s-7.5-4.6-9.6-9.2C.8 8.2 3 4.5 6.6 4.5c2 0 3.6 1.1 5.4 3.1 1.8-2 3.4-3.1 5.4-3.1 3.6 0 5.8 3.7 4.2 7.3C19.5 16.4 12 21 12 21Z"
        fill="#FFFFFF"
      />
    </svg>
  );
};
