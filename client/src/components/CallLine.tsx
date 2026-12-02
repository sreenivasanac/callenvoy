// The call as a phone line with five stops. Used on the call page, on live call cards and on the product page.
import { Text, View } from 'react-native';
import { STEPS, type Tone } from '../format';
import { cx } from './ui';

const SHORT_STEPS = ['Dialing', 'Menu', 'Hold', 'Talking', 'Ended']; // phone widths
// The current stop takes the colour of the call's state.
const NOW: Partial<Record<Tone, string>> = { info: 'border-info bg-info', hold: 'border-hold bg-hold', ok: 'border-live bg-live', alert: 'border-attn bg-attn' };

/** The call as a phone line with five stops (Dialing, In menu, On hold, Talking, Ended): stops behind are
 *  filled, the current one is larger and takes the colour of the call's state, the ones ahead are empty.
 *  `at` is the index of the current stop (STEPS.length: the call has ended). */
export function CallLine({ at, tone = 'info', short }: { at: number; tone?: Tone; short?: boolean }) {
  return (
    <View className="flex-row" role="list" aria-label="Call progress">
      {STEPS.map((label, i) => {
        const done = i < at;
        const here = i === at;
        const wire = (on: boolean, none: boolean) => <View className={cx('h-0.5 flex-1', none ? 'bg-transparent' : on ? 'bg-ink' : 'bg-line')} />;
        return (
          <View key={label} role="listitem" aria-current={here ? 'step' : undefined} className="flex-1 items-center gap-1.5">
            <View className="h-4 flex-row items-center self-stretch">
              {wire(done || here, i === 0)}
              <View className={cx('flex-none rounded-full border-2', here ? cx('size-4', NOW[tone] ?? NOW.info) : done ? 'size-2.5 border-ink bg-ink' : 'size-2.5 border-edge bg-surface')} />
              {wire(done, i === STEPS.length - 1)}
            </View>
            {/* One-word labels on phones, and with `short` (a narrow card) on every width. */}
            <Text className={cx('text-center font-body text-caption', !short && 'md:text-small', here ? 'font-semibold text-ink' : done ? 'text-ink-soft' : 'text-ink-muted')}>
              <Text className={short ? undefined : 'md:hidden'}>{SHORT_STEPS[i]}</Text>
              {short ? null : <Text className="hidden md:inline">{label}</Text>}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
