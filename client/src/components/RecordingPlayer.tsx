// Recording player: play/pause, a seek bar (drag, click or arrow keys), current / total time. No speed, no skip buttons.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Text, View, type GestureResponderEvent } from 'react-native';
import { duration as fmt } from '../format';
import { openPlayer, type Player } from '../platform/audio';
import { focusRingProps } from '../platform/focus';
import { Button, Note, T } from './ui';

const KEY_STEP = 5; // seconds per arrow key
const PAGE_STEP = 30; // seconds per Page Up / Page Down
const total = (d: number) => (d > 0 ? fmt(d) : '--:--'); // 0 = length not known yet

export type PlayerControl = {
  time: number;
  duration: number;
  playing: boolean;
  loading: boolean;
  error: boolean;
  toggle: () => void;
  /** Moves to `t` seconds; `play` starts playing from there. */
  seek: (t: number, play?: boolean) => void;
};

/** One recording. `knownDuration` (from the server; 0 = unknown) shows until the file says its own length. */
export function usePlayer(url: string, knownDuration: number): PlayerControl {
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(knownDuration);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const player = useRef<Player | null>(null);
  useEffect(() => {
    const p = openPlayer(url, { onTime: setTime, onDuration: setLength, onPlaying: setPlaying, onLoading: setLoading, onError: () => setError(true) });
    player.current = p;
    return () => p.close();
  }, [url]);
  return useMemo(() => {
    const play = () => {
      setError(false);
      player.current?.play();
    };
    return {
      time,
      duration: length,
      playing,
      loading,
      error,
      toggle: () => (playing ? player.current?.pause() : play()),
      seek: (t, andPlay) => {
        player.current?.seek(Math.max(0, length > 0 ? Math.min(length, t) : t)); // unknown length: no upper bound
        if (andPlay && !playing) play();
      },
    };
  }, [time, length, playing, loading, error]);
}

const ROW = 'flex-row flex-wrap items-center gap-3';

export function RecordingPlayer({ player, url }: { player: PlayerControl; url: string }) {
  const p = player;
  return (
    // Dragging the seek bar must not select text.
    <View className="gap-2 select-none">
      <View className={ROW}>
        <Button
          label={p.playing ? 'Pause' : 'Play'}
          a11yLabel={p.playing ? 'Pause recording' : 'Play recording'}
          kind="secondary"
          size="small"
          onPress={p.toggle} // not busy while buffering: Pause must still work
        />
        <SeekBar time={p.time} duration={p.duration} onSeek={(t) => p.seek(t)} />
        <Text className="font-mono text-small text-ink-soft tabular-nums" aria-hidden>
          {fmt(p.time)} / {total(p.duration)}
        </Text>
      </View>
      {p.error ? (
        <View className={ROW}>
          <View className="flex-1">
            <Note kind="errsum">The recording could not be loaded. Try again.</Note>
          </View>
          <View>
            <Button label="Try again" kind="secondary" size="small" onPress={p.toggle} />
          </View>
        </View>
      ) : (
        <View className={ROW}>
          <T v="fine">{p.loading ? 'Loading the recording...' : 'Both sides of the call'}</T>
          <Button label="Download mp3" kind="link" onPress={() => void Linking.openURL(`${url}?download=1`)} />
        </View>
      )}
    </View>
  );
}

/** Slider: drag or click the track, or use the arrow keys, Page Up/Down, Home and End. */
function SeekBar({ time, duration, onSeek }: { time: number; duration: number; onSeek: (t: number) => void }) {
  const [drag, setDrag] = useState<number | null>(null);
  const width = useRef(1);
  const left = useRef(0);
  const at = (e: GestureResponderEvent) => Math.max(0, Math.min(1, (e.nativeEvent.pageX - left.current) / width.current)) * duration;
  const shown = drag ?? time;
  const pct = `${duration ? Math.min(100, (shown / duration) * 100) : 0}%` as const;
  const keys: Record<string, number> = {
    ArrowLeft: time - KEY_STEP,
    ArrowDown: time - KEY_STEP,
    ArrowRight: time + KEY_STEP,
    ArrowUp: time + KEY_STEP,
    PageDown: time - PAGE_STEP,
    PageUp: time + PAGE_STEP,
    Home: 0,
    ...(duration > 0 ? { End: duration } : {}),
  };
  return (
    <View
      role="slider"
      focusable
      {...focusRingProps()}
      aria-label="Position in the recording"
      aria-valuemin={0}
      aria-valuemax={duration > 0 ? Math.round(duration) : undefined}
      aria-valuenow={Math.round(shown)}
      aria-valuetext={duration > 0 ? `${fmt(shown)} of ${fmt(duration)}` : `${fmt(shown)}, length not known yet`}
      className="h-10 min-w-30 flex-1 cursor-pointer justify-center" // 40 px tall to hit; the track inside is 6 px
      onLayout={(e) => (width.current = e.nativeEvent.layout.width || 1)}
      onStartShouldSetResponder={() => duration > 0} // a position on the track means nothing without the length
      onMoveShouldSetResponder={() => duration > 0}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => {
        left.current = e.nativeEvent.pageX - e.nativeEvent.locationX;
        setDrag(at(e));
      }}
      onResponderMove={(e) => setDrag(at(e))}
      onResponderRelease={(e) => {
        onSeek(at(e));
        setDrag(null);
      }}
      onResponderTerminate={() => setDrag(null)}
      {...({
        onKeyDown: (e: KeyboardEvent) => {
          if (!(e.key in keys)) return;
          e.preventDefault(); // no page scroll
          onSeek(keys[e.key]);
        },
      } as object)}
    >
      <View className="h-1.5 overflow-hidden rounded-full bg-line" pointerEvents="none">
        <View className="h-full bg-accent" style={{ width: pct }} />
      </View>
      <View className="absolute -ml-2 size-4 rounded-full border-2 border-accent bg-surface" style={{ left: pct }} pointerEvents="none" />
    </View>
  );
}
