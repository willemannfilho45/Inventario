import { C } from "../lib";
import { BODY } from "../fonts";

type Variant = "night" | "muted" | "bright";

const PALETTES: Record<
  Variant,
  { wall: string; board: string; boardText: string; stripeA: string; stripeB: string; window: string; door: string; frame: string; signBg: string; signText: string; shadow: string }
> = {
  night: {
    wall: "#26314F",
    board: "#1C2540",
    boardText: "#5C6784",
    stripeA: "#9C7A3A",
    stripeB: "#39445F",
    window: "#0D1322",
    door: "#141B2E",
    frame: "#3A4666",
    signBg: C.alert,
    signText: C.offWhite,
    shadow: "rgba(0,0,0,0.45)",
  },
  muted: {
    wall: "#3A404D",
    board: "#2E333E",
    boardText: "#6B7180",
    stripeA: "#5C626E",
    stripeB: "#474C57",
    window: "#22262E",
    door: "#2A2E37",
    frame: "#545A67",
    signBg: "#6E7380",
    signText: "#C9CCD3",
    shadow: "rgba(0,0,0,0.35)",
  },
  bright: {
    wall: "#FFFFFF",
    board: C.navy,
    boardText: C.offWhite,
    stripeA: C.gold,
    stripeB: "#FFFFFF",
    window: "#FFE7B3",
    door: "#2B3A5E",
    frame: C.navy,
    signBg: C.success,
    signText: "#FFFFFF",
    shadow: "rgba(18,26,46,0.18)",
  },
};

/**
 * Fachada de loja em SVG (viewBox 400x360).
 * - signAngle: rotação (graus) da placa pendurada
 * - light: 0→1 intensidade da luminária (para piscar)
 */
export const Storefront: React.FC<{
  width: number;
  variant: Variant;
  boardText: string;
  signText: string;
  signAngle?: number;
  light?: number;
  windowGlow?: number;
}> = ({ width, variant, boardText, signText, signAngle = 0, light = 0, windowGlow = 0 }) => {
  const p = PALETTES[variant];
  const stripes = 8;
  const sw = 340 / stripes;
  const scallops = Array.from({ length: stripes }, (_, i) => i);
  const lampColor = variant === "bright" ? "#FFD36B" : "#FFC85A";
  return (
    <svg width={width} height={(width * 360) / 400} viewBox="0 0 400 360" style={{ overflow: "visible" }}>
      <defs>
        <radialGradient id={`glow-${variant}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={lampColor} stopOpacity={0.85} />
          <stop offset="1" stopColor={lampColor} stopOpacity={0} />
        </radialGradient>
      </defs>
      {/* sombra no chão */}
      <ellipse cx={200} cy={346} rx={190} ry={12} fill={p.shadow} />
      {/* corpo */}
      <rect x={40} y={100} width={320} height={242} rx={6} fill={p.wall} />
      {/* letreiro */}
      <rect x={28} y={46} width={344} height={62} rx={10} fill={p.board} />
      <text
        x={200}
        y={88}
        textAnchor="middle"
        fontFamily={BODY}
        fontWeight={800}
        fontSize={28}
        letterSpacing={6}
        fill={p.boardText}
      >
        {boardText}
      </text>
      {/* toldo listrado com recortes */}
      {scallops.map((i) => (
        <g key={i}>
          <rect x={30 + i * sw} y={108} width={sw} height={34} fill={i % 2 === 0 ? p.stripeA : p.stripeB} />
          <path
            d={`M${30 + i * sw} 142 A${sw / 2} ${sw / 2.6} 0 0 0 ${30 + (i + 1) * sw} 142 Z`}
            fill={i % 2 === 0 ? p.stripeA : p.stripeB}
          />
        </g>
      ))}
      {/* vitrine */}
      <rect x={64} y={186} width={140} height={118} rx={6} fill={p.frame} />
      <rect x={72} y={194} width={124} height={102} rx={3} fill={p.window} />
      {windowGlow > 0 && <rect x={72} y={194} width={124} height={102} rx={3} fill={lampColor} opacity={windowGlow * 0.35} />}
      <path d="M86 280 L132 206" stroke="#FFFFFF" strokeOpacity={0.12} strokeWidth={8} strokeLinecap="round" />
      <path d="M110 286 L146 228" stroke="#FFFFFF" strokeOpacity={0.08} strokeWidth={5} strokeLinecap="round" />
      {/* porta */}
      <rect x={230} y={182} width={104} height={160} rx={6} fill={p.frame} />
      <rect x={238} y={190} width={88} height={152} rx={3} fill={p.door} />
      <circle cx={314} cy={272} r={5} fill={p.frame} />
      {/* luminária */}
      <rect x={279} y={154} width={6} height={18} fill={p.frame} />
      <path d="M266 172 H298 L292 182 H272 Z" fill={p.frame} />
      <circle cx={282} cy={186} r={60} fill={`url(#glow-${variant})`} opacity={light} />
      <circle cx={282} cy={185} r={6} fill={lampColor} opacity={0.25 + light * 0.75} />
      {/* placa pendurada */}
      <g transform={`rotate(${signAngle} 282 204)`}>
        <line x1={252} y1={204} x2={262} y2={228} stroke={p.frame} strokeWidth={2.5} />
        <line x1={312} y1={204} x2={302} y2={228} stroke={p.frame} strokeWidth={2.5} />
        <circle cx={282} cy={204} r={4} fill={p.frame} />
        <rect x={226} y={226} width={112} height={42} rx={7} fill={p.signBg} />
        <text
          x={282}
          y={254}
          textAnchor="middle"
          fontFamily={BODY}
          fontWeight={800}
          fontSize={signText.length > 7 ? 19 : 21}
          letterSpacing={2}
          fill={p.signText}
        >
          {signText}
        </text>
      </g>
    </svg>
  );
};
