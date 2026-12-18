import { Composition } from "remotion";
import { CONFIG } from "./config";
import { Reels } from "./Reels";
import "./fonts";

export const RemotionRoot: React.FC = () => {
  const { width, height, fps, durationInSeconds } = CONFIG.video;
  return (
    <Composition
      id="Reels"
      component={Reels}
      width={width}
      height={height}
      fps={fps}
      durationInFrames={Math.round(durationInSeconds * fps)}
    />
  );
};
