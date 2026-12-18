import { C } from "../lib";
import { BODY } from "../fonts";

/** Rótulo dourado (texto marinho sobre dourado = alto contraste). */
export const GoldPill: React.FC<{ text: string; fontSize?: number; style?: React.CSSProperties }> = ({
  text,
  fontSize = 52,
  style,
}) => (
  <div
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: fontSize * 0.35,
      background: C.gold,
      color: C.navy,
      fontFamily: BODY,
      fontWeight: 800,
      fontSize,
      letterSpacing: "0.08em",
      padding: `${fontSize * 0.32}px ${fontSize * 0.6}px`,
      borderRadius: 999,
      whiteSpace: "nowrap",
      boxShadow: "0 18px 40px rgba(217,162,58,0.25)",
      ...style,
    }}
  >
    <span style={{ width: fontSize * 0.28, height: fontSize * 0.28, borderRadius: 99, background: C.navy }} />
    {text}
  </div>
);
