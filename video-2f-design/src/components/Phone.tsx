import { C } from "../lib";

/** Moldura de celular genérica; o conteúdo da tela vai em `children`. */
export const Phone: React.FC<{
  width: number;
  height: number;
  screen?: string;
  frame?: string;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ width, height, screen = C.offWhite, frame = "#0A0F1C", children, style }) => {
  const bezel = Math.round(width * 0.035);
  const radius = Math.round(width * 0.13);
  return (
    <div
      style={{
        position: "absolute",
        width,
        height,
        borderRadius: radius,
        background: frame,
        padding: bezel,
        boxSizing: "border-box",
        boxShadow: "0 40px 80px rgba(0,0,0,0.35), inset 0 0 0 2px rgba(255,255,255,0.08)",
        ...style,
      }}
    >
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          borderRadius: radius - bezel,
          background: screen,
          overflow: "hidden",
        }}
      >
        {children}
        {/* ilha / notch */}
        <div
          style={{
            position: "absolute",
            top: bezel * 0.9,
            left: "50%",
            width: width * 0.28,
            height: width * 0.07,
            transform: "translateX(-50%)",
            background: frame,
            borderRadius: 999,
          }}
        />
      </div>
    </div>
  );
};
