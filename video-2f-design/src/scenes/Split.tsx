import { AbsoluteFill, interpolate, spring, useCurrentFrame } from "remotion";
import { CONFIG } from "../config";
import { C, FPS, H, easeOut, prog, sec } from "../lib";
import { BODY, TITLE } from "../fonts";
import { Phone } from "../components/Phone";
import { Storefront } from "../components/Storefront";

const HALF = 540;
const PHONE_W = 440;
const PHONE_H = 700;
const PHONE_TOP = 330;

/** Cena 2 — tela dividida: loja vazia x concorrente recebendo pedidos. */
export const Split: React.FC = () => {
  const f = useCurrentFrame();
  const start = sec(CONFIG.scenes.split.start);
  const T = sec(CONFIG.transitionSeconds);
  const enter = prog(f, start - T / 2, T, easeOut);
  const divider = prog(f, start + 2, 16, easeOut);

  // notificações: uma a cada 0,5 s, começando 0,45 s depois do início da cena
  const notifTimes = [0, 1, 2, 3, 4, 5].map((i) => sec(CONFIG.scenes.split.start + 0.45 + i * 0.5));
  const count = notifTimes.filter((t) => f >= t).length;

  return (
    <AbsoluteFill>
      {/* METADE ESQUERDA — loja vazia, tons apagados */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: HALF,
          height: H,
          background: "linear-gradient(180deg, #1E2330 0%, #171B25 100%)",
          transform: `translateX(${(1 - enter) * -HALF}px)`,
          overflow: "hidden",
        }}
      >
        <Label text={CONFIG.texts.splitLeftLabel} color={C.muted} />
        <Phone
          width={PHONE_W}
          height={PHONE_H}
          screen="#262B36"
          frame="#10131A"
          style={{ left: (HALF - PHONE_W) / 2, top: PHONE_TOP, filter: "saturate(0.2)" }}
        >
          <ScreenHeader title="Pedidos" color="#7D8494" />
          <div
            style={{
              position: "absolute",
              top: 300,
              width: "100%",
              textAlign: "center",
              fontFamily: BODY,
              color: "#7D8494",
              fontSize: 30,
              fontWeight: 600,
            }}
          >
            <EmptyBox />
            <div style={{ marginTop: 20 }}>Nenhum pedido</div>
          </div>
        </Phone>
        <div style={{ position: "absolute", top: 1065, left: (HALF - 420) / 2 }}>
          <Storefront width={420} variant="muted" boardText="SUA LOJA" signText="FECHADO" signAngle={2} light={0} />
        </div>
        <Stat text={CONFIG.texts.splitEmpty} color={C.muted} />
      </div>

      {/* METADE DIREITA — concorrente vendendo */}
      <div
        style={{
          position: "absolute",
          left: HALF,
          top: 0,
          width: HALF,
          height: H,
          background: `linear-gradient(180deg, ${C.offWhite} 0%, #EEE9DC 100%)`,
          transform: `translateX(${(1 - enter) * HALF}px)`,
          overflow: "hidden",
        }}
      >
        <Label text={CONFIG.texts.splitRightLabel} color={C.navy} />
        <Phone
          width={PHONE_W}
          height={PHONE_H}
          screen="#FFFFFF"
          style={{
            left: (HALF - PHONE_W) / 2,
            top: PHONE_TOP,
            transform: `rotate(${buzz(f, notifTimes)}deg)`,
          }}
        >
          <ScreenHeader title="Pedidos" color={C.navy} />
          {notifTimes.map((t, i) => {
            if (f < t) return null;
            const appear = spring({ frame: f - t, fps: FPS, config: { damping: 15, stiffness: 170 } });
            // posição na pilha (mais nova em cima)
            const idx = count - 1 - i;
            const y = 130 + idx * 132;
            const smoothY = interpolate(appear, [0, 1], [y + 60, y]);
            const pushY = idx > 0 ? pushAnim(f, notifTimes[i + idx], y - 132, y) : smoothY;
            const fade = 1; // cards antigos saem pela borda (a tela corta)
            return (
              <Notification
                key={i}
                detail={CONFIG.texts.notificationDetails[i % CONFIG.texts.notificationDetails.length]}
                style={{
                  top: idx === 0 ? smoothY : pushY,
                  opacity: Math.min(appear * 1.4, 1) * fade,
                  transform: `scale(${0.9 + 0.1 * appear})`,
                }}
              />
            );
          })}
        </Phone>
        <div style={{ position: "absolute", top: 1065, left: (HALF - 420) / 2 }}>
          <Storefront
            width={420}
            variant="bright"
            boardText="CONCORRENTE"
            signText="ABERTO"
            signAngle={3 * Math.sin(f / 7)}
            light={1}
            windowGlow={1}
          />
        </div>
        <Stat
          text={count === 0 ? "0 pedidos" : `+${count} pedido${count === 1 ? "" : "s"}`}
          color={C.navy}
          pop={count > 0 ? spring({ frame: f - notifTimes[count - 1], fps: FPS, config: { damping: 10 } }) : 1}
        />
      </div>

      {/* divisória dourada */}
      <div
        style={{
          position: "absolute",
          left: HALF - 3,
          top: 0,
          width: 6,
          height: H * divider,
          background: C.gold,
          boxShadow: `0 0 30px ${C.gold}`,
        }}
      />
    </AbsoluteFill>
  );
};

function pushAnim(f: number, t: number, from: number, to: number) {
  return interpolate(f, [t, t + 10], [from, to], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: easeOut,
  });
}

/** vibração curta do celular a cada pedido */
function buzz(f: number, times: number[]) {
  let a = 0;
  for (const t of times) {
    const d = f - t;
    if (d >= 0 && d < 8) a += Math.sin(d * 2.4) * 2.2 * (1 - d / 8);
  }
  return a;
}

const Label: React.FC<{ text: string; color: string }> = ({ text, color }) => (
  <div
    style={{
      position: "absolute",
      top: 235,
      width: "100%",
      textAlign: "center",
      fontFamily: BODY,
      fontWeight: 800,
      fontSize: 34,
      letterSpacing: "0.18em",
      textTransform: "uppercase",
      color,
    }}
  >
    {text}
  </div>
);

const Stat: React.FC<{ text: string; color: string; pop?: number }> = ({ text, color, pop = 1 }) => (
  <div
    style={{
      position: "absolute",
      top: 1440,
      width: "100%",
      textAlign: "center",
      fontFamily: TITLE,
      fontWeight: 600,
      fontSize: 58,
      color,
      transform: `scale(${0.8 + 0.2 * pop})`,
    }}
  >
    {text}
  </div>
);

const ScreenHeader: React.FC<{ title: string; color: string }> = ({ title, color }) => (
  <div
    style={{
      position: "absolute",
      top: 62,
      left: 26,
      fontFamily: TITLE,
      fontWeight: 600,
      fontSize: 44,
      color,
    }}
  >
    {title}
  </div>
);

const Notification: React.FC<{ detail: string; style: React.CSSProperties }> = ({ detail, style }) => (
  <div
    style={{
      position: "absolute",
      left: 16,
      right: 16,
      height: 116,
      borderRadius: 26,
      background: C.offWhite,
      boxShadow: "0 10px 24px rgba(18,26,46,0.14)",
      display: "flex",
      alignItems: "center",
      gap: 18,
      padding: "0 20px",
      boxSizing: "border-box",
      ...style,
    }}
  >
    <div
      style={{
        width: 64,
        height: 64,
        flexShrink: 0,
        borderRadius: 18,
        background: C.success,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <svg width={36} height={36} viewBox="0 0 24 24">
        <path d="M6 7h12l-1 13H7L6 7Z" fill="none" stroke="#fff" strokeWidth={2.2} strokeLinejoin="round" />
        <path d="M9 9V6a3 3 0 0 1 6 0v3" fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" />
      </svg>
    </div>
    <div style={{ fontFamily: BODY, lineHeight: 1.15, minWidth: 0 }}>
      <div style={{ fontWeight: 800, fontSize: 31, color: C.navy }}>{CONFIG.texts.notification}</div>
      <div style={{ fontWeight: 500, fontSize: 24, color: "#4A5468", whiteSpace: "nowrap" }}>{detail}</div>
    </div>
  </div>
);

const EmptyBox: React.FC = () => (
  <svg width={120} height={120} viewBox="0 0 24 24" style={{ display: "block", margin: "0 auto" }}>
    <path d="M3 8l9-4 9 4v9l-9 4-9-4V8Z" fill="none" stroke="#5C6372" strokeWidth={1.4} strokeLinejoin="round" />
    <path d="M3 8l9 4 9-4M12 12v9" fill="none" stroke="#5C6372" strokeWidth={1.4} />
  </svg>
);
