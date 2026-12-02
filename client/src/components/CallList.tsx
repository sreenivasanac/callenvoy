import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import type { Call } from '../api';
import { callSeconds, costText, duration, ownerLabel, phone, statusLabel, stepIndex, when } from '../format';
import { useGo, useNow } from '../hooks';
import { callColumns, useWide } from '../theme';
import { CallLine } from './CallLine';
import { Button, cx, Pill, Section, T, TableHead } from './ui';

/** Status pill plus the owner-state pill of a call. */
export function StatusBadge({ call }: { call: Call }) {
  const st = statusLabel(call);
  const owner = ownerLabel(call);
  return (
    <View className="shrink flex-row flex-wrap items-center gap-x-3 gap-y-1">
      {call.direction === 'inbound' && <Pill label="Incoming" tone="info" />}
      <Pill label={st.text} tone={st.tone} live={st.live} />
      {owner && <Pill label={owner.text} tone={owner.tone} live={owner.live} />}
    </View>
  );
}

export function CallList({ calls }: { calls: Call[] }) {
  const wide = useWide();
  const now = useNow(1000, calls.some((c) => !c.finished));
  return (
    <View>
      {wide && <TableHead titles={['Business', 'Goal', 'Length', 'Cost', 'Started']} flex={callColumns} />}
      <View role="list">
        {calls.map((c, i) => (
          <CallRow key={c.id} call={c} now={now} first={i === 0} />
        ))}
      </View>
    </View>
  );
}

/** One line about the result: the outcome summary, or the error. */
const summary = (c: Call) => c.outcome?.summary || c.error || null;

const BIZ = 'font-body text-body font-semibold text-ink';
const CELL = 'font-body text-small text-ink-muted tabular-nums';
const LENGTH = 'font-mono text-small text-ink-muted tabular-nums';

function CallRow({ call, now, first }: { call: Call; now: number; first: boolean }) {
  const wide = useWide(); // a table row on wide screens, a stacked row on phones
  const len = duration(callSeconds(call, now));
  const started = when(call.created_at);
  const sum = summary(call);
  const cost = call.cost ? costText(call.cost) : ''; // an estimate; nothing for a call that never connected
  return (
    <View role="listitem" className={first ? undefined : 'border-t border-line'}>
      <Pressable
        role="link"
        aria-label={`${call.business}, ${statusLabel(call).text}`}
        onPress={() => router.push(`/calls/${call.id}`)}
        // The same side padding and gap as TableHead, so the columns line up.
        className="min-h-11 justify-center gap-0.5 rounded-control px-1 py-3 hover:bg-sunken active:bg-sunken md:flex-row md:items-center md:justify-start md:gap-3"
      >
        {wide ? (
          <>
            <View style={{ flex: callColumns[0] }}>
              <Text className={BIZ} numberOfLines={1}>
                {call.business}
              </Text>
              {sum ? (
                <Text className={CELL} numberOfLines={1}>
                  {sum}
                </Text>
              ) : null}
            </View>
            <View style={{ flex: callColumns[1] }}>
              <StatusBadge call={call} />
            </View>
            <Text className={LENGTH} style={{ flex: callColumns[2] }}>
              {len}
            </Text>
            <Text className={CELL} style={{ flex: callColumns[3] }}>
              {cost}
            </Text>
            <Text className={CELL} style={{ flex: callColumns[4] }}>
              {started}
            </Text>
          </>
        ) : (
          <>
            <View className="flex-row items-start gap-3">
              <Text className={cx(BIZ, 'flex-1')}>{call.business}</Text>
              <StatusBadge call={call} />
            </View>
            {sum ? (
              <Text className={CELL} numberOfLines={2}>
                {sum}
              </Text>
            ) : null}
            <View className="flex-row flex-wrap gap-x-3.5">
              <Text className={CELL}>{started}</Text>
              <Text className={LENGTH}>{len}</Text>
              {cost ? <Text className={CELL}>{cost}</Text> : null}
            </View>
          </>
        )}
      </Pressable>
    </View>
  );
}

/** A live call on Calls, as one row that opens the call: who, the state, the call line and the time.
 *  Phones: the name and the time, then the state, then the line. A call that waits for the user gets the amber frame. */
export function LiveCallRow({ call }: { call: Call }) {
  const now = useNow();
  const go = useGo();
  const st = statusLabel(call);
  const needsYou = call.owner.state === 'alerting' || call.owner.state === 'ringing' || call.open_questions.some((q) => q.kind);
  return (
    <Pressable
      role="link"
      aria-label={`Open the call to ${call.business}, ${st.text}`}
      onPress={() => go(`/calls/${call.id}`)}
      className={cx('flex-row flex-wrap items-center gap-x-4 gap-y-2 rounded-box border px-4 py-3', needsYou ? 'border-attn bg-attn-soft' : 'border-line hover:bg-sunken active:bg-sunken')}
    >
      <View className="min-w-0 flex-1 basis-1/2 md:flex-2 md:basis-0">
        <Text className="font-body text-heading font-semibold text-ink" numberOfLines={1}>
          {call.business}
        </Text>
        <Text className={CELL}>{phone(call.number)}</Text>
      </View>
      <Text className="font-mono text-heading font-semibold text-ink tabular-nums md:order-last md:w-16 md:text-right" aria-label="Call length">
        {duration(callSeconds(call, now))}
      </Text>
      <View className="w-full md:w-auto md:flex-2">
        <StatusBadge call={call} />
      </View>
      {/* Kept for a forwarded incoming call too (empty), so the columns of the rows line up. */}
      <View className={cx('w-full md:w-auto md:flex-2 lg:flex-3', call.direction !== 'outbound' && 'hidden md:flex')}>{call.direction === 'outbound' ? <CallLine at={stepIndex(call)} tone={st.tone} short /> : null}</View>
    </Pressable>
  );
}

/** "No calls yet" with the two ways to start one. */
export function EmptyCalls() {
  const go = useGo();
  return (
    <Section label="No calls yet">
      <T v="h2">No calls yet</T>
      <T v="muted" className="max-w-read">
        Start a call here, or add CallEnvoy to an AI agent and ask it to call a business for you.
      </T>
      <View className="flex-row flex-wrap gap-3">
        <Button label="New call" kind="secondary" onPress={() => go('/new')} />
        <Button label="Add to an agent" kind="outline" onPress={() => go('/agents')} />
      </View>
    </Section>
  );
}
