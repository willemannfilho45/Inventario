import { C } from "../lib";

/** Seta de mouse. `press` 0→1 encolhe levemente no clique. */
export const Cursor: React.FC<{ x: number; y: number; size?: number; press?: number; opacity?: number }> = ({
  x,
  y,
  size = 96,
  press = 0,
  opacity = 1,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    style={{
      position: "absolute",
      left: x,
      top: y,
      opacity,
      transform: `scale(${1 - press * 0.15})`,
      transformOrigin: "0 0",
      filter: "drop-shadow(0 8px 14px rgba(0,0,0,0.45))",
    }}
  >
    <path
      d="M3 2 L3 19.5 L7.6 15.3 L10.6 22 L13.7 20.6 L10.8 14 L17 14 Z"
      fill={C.offWhite}
      stroke={C.navyDeep}
      strokeWidth={1.3}
      strokeLinejoin="round"
    />
  </svg>
);
