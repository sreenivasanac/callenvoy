// Recorded example calls (public/examples): the card with the call line, the player and the transcript, and the
// /examples page that lists them.
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { WEB_BASE } from '../api';
import { duration } from '../format';
import { sampleStep, sampleToCall, type Example, type SampleCall } from '../sample';
import { TranscriptLog } from './CallDetail';
import { CallLine } from './CallLine';
import { Loading } from './Loading';
import { RecordingPlayer, usePlayer } from './RecordingPlayer';
import { Pill, T } from './ui';

const DIR = `${WEB_BASE}/examples`;
const STEP_TONE = ['info', 'info', 'hold', 'ok', 'ok', 'done'] as const;

function useJson<T>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let stop = false;
    setError(null);
    fetch(url)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j: T) => !stop && setData(j))
      .catch(() => !stop && setError('The example call could not be loaded. Check your connection and try again.'));
    return () => {
      stop = true;
    };
  }, [url, tick]);
  return { data, error, retry: () => setTick((t) => t + 1) };
}

export const useExamples = () => useJson<Example[]>(`${DIR}/index.json`);

/** One recorded call: what was asked, the call line that follows the recording, the player, the transcript
 *  (click a line to jump), and the result. `id`: for a link that scrolls here.
 *  A panel, because it is played and clicked as one unit. */
export function ExampleCard({ example, id, transcriptHeight = 300 }: { example: Example; id?: string; transcriptHeight?: number }) {
  const { data: sample, error, retry } = useJson<SampleCall>(`${DIR}/${example.transcript}`);
  const url = `${DIR}/${example.audio}`;
  const player = usePlayer(url, example.duration_seconds);
  const call = useMemo(() => (sample ? sampleToCall(sample) : null), [sample]);
  const step = sample ? sampleStep(sample.lines, player.time, player.duration) : 0;
  const started = player.playing || player.time > 0;
  return (
    <View nativeID={id} className="gap-3.5 rounded-box border border-line bg-surface p-4 md:p-5" role="region" aria-label={`Example call: ${example.title}`}>
      <View className="flex-row items-start gap-3">
        <View className="min-w-0 flex-1">
          <T v="h2" level={3}>
            {example.business}
          </T>
          <T v="fine" className="tabular-nums">{`A real call, ${duration(example.duration_seconds)} long`}</T>
        </View>
        {step === 5 ? <Pill label="Done" tone="done" /> : started ? <Pill label="Playing" tone="info" live /> : null}
      </View>
      {example.note ? <T v="fine">{example.note}</T> : null}
      <View className="gap-1 rounded-control bg-sunken px-3.5 py-3">
        <T v="label">The user asked their agent</T>
        <T v="base">{`“${example.asked}”`}</T>
      </View>
      <CallLine at={started ? step : -1} tone={STEP_TONE[step]} short />
      <RecordingPlayer player={player} url={url} />
      {call ? <TranscriptLog call={call} player={player} bare height={transcriptHeight} /> : <Loading error={error} retry={retry} label="Loading the transcript" />}
      <View className="gap-1 border-t border-line pt-3">
        <T v="label">The result</T>
        <T v="base" className="font-semibold">
          {example.outcome}
        </T>
      </View>
    </View>
  );
}

/** /examples: every recorded call. */
export function ExamplesList() {
  const { data, error, retry } = useExamples();
  if (!data) return <Loading error={error} retry={retry} label="Loading the example calls" />;
  if (data.length === 0) return <T v="muted">No example calls are published on this server.</T>;
  return (
    <View className="gap-10">
      {data.map((e) => (
        <View key={e.slug} className="gap-3 border-t border-line pt-4">
          <T v="h2">{e.title}</T>
          <ExampleCard example={e} id={e.slug} transcriptHeight={420} />
        </View>
      ))}
    </View>
  );
}
