import { usePan } from "@/hooks/usePan";
import { useLatest } from "@/hooks/useLatest";
import type { WbItem } from "./types";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { useVideoPlayer, VideoView } from "expo-video";
import { createElement, useEffect, useRef, ReactNode, useMemo, useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { WebView } from "react-native-webview";
import { allowPlayback } from "@/services/audio";
import { box } from "./model";
import { isWeb } from "@/services/platform";
import { WidgetView } from "./widgets/WidgetView";
import { embedHtml, hostOf, isGif, isAudio, isChip, isPdf, isVideo, pdfHtml, youtubeId } from "./utils";

type Cam = { x: number; y: number; k: number };

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Deterministic pseudo-waveform: the same file always gets the same bars. */
const waveform = (seed: string, count: number) => {
  let h = 7;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return Array.from({ length: count }, () => {
    h = (h * 1664525 + 1013904223) >>> 0;
    return 0.25 + ((h >>> 8) % 100) / 133;
  });
};

/** Decodes the audio inside a hidden web view (Web Audio API) to get its real loudness peaks. */
const peaksHtml = (url: string, n: number) => `<script>
(async () => {
  try {
    const buf = await (await fetch(${JSON.stringify(url)})).arrayBuffer();
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const data = (await ctx.decodeAudioData(buf)).getChannelData(0);
    const size = Math.floor(data.length / ${n}), out = [];
    for (let i = 0; i < ${n}; i++) {
      let max = 0;
      for (let j = i * size; j < (i + 1) * size; j += 40) max = Math.max(max, Math.abs(data[j] || 0));
      out.push(max);
    }
    const top = Math.max(...out, 0.001);
    window.ReactNativeWebView.postMessage(JSON.stringify(out.map((v) => v / top)));
  } catch (e) {}
})();
</script>`;

function PeaksProbe({ uri, count, onPeaks }: { uri: string; count: number; onPeaks: (p: number[]) => void }) {
  useEffect(() => {
    if (!isWeb) return;
    let alive = true;
    (async () => {
      try {
        const buffer = await (await fetch(uri)).arrayBuffer();
        const data = (await new (window as any).AudioContext().decodeAudioData(buffer)).getChannelData(0);
        const size = Math.floor(data.length / count);
        const out: number[] = [];
        for (let i = 0; i < count; i++) {
          let max = 0;
          for (let j = i * size; j < (i + 1) * size; j += 40) max = Math.max(max, Math.abs(data[j] || 0));
          out.push(max);
        }
        const top = Math.max(...out, 0.001);
        if (alive) onPeaks(out.map((v) => v / top));
      } catch {}
    })();
    return () => {
      alive = false;
    };
  }, [uri]);
  if (isWeb) return null;
  const origin = uri.match(/^https?:\/\/[^/]+/)?.[0] ?? "https://localhost";
  return (
    <View style={{ width: 0, height: 0, opacity: 0 }}>
      <WebView
        source={{ html: peaksHtml(uri, count), baseUrl: origin }}
        originWhitelist={["*"]}
        javaScriptEnabled
        onMessage={(e) => onPeaks(JSON.parse(e.nativeEvent.data))}
      />
    </View>
  );
}

/** Tap or drag across the waveform to seek; works on native and web (no locationX needed). */
function useScrub(width: number, onSeek: (fraction: number) => void) {
  const latest = useLatest({ width, onSeek });
  const x0 = useRef(0);
  const set = (x: number) => {
    const f = Math.max(0, Math.min(1, x / latest.current.width));
    if (Number.isFinite(f)) latest.current.onSeek(f);
  };
  return usePan({
    grant: (x) => {
      x0.current = x ?? 0;
      set(x0.current);
    },
    move: (dx) => set(x0.current + dx),
  }).panHandlers;
}

/** Mutes / unmutes a player (kept outside the component: the player object is owned by expo-audio). */
const muteAudio = (player: { muted: boolean; volume: number }, on: boolean) => {
  player.muted = on;
  if (!on) player.volume = 1;
};

export function AudioPlayer({ uri, width }: { uri: string; width: number }) {
  const player = useAudioPlayer(uri);
  const status = useAudioPlayerStatus(player);
  const [muted, setMuted] = useState(false);
  const waveWidth = Math.max(60, width - 170);
  const scrub = useScrub(waveWidth, (f) => status.duration && player.seekTo(f * status.duration));
  const [peaks, setPeaks] = useState<number[] | null>(null);
  const levels = useMemo(() => (peaks ? peaks.map((v) => 0.12 + 0.88 * v) : waveform(uri, 32)), [uri, peaks]);
  const progress = status.duration ? status.currentTime / status.duration : 0;
  // Play makes sure sound is allowed (not muted, not in recording mode, also on silent) and restarts a finished clip.
  const toggle = async () => {
    if (status.playing) return player.pause();
    await allowPlayback();
    muteAudio(player, false);
    setMuted(false);
    if (status.duration && status.currentTime >= status.duration - 0.2) await player.seekTo(0);
    player.play();
  };

  return (
    <View style={styles.audio}>
      <PeaksProbe uri={uri} count={32} onPeaks={setPeaks} />
      <Pressable onPress={toggle} style={styles.play}>
        <MaterialCommunityIcons name={status.playing ? "pause" : "play"} size={22} color="#fff" />
      </Pressable>
      <View {...scrub} style={[styles.wave, { width: waveWidth }]}>
        {levels.map((level, i) => (
          <View
            key={i}
            pointerEvents="none"
            style={[
              styles.bar,
              {
                height: 6 + 22 * level,
                backgroundColor: i / levels.length < progress ? "#fff" : "#8A8F98",
              },
            ]}
          />
        ))}
      </View>
      <Text style={styles.time}>
        {fmt(status.currentTime)} / {fmt(status.duration || 0)}
      </Text>
      <Pressable
        onPress={() => {
          muteAudio(player, !muted);
          setMuted(!muted);
        }}
      >
        <MaterialCommunityIcons name={muted ? "volume-off" : "volume-high"} size={20} color="#fff" />
      </Pressable>
    </View>
  );
}

function VideoBox({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (p) => {
    p.muted = false;
    p.volume = 1;
    p.audioMixingMode = "auto";
    allowPlayback();
  });
  return (
    <VideoView
      player={player}
      style={{ width: "100%", height: "100%" }}
      nativeControls
      contentFit="contain"
      surfaceType="textureView"
    />
  );
}

/** YouTube links use the embed player; every other link loads as a normal web page. */
/** Web view on native; a plain iframe on web (react-native-webview has no web support). */
function EmbedFrame({ source }: { source: { uri?: string; html?: string; baseUrl?: string } }) {
  if (isWeb) {
    return createElement("iframe", {
      src: source.uri,
      srcDoc: source.html,
      style: { width: "100%", height: "100%", border: 0, background: "#fff" },
      allow: "autoplay; fullscreen; encrypted-media; picture-in-picture; clipboard-write",
      allowFullScreen: true,
      referrerPolicy: "strict-origin-when-cross-origin",
      title: "embed",
    });
  }
  return (
    <WebView
      source={source as any}
      originWhitelist={["*"]}
      javaScriptEnabled
      domStorageEnabled
      allowsFullscreenVideo
      // sound and video must start from the page's own play button, inline, with mixed http/https content allowed
      mediaPlaybackRequiresUserAction={false}
      allowsInlineMediaPlayback
      mixedContentMode="always"
      allowsProtectedMedia
      thirdPartyCookiesEnabled
    />
  );
}

/** Native <video> element on web, which plays the file's own audio track reliably. */
function WebVideo({ uri }: { uri: string }) {
  return createElement("video", {
    src: uri,
    controls: true,
    playsInline: true,
    preload: "metadata",
    ref: (el: HTMLVideoElement | null) => {
      if (!el) return;
      el.muted = false;
      el.defaultMuted = false;
      el.volume = 1;
    },
    onPointerDown: (e: { stopPropagation: () => void }) => e.stopPropagation(),
    style: { width: "100%", height: "100%", objectFit: "contain", background: "#000" },
  });
}

export function LinkEmbed({ url }: { url: string }) {
  const id = youtubeId(url);
  const html = embedHtml(url);
  if (id && !isWeb) {
    // Error 153 = no referrer. Wrapping in an html page with an https baseUrl makes the app send one.
    const origin = "https://memoboard.app"; // neutral https origin; youtube.com itself is rejected (152-4)
    const src = `https://www.youtube-nocookie.com/embed/${id}?playsinline=1&rel=0&origin=${encodeURIComponent(origin)}`;
    return (
      <EmbedFrame
        source={{
          html: `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;background:#000}iframe{border:0;width:100%;height:100%}</style></head><body><iframe src="${src}" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen></iframe></body></html>`,
          baseUrl: origin,
        }}
      />
    );
  }
  const source = html
    ? { html, baseUrl: `https://${hostOf(url)}` }
    : {
        uri: id
          ? `https://www.youtube.com/embed/${id}?playsinline=1&rel=0${isWeb ? `&origin=${encodeURIComponent(window.location.origin)}` : ""}`
          : url,
      };
  return <EmbedFrame source={source} />;
}

/** Video player for either platform (used by task board markdown). */
export const VideoPlayer = ({ uri }: { uri: string }) =>
  isWeb ? <WebVideo uri={uri} /> : <VideoBox uri={uri} />;

/** Real components (players, web views) that cannot be drawn inside the SVG canvas. */
function contentOf(o: WbItem, width: number): ReactNode {
  const name: string = o.file?.name ?? "";
  if (o.kind === "pin" && o.fileUrl && isAudio(name))
    return <AudioPlayer uri={o.fileUrl} width={width - 12} />;
  if (o.kind === "pin" && o.fileUrl && isVideo(name) && !isChip(o))
    return isWeb ? <WebVideo uri={o.fileUrl} /> : <VideoBox uri={o.fileUrl} />;
  if (o.kind === "pin" && o.fileUrl && isPdf(name) && !isChip(o))
    return (
      <EmbedFrame
        source={
          isWeb
            ? { uri: o.fileUrl }
            : {
                html: pdfHtml(o.fileUrl),
                baseUrl: o.fileUrl.match(/^https?:\/\/[^/]+/)?.[0] ?? "https://localhost",
              }
        }
      />
    );
  if (o.kind === "pin" && o.fileUrl && isGif(name) && !isChip(o)) {
    return <Image source={{ uri: o.fileUrl }} style={StyleSheet.absoluteFill} resizeMode="contain" />;
  }
  if (o.kind === "link" && o.url && !isChip(o)) return <LinkEmbed url={o.url} />;
  if (o.kind === "widget") return <WidgetView o={o} />;
  return null;
}

/**
 * Overlay that places the interactive content over the canvas, following pan, zoom and rotation.
 * Only the content area catches touches, so the frame and header still select and drag the item.
 */
export function MediaItem({ o, cam }: { o: WbItem; cam: Cam }) {
  const b = box(o);
  const content = contentOf(o, b.w);
  if (!content) return null;
  const cx = cam.x + (b.x + b.w / 2) * cam.k;
  const cy = cam.y + (b.y + b.h / 2) * cam.k;
  return (
    <View
      pointerEvents="box-none"
      style={{
        position: "absolute",
        left: cx - b.w / 2,
        top: cy - b.h / 2,
        width: b.w,
        height: b.h,
        transform: [{ rotate: `${o.rot ?? 0}deg` }, { scale: cam.k }],
      }}
    >
      <View style={styles.slot} pointerEvents="box-none">
        {content}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  slot: {
    position: "absolute",
    left: 6,
    right: 6,
    top: 30,
    bottom: 6,
    borderRadius: 12,
    overflow: "hidden",
  },
  audio: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 8,
    backgroundColor: "#2B2B2B",
    borderRadius: 28,
  },
  play: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#1E88E5",
    alignItems: "center",
    justifyContent: "center",
  },
  wave: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 36 },
  bar: { width: 3, borderRadius: 2 },
  time: { color: "#fff", fontSize: 10 },
});

/** True when the item is drawn by a real view (player / web view) instead of the SVG canvas. */
export const hasOverlay = (o: WbItem) => contentOf(o, 100) !== null;
