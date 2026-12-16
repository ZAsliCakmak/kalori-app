import React from "react";
import { Image, View } from "react-native";
import { useVideoPlayer, VideoView } from "expo-video";

export type Mood =
  | "happy"
  | "curious"
  | "cheer"
  | "calm"
  | "thinking"
  | "search"
  | "photo"
  | "water"
  | "oops"
  | "sleep";

export type Clip = "welcome" | "thinking" | "celebrate";

const IMAGES: Record<Mood, number> = {
  happy: require("../../assets/mascot/mutlu.png"),
  curious: require("../../assets/mascot/merakli.png"),
  cheer: require("../../assets/mascot/sevincli.png"),
  calm: require("../../assets/mascot/sakin.png"),
  thinking: require("../../assets/mascot/dusunen.png"),
  search: require("../../assets/mascot/arayan.png"),
  photo: require("../../assets/mascot/fotograf.png"),
  water: require("../../assets/mascot/su.png"),
  oops: require("../../assets/mascot/ups.png"),
  sleep: require("../../assets/mascot/uyuyan.png"),
};

const CLIPS: Record<Clip, number> = {
  welcome: require("../../assets/mascot/karsilama.mp4"),
  thinking: require("../../assets/mascot/dusunuyor.mp4"),
  celebrate: require("../../assets/mascot/kutlama.mp4"),
};

/** Fındık — uygulamanın maskotu. `clip` verilirse kısa döngülü video oynar. */
export function Mascot({ size = 72, mood = "happy", clip }: { size?: number; mood?: Mood; clip?: Clip }) {
  if (clip) return <MascotClip size={size} clip={clip} />;
  return (
    <Image
      source={IMAGES[mood]}
      style={{ width: size, height: size }}
      resizeMode="contain"
      accessibilityLabel="Fındık"
    />
  );
}

function MascotClip({ size, clip }: { size: number; clip: Clip }) {
  const player = useVideoPlayer(CLIPS[clip], (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });
  return (
    <View style={{ width: size, height: size }} pointerEvents="none" accessibilityLabel="Fındık">
      <VideoView
        player={player}
        style={{ width: size, height: size }}
        contentFit="contain"
        nativeControls={false}
      />
    </View>
  );
}
