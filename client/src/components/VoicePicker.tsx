import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { Voice } from '../api';
import { playUrl } from '../platform/audio';
import { Button, cx, Field } from './ui';

/** Radio list of the voices, with a Play sample button per voice. */
export function VoicePicker({ label, voices, value, onChange, help }: { label: string; voices: Voice[]; value: string; onChange: (v: string) => void; help?: string }) {
  const [playing, setPlaying] = useState<string | null>(null);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);

  const play = (v: Voice) => {
    if (playing === v.name) return stop.current?.();
    setPlaying(v.name);
    stop.current = playUrl(v.sample_url, () => setPlaying((p) => (p === v.name ? null : p)));
  };

  const groups = [
    ['Standard', voices.filter((v) => !/indian/i.test(v.accent))],
    ['Indian English', voices.filter((v) => /indian/i.test(v.accent))],
  ] as const;

  return (
    <Field label={label} help={help}>
      <View role="radiogroup" aria-label={label} className="gap-2">
        {groups.map(([group, list]) =>
          list.length ? (
            <View key={group} className="gap-1">
              <Text className="py-1 font-body text-small font-semibold text-ink-muted">{group}</Text>
              {list.map((v) => {
                const on = v.name === value;
                const desc = [v.name, v.gender, /indian/i.test(v.accent) ? null : v.accent, v.style].filter(Boolean).join(' · ');
                return (
                  <View key={v.name} className="flex-row items-center gap-2">
                    <Pressable
                      role="radio"
                      aria-checked={on}
                      onPress={() => onChange(v.name)}
                      className={cx('min-h-11 flex-1 flex-row items-center gap-2.5 rounded-control border px-3 py-2', on ? 'border-accent bg-accent-soft' : 'border-line bg-surface hover:border-edge')}
                    >
                      <View className={cx('size-3.5 flex-none rounded-full border-2', on ? 'border-accent bg-accent' : 'border-ink-muted')} aria-hidden />
                      <Text className={cx('flex-1 font-body text-small', on ? 'font-semibold text-accent-ink' : 'text-ink-soft')}>
                        {desc}
                        {v.default ? ' (default)' : ''}
                      </Text>
                    </Pressable>
                    <Button
                      label={playing === v.name ? 'Stop' : 'Play sample'}
                      a11yLabel={playing === v.name ? `Stop ${v.name} sample` : `Play ${v.name} sample`}
                      kind="secondary"
                      size="small"
                      onPress={() => play(v)}
                    />
                  </View>
                );
              })}
            </View>
          ) : null,
        )}
      </View>
    </Field>
  );
}
