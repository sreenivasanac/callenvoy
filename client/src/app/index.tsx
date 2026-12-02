import { useState } from 'react';
import { View } from 'react-native';
import type { Call } from '../api';
import { CallList, EmptyCalls, LiveCallRow } from '../components/CallList';
import { Loading } from '../components/Loading';
import { useWelcome, WelcomeCard } from '../components/Welcome';
import { Chips, PageHead, Screen, Section, T } from '../components/ui';
import { useCalls } from '../hooks';

type Filter = 'all' | 'live' | 'done' | 'partial' | 'not_done';
const FILTERS = [
  ['all', 'All'],
  ['live', 'Live'],
  ['done', 'Done'],
  ['partial', 'Partly'],
  ['not_done', 'Not done'],
] as const;
// A finished call is "Done" (goal reached), "Partly" (part of it), or "Not done" (everything else, failed calls too).
const goal = (c: Call) => (c.outcome?.result === 'done' ? 'done' : c.outcome?.result === 'partial' ? 'partial' : 'not_done');
const shows = (c: Call, f: Filter) => f === 'all' || (f === 'live' ? !c.finished : c.finished && goal(c) === f);

/** Calls (home). Each call shows once: live calls as rows on top, finished calls in the list below. */
export default function CallsScreen() {
  const { calls, error, refresh } = useCalls();
  const [filter, setFilter] = useState<Filter>('all');
  const [welcome, hideWelcome] = useWelcome();
  const live = calls?.filter((c) => !c.finished && shows(c, filter)) ?? [];
  const past = calls?.filter((c) => c.finished && shows(c, filter)) ?? [];
  return (
    <Screen>
      <PageHead title="Calls" right={calls?.length ? <Chips label="Show calls" value={filter} options={FILTERS} onChange={setFilter} /> : null} />
      {welcome ? <WelcomeCard onHide={hideWelcome} /> : null}
      {!calls ? (
        <Loading error={error} retry={refresh} label="Loading calls" />
      ) : calls.length === 0 ? (
        // The welcome steps already say how to start a call.
        welcome ? (
          <Section label="No calls yet">
            <T v="muted">No calls yet.</T>
          </Section>
        ) : (
          <EmptyCalls />
        )
      ) : (
        <>
          {live.length ? (
            <Section title="Live" label="Live calls">
              <View className="gap-2">
                {live.map((c) => (
                  <LiveCallRow key={c.id} call={c} />
                ))}
              </View>
            </Section>
          ) : filter === 'live' ? (
            <Section label="Live calls">
              <T v="muted">No call is live right now.</T>
            </Section>
          ) : null}
          {past.length ? (
            <Section title={live.length ? 'Earlier' : undefined} label="Earlier calls">
              <CallList calls={past} />
            </Section>
          ) : filter !== 'all' && filter !== 'live' ? (
            <Section label="Earlier calls">
              <T v="muted">No calls with this status.</T>
            </Section>
          ) : null}
        </>
      )}
    </Screen>
  );
}
