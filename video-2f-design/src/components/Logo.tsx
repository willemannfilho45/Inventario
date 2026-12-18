import { C } from "../lib";
import { TITLE } from "../fonts";
import { CONFIG } from "../config";

/**
 * Símbolo 2F (viewBox 0 0 120 120): dois "F" espelhados dividindo a mesma haste.
 * Cada peça recebe um progresso 0→1 para a animação de montagem.
 */
export const LogoSymbol: React.FC<{
  size: number;
  armColor?: string;
  leftArms?: number; // 0→1 braços esquerdos deslizam da esquerda
  rightArms?: number; // 0→1 braços direitos deslizam da direita
  stem?: number; // 0→1 haste desce
}> = ({ size, armColor = C.offWhite, leftArms = 1, rightArms = 1, stem = 1 }) => {
  const slide = (p: number, dist: number) => (1 - p) * dist;
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" style={{ overflow: "visible" }}>
      <g opacity={leftArms} transform={`translate(${slide(leftArms, -40)} 0)`}>
        <rect x={17} y={16} width={43} height={11} rx={2} fill={armColor} />
        <rect x={29} y={52} width={31} height={11} rx={2} fill={armColor} />
      </g>
      <g opacity={rightArms} transform={`translate(${slide(rightArms, 40)} 0)`}>
        <rect x={60} y={16} width={43} height={11} rx={2} fill={C.gold} />
        <rect x={60} y={52} width={31} height={11} rx={2} fill={C.gold} />
      </g>
      {/* Haste por cima dos braços: topo reto, base arredondada (rx 2) */}
      <g opacity={Math.min(1, stem * 2)} transform={`translate(0 ${slide(stem, -70)})`}>
        <path d="M54 16 H66 V102 A2 2 0 0 1 64 104 H56 A2 2 0 0 1 54 102 Z" fill={C.gold} />
      </g>
    </svg>
  );
};

export const Wordmark: React.FC<{ fontSize: number }> = ({ fontSize }) => (
  <div
    style={{
      fontFamily: TITLE,
      color: C.gold,
      fontSize,
      lineHeight: 1,
      whiteSpace: "nowrap",
      letterSpacing: "-0.01em",
    }}
  >
    <span style={{ fontWeight: 600 }}>{CONFIG.brand.name2F}</span>{" "}
    <span style={{ fontWeight: 600, fontStyle: "italic" }}>{CONFIG.brand.nameDesign}</span>
  </div>
);
