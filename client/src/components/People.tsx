// People (round 3 B3, admin only): usage of each account, disable / enable / remove, and the sign-ups switch.
import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { api, type AdminUser } from '../api';
import { ago, day } from '../format';
import { useWindowDimensions } from 'react-native';
import { peopleColumns } from '../theme';

const TABLE_AT = 1280; // px of window from which the list is a table: its seven columns need about 1000 px of page
const useTable = () => useWindowDimensions().width >= TABLE_AT;
import { Loading } from './Loading';
import { Button, cx, Note, PageHead, Pill, Sheet, SwitchRow, T, TableHead } from './ui';

const HEADERS = ['Person', 'Joined', 'Last active', 'Calls', 'Minutes', 'State and keys', ''];

export function People() {
  const wide = useTable();
  const [data, setData] = useState<{ signups_open: boolean; users: AdminUser[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null); // a user id, or 'signups'
  const [removing, setRemoving] = useState<AdminUser | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await api.users());
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const act = async (id: string, fn: () => Promise<unknown>) => {
    setBusy(id);
    setActionError(null);
    try {
      await fn();
      setData(await api.users());
    } catch (e) {
      setActionError((e as Error).message);
    }
    setBusy(null);
  };

  const today = data?.users.reduce((n, u) => n + u.minutes_today, 0) ?? 0;
  return (
    <>
      <PageHead title="People">
        <T v="muted">You can see usage only. Calls, transcripts and recordings of other people are private.</T>
      </PageHead>
      {!data ? (
        <Loading error={error} retry={() => void load()} label="Loading people" />
      ) : (
        <>
          <View className="gap-3">
            <T className="tabular-nums">{`${data.users.length} account${data.users.length === 1 ? '' : 's'}. ${today} call minutes today, all accounts together.`}</T>
            <SwitchRow
              title="New sign-ups"
              help={data.signups_open ? 'On: anyone with an email address can make an account.' : 'Off: only people who already have an account can sign in.'}
              value={data.signups_open}
              disabled={busy === 'signups'}
              onChange={(v) => void act('signups', () => api.setSignups(v))}
            />
          </View>
          {actionError ? <Note kind="errsum">{actionError}</Note> : null}
          {data.users.length <= 1 ? <T v="muted">Only you so far. People who sign up show here.</T> : null}
          <View>
            {wide && <TableHead titles={HEADERS} flex={peopleColumns} />}
            <View role="list" aria-label="People">
              {data.users.map((u, i) => (
                <PersonRow key={u.id} u={u} first={i === 0} busy={busy === u.id} onToggle={() => void act(u.id, () => api.updateUser(u.id, !u.disabled))} onRemove={() => setRemoving(u)} />
              ))}
            </View>
          </View>
        </>
      )}
      <Sheet title={`Remove ${removing?.email ?? ''}?`} visible={!!removing} onClose={() => setRemoving(null)}>
        <T v="soft">This deletes all calls, recordings, keys and settings of this person. It cannot be undone. Their live calls are hung up.</T>
        <Button
          label="Remove"
          kind="danger"
          full
          onPress={() => {
            const u = removing!;
            setRemoving(null);
            void act(u.id, () => api.removeUser(u.id));
          }}
        />
        <Button label="Keep" kind="secondary" full onPress={() => setRemoving(null)} />
      </Sheet>
    </>
  );
}

function PersonRow({ u, first, busy, onToggle, onRemove }: { u: AdminUser; first: boolean; busy: boolean; onToggle: () => void; onRemove: () => void }) {
  const wide = useTable();
  // Whose keys place this person's calls: the server's (the admin), their own, or none yet (demo line only).
  const keys = u.is_admin ? 'Server keys' : u.own_keys ? 'Own keys' : 'Demo only';
  const state = (
    <View className="flex-row flex-wrap gap-x-3 gap-y-1">
      {u.disabled ? <Pill label="Disabled" tone="bad" /> : u.live_calls ? <Pill label="On a call" tone="ok" live /> : <Pill label="Active" tone="done" />}
      <Pill label={keys} tone={u.own_keys || u.is_admin ? 'info' : 'neutral'} />
    </View>
  );
  const who = (
    <View className="min-w-0">
      <Text className="font-body text-body font-semibold text-ink" numberOfLines={wide ? 1 : undefined}>
        {u.name ?? <Text className="font-normal text-ink-muted">No name yet</Text>}
        {u.is_admin ? <Text className="font-normal text-ink-muted"> (you)</Text> : null}
      </Text>
      <Text className={SMALL} numberOfLines={wide ? 1 : undefined}>
        {u.email}
      </Text>
    </View>
  );
  const last = u.last_seen_at ? ago(u.last_seen_at) : 'never';
  const minutes = `${u.minutes} min, ${u.minutes_today} today`;
  const actions = u.is_admin ? null : (
    <View className="flex-row flex-wrap gap-2">
      <Button
        label={u.disabled ? 'Enable' : 'Disable'}
        a11yLabel={`${u.disabled ? 'Enable' : 'Disable'} ${u.email}`}
        kind="secondary"
        size="small"
        busy={busy}
        onPress={onToggle}
      />
      <Button label="Remove" a11yLabel={`Remove ${u.email}`} kind="outline" size="small" disabled={busy} onPress={onRemove} />
    </View>
  );
  return (
    // A table row on wide screens (the column shares are peopleColumns), where a long name or address is cut to
    // one line; stacked on phones, where it wraps.
    <View role="listitem" className={cx('gap-1.5 py-3', wide && 'flex-row items-center gap-3 px-1', !first && 'border-t border-line')}>
      {wide ? (
        <>
          <View style={{ flex: peopleColumns[0] }}>{who}</View>
          <Text className={SMALL} style={{ flex: peopleColumns[1] }}>
            {day(u.created_at)}
          </Text>
          <Text className={SMALL} style={{ flex: peopleColumns[2] }}>
            {last}
          </Text>
          <Text className={SMALL} style={{ flex: peopleColumns[3] }}>
            {u.calls}
          </Text>
          <Text className={SMALL} style={{ flex: peopleColumns[4] }}>
            {minutes}
          </Text>
          <View style={{ flex: peopleColumns[5] }}>{state}</View>
          <View style={{ flex: peopleColumns[6] }}>{actions}</View>
        </>
      ) : (
        <>
          {who}
          {state}
          <Text className={SMALL}>{`Joined ${day(u.created_at)}. Last active ${last}.`}</Text>
          <Text className={SMALL}>{`${u.calls} call${u.calls === 1 ? '' : 's'}, ${minutes}`}</Text>
          {actions}
        </>
      )}
    </View>
  );
}

const SMALL = 'font-body text-small text-ink-muted tabular-nums';
