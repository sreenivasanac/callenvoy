import { usePathname } from 'expo-router';
import { type ReactNode } from 'react';
import { Text, View } from 'react-native';
import type { Call } from '../api';
import { useCalls, useGo, useNow } from '../hooks';
import { Button } from './ui';

export function secondsLeft(call: Call, now: number) {
  return call.owner.alert_until ? Math.max(0, Math.ceil((Date.parse(call.owner.alert_until) - now) / 1000)) : null;
}

/** The banner on every screen while a call is alerting the owner: an accent frame, a pulsing dot, and the green
 *  answer button. Calm colours, but nothing else on the page looks like it. */
export function AlertBanner() {
  const { calls, acknowledge } = useCalls();
  const go = useGo();
  const now = useNow();
  const path = usePathname();
  // Not on the page of that call: the call page shows it there.
  const elsewhere = (c: Call) => !c.finished && path !== `/calls/${c.id}`;
  // A request about a protected detail comes first: only the user can answer it, and the person on the phone waits.
  const asking = calls?.find((c) => elsewhere(c) && c.open_questions.some((q) => q.kind));
  if (asking) {
    const q = asking.open_questions.find((x) => x.kind)!;
    return (
      <Banner title={`Your call to ${asking.business} needs your OK`} sub={`${q.question} The person on the phone is waiting.`}>
        <Button label="Answer" kind="go" onPress={() => go(`/calls/${asking.id}`)} full />
      </Banner>
    );
  }
  const call = calls?.find((c) => elsewhere(c) && c.owner.state === 'alerting');
  if (!call) return null;
  const left = secondsLeft(call, now);
  const transfer = call.mode === 'transfer' || !!call.connect_when;
  const phoneNext = transfer && call.reach === 'app_then_phone' && !!left;
  const open = () => {
    acknowledge(call.id);
    go(`/calls/${call.id}`);
  };
  return (
    <Banner
      title={`A person answered at ${call.business}`}
      sub={(transfer ? 'They are waiting for you' : 'The AI is talking to them') + (phoneNext ? `. Your phone rings in ${left} s.` : '.')}
    >
      <Button label={transfer ? 'Join now' : 'Listen'} kind="go" onPress={open} full />
    </Banner>
  );
}

/** The frame of the banner: the pulsing dot, what happened, and the answer button (full width on phones).
 *  Only the title is announced; the seconds in `sub` stay out of the live region. */
function Banner({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return (
    <View className="flex-row flex-wrap items-start gap-3.5 rounded-box border-2 border-attn bg-surface px-4 py-3.5 md:items-center">
      <View className="mt-1.5 size-3 flex-none animate-waits rounded-full bg-attn motion-reduce:animate-none md:mt-0" aria-hidden />
      <View className="min-w-52 flex-1">
        <Text role="alert" className="font-display text-heading font-semibold text-ink">
          {title}
        </Text>
        <Text className="font-body text-small text-ink-soft tabular-nums">{sub}</Text>
      </View>
      <View className="w-full md:w-auto">{children}</View>
    </View>
  );
}
