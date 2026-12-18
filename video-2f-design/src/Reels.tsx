import { AbsoluteFill, Html5Audio, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { CONFIG } from "./config";
import { C, sec } from "./lib";
import { CLICK_TIME, VOICE } from "./timing";
import { Hook } from "./scenes/Hook";
import { Split } from "./scenes/Split";
import { Services } from "./scenes/Services";
import { Final } from "./scenes/Final";

export const Reels: React.FC = () => {
  const f = useCurrentFrame();
  const S = CONFIG.scenes;
  const half = sec(CONFIG.transitionSeconds) / 2;
  const total = sec(CONFIG.video.durationInSeconds);
  const visible = (a: number, b: number) => f >= sec(a) - half - 1 && f < sec(b) + half + 1;

  // pontos de transição (whoosh)
  const whooshes = [S.split.start, S.services.start, ...CONFIG.texts.services.slice(1).map((s) => s.start), S.final.start];

  return (
    <AbsoluteFill style={{ background: C.navyDeep }}>
      {/* As cenas usam o tempo absoluto do vídeo; ficam montadas só perto da sua janela. */}
      {visible(S.hook.start, S.hook.end) && <Hook />}
      {visible(S.split.start, S.split.end) && <Split />}
      {visible(S.services.start, S.services.end) && <Services />}
      {visible(S.final.start, S.final.end) && <Final />}

      {/* ÁUDIO --------------------------------------------------------- */}
      <Html5Audio
        src={staticFile("audio/music.wav")}
        volume={(fr) =>
          CONFIG.audio.musicVolume *
          interpolate(fr, [total - sec(CONFIG.audio.musicFadeOutSeconds), total - 1], [1, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })
        }
      />
      {VOICE.map((v) => (
        <Sequence key={v.id} from={sec(v.start)} durationInFrames={sec(v.duration) + 2} layout="none">
          <Html5Audio src={staticFile(v.file)} volume={CONFIG.audio.voiceVolume} />
        </Sequence>
      ))}
      {whooshes.map((t, i) => (
        <Sequence key={`w${i}`} from={Math.max(0, sec(t) - 9)} durationInFrames={sec(0.6)} layout="none">
          <Html5Audio src={staticFile("audio/whoosh.wav")} volume={CONFIG.audio.sfxVolume * (i === 2 || i === 3 ? 0.6 : 1)} />
        </Sequence>
      ))}
      <Sequence from={sec(CLICK_TIME)} durationInFrames={sec(0.2)} layout="none">
        <Html5Audio src={staticFile("audio/click.wav")} volume={CONFIG.audio.clickVolume} />
      </Sequence>
    </AbsoluteFill>
  );
};
