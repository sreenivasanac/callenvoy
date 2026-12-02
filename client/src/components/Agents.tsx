// Agents page (round 2, B3): API keys, how to add CallEnvoy to an agent, connection check, what the agent can do.
import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Text, View } from 'react-native';
import { api, type ApiKey } from '../api';
import { installPrompt, setup, signInSetup, type Client, type SignInClient } from '../agentSetup';
import { ago, when } from '../format';
import { Loading } from './Loading';
import { Button, Chips, CopyBlock, Disclosure, Note, Pill, Section, Sheet, Steps, T, TextField } from './ui';

const NAME_MAX = 40;
const MAX_KEYS = 20;
const SUGGESTIONS = ['Claude Code', 'Codex', 'Claude Desktop', 'Cursor', 'Grok bot'];
const CHECK_EVERY_MS = 3000;
const CHECK_FOR_MS = 120_000;
const PLACEHOLDER = 'YOUR_KEY';

export type FreshKey = { id: string; name: string; key: string };

/** The key list, loaded on open. */
export function useKeys() {
  const [keys, setKeys] = useState<ApiKey[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    setError(null);
    try {
      setKeys((await api.keys()).keys);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);
  useEffect(() => {
    void reload();
  }, [reload]);
  const gen = useRef(0); // counts key changes made here (enable, disable, delete): an older list must not overwrite them
  return { keys, setKeys, error, reload, gen };
}

/**
 * After a key is created: asks for the key list every 3 s, for at most 2 minutes and only while the page
 * is visible, until the new key has been used. Returns 'waiting' | 'connected' | 'timeout'.
 */
export function useConnectionCheck(fresh: FreshKey | null, onKeys: (k: ApiKey[]) => void, gen: RefObject<number>) {
  const [state, setState] = useState<'waiting' | 'connected' | 'timeout'>('waiting');
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (!fresh) return;
    setState('waiting');
    const until = Date.now() + CHECK_FOR_MS;
    let cancelled = false;
    let t: ReturnType<typeof setTimeout>;
    // One request at a time; an answer that arrives after cleanup is dropped.
    const tick = async () => {
      if (Date.now() > until) return setState('timeout');
      if (AppState.currentState === 'active') {
        // a hidden tab sends no requests
        try {
          const at = gen.current;
          const { keys } = await api.keys();
          if (cancelled) return;
          if (at === gen.current) onKeys(keys); // else: a key changed while this list was on its way
          if (keys.find((k) => k.id === fresh.id)?.last_used_at) return setState('connected');
        } catch {
          // the next round tries again
        }
      }
      if (!cancelled) t = setTimeout(tick, CHECK_EVERY_MS);
    };
    t = setTimeout(tick, CHECK_EVERY_MS);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [fresh, onKeys, round, gen]);
  return { state, again: () => setRound((r) => r + 1) };
}

export function KeysCard({ keys, error, reload, setKeys, onCreated, fresh, check, gen }: {
  keys: ApiKey[] | null;
  error: string | null;
  reload: () => void;
  setKeys: (k: ApiKey[]) => void;
  onCreated: (k: FreshKey | null) => void;
  fresh: FreshKey | null;
  check: ReturnType<typeof useConnectionCheck>;
  gen: RefObject<number>;
}) {
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<ApiKey | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [rowError, setRowError] = useState<string | null>(null);

  const act = async (id: string, fn: () => Promise<unknown>) => {
    setBusy(id);
    setRowError(null);
    try {
      await fn();
      gen.current += 1;
      setKeys((await api.keys()).keys);
    } catch (e) {
      setRowError((e as Error).message);
    }
    setBusy(null);
  };
  const full = (keys?.length ?? 0) >= MAX_KEYS;

  return (
    <Section title="Agent keys" label="API keys" right={!adding && keys ? <Button label="New key" size="small" disabled={full} onPress={() => setAdding(true)} /> : null}>
      <T v="muted" className="max-w-read">
        For agents that cannot sign in through the browser. Each agent gets its own key. A key works for agents only; it does not open this console.
      </T>
      {full && <T v="fine">{`At most ${MAX_KEYS} keys. Delete one to add another.`}</T>}
      {adding && (
        <NewKey
          onCancel={() => setAdding(false)}
          onCreated={(k) => {
            setAdding(false);
            onCreated(k);
            void reload();
          }}
        />
      )}
      {fresh && <FreshKeyPanel fresh={fresh} check={check} onDone={() => onCreated(null)} />}
      {rowError && <Note kind="errsum">{rowError}</Note>}
      {!keys ? (
        <Loading error={error} retry={reload} label="Loading keys" />
      ) : keys.length === 0 ? (
        <T v="muted">No keys yet. Create one for each agent you use.</T>
      ) : (
        <View role="list">
          {keys.map((k) => (
            <View key={k.id} role="listitem" className="flex-row flex-wrap items-center gap-x-4 gap-y-2 border-t border-line py-3">
              <View className="min-w-48 flex-1 gap-0.5">
                <T v="body" className="font-semibold" numberOfLines={1}>
                  {k.name}
                </T>
                <T v="mono">{k.prefix}…</T>
                <T v="fine">{`Created ${when(k.created_at)}. ${k.last_used_at ? `Last used ${ago(k.last_used_at)}.` : 'Never used.'}`}</T>
              </View>
              <View>
                <Pill label={k.disabled ? 'Disabled' : 'Active'} tone={k.disabled ? 'neutral' : 'ok'} />
              </View>
              <View className={ACTIONS}>
                <Button
                  label={k.disabled ? 'Enable' : 'Disable'}
                  a11yLabel={`${k.disabled ? 'Enable' : 'Disable'} the key ${k.name}`}
                  kind="secondary"
                  size="small"
                  busy={busy === k.id}
                  onPress={() => act(k.id, () => api.updateKey(k.id, { disabled: !k.disabled }))}
                />
                <Button label="Delete" a11yLabel={`Delete the key ${k.name}`} kind="outline" size="small" disabled={busy === k.id} onPress={() => setDeleting(k)} />
              </View>
            </View>
          ))}
        </View>
      )}
      <Sheet title={`Delete "${deleting?.name ?? ''}"?`} visible={!!deleting} onClose={() => setDeleting(null)}>
        <T v="soft">Agents that use this key stop working at once.</T>
        <Button
          label="Delete key"
          kind="danger"
          full
          onPress={() => {
            const k = deleting!;
            setDeleting(null);
            if (fresh?.id === k.id) onCreated(null);
            void act(k.id, () => api.deleteKey(k.id));
          }}
        />
        <Button label="Keep the key" kind="secondary" full onPress={() => setDeleting(null)} />
      </Sheet>
    </Section>
  );
}

// A row of buttons that wraps.
const ACTIONS = 'flex-row flex-wrap items-center gap-2';

function NewKey({ onCancel, onCreated }: { onCancel: () => void; onCreated: (k: FreshKey) => void }) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const create = async () => {
    const n = name.trim();
    if (!n) return setError('Give the key a name, for example the agent that uses it.');
    setBusy(true);
    setError(null);
    try {
      const k = await api.createKey(n);
      onCreated({ id: k.id, name: k.name, key: k.key });
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };
  return (
    <View className="max-w-read gap-3 rounded-box bg-sunken p-3.5">
      <TextField label="Key name" value={name} onChangeText={setName} maxLength={NAME_MAX} error={error} autoFocus onSubmitEditing={create} help={`The agent that uses this key. At most ${NAME_MAX} characters (${name.length}/${NAME_MAX}).`} />
      <View className={ACTIONS} role="group" aria-label="Suggested names">
        {SUGGESTIONS.map((x) => (
          <Button key={x} label={x} a11yLabel={`Name it ${x}`} kind="outline" size="small" pressed={name === x} onPress={() => setName(x)} />
        ))}
      </View>
      <View className={ACTIONS}>
        <Button label={busy ? 'Creating...' : 'Create key'} busy={busy} onPress={create} />
        <Button label="Cancel" kind="link" onPress={onCancel} />
      </View>
    </View>
  );
}

function FreshKeyPanel({ fresh, check, onDone }: { fresh: FreshKey; check: ReturnType<typeof useConnectionCheck>; onDone: () => void }) {
  return (
    <Note kind="saved" title="Copy this key now. It is not shown again.">
      <CopyBlock code={fresh.key} name={`the key ${fresh.name}`} />
      <T v="base">The set-up steps below are filled in with this key.</T>
      <View role="status">
        {check.state === 'connected' ? (
          <T v="base" className="font-semibold">{`Connected: ${fresh.name} used the key just now.`}</T>
        ) : check.state === 'waiting' ? (
          <T v="base">Waiting for an agent to use the key...</T>
        ) : (
          <T v="base">No agent has used the key yet.</T>
        )}
      </View>
      <View className={ACTIONS}>
        {check.state === 'timeout' && <Button label="Check again" kind="secondary" size="small" onPress={check.again} />}
        <Button label="I saved the key" kind="secondary" size="small" onPress={onDone} />
      </View>
    </Note>
  );
}

const CLIENTS = [
  ['claude_code', 'Claude Code'],
  ['codex', 'Codex'],
  ['desktop', 'Claude Desktop'],
  ['cursor', 'Cursor'],
  ['url', 'Grok bot, claude.ai, ChatGPT'],
] as const;

export function SetupCard({ url, fresh }: { url: string; fresh: FreshKey | null }) {
  const [client, setClient] = useState<Client>('claude_code');
  const key = fresh?.key ?? PLACEHOLDER;
  const c = setup(url, key)[client];
  const name = CLIENTS.find(([v]) => v === client)![1];
  return (
    <Section title="Set up an agent with a key">
      <T v="muted">The same server, with a key in place of the browser sign-in.</T>
      {!fresh && <Note kind="hint">Create a key above to fill this in. Until then the steps show YOUR_KEY.</Note>}
      <View className="gap-1">
        <T v="label">MCP address</T>
        <CopyBlock code={url} name="MCP address" />
      </View>
      <Chips label="Agent" value={client} options={CLIENTS} onChange={setClient} />
      <View className="gap-2">
        <T v="base" className="text-ink-soft">
          {c.help}
        </T>
        <CopyBlock code={c.code} name={`${name} set-up`} />
        {c.warn ? <Note kind="warn">{c.warn}</Note> : null}
      </View>
      <View className="gap-2 pt-2">
        <T v="subhead">Let the agent set it up</T>
        <T v="soft" className="max-w-read">
          Paste this into the agent. It adds the server, checks the connection and asks for your first call.
        </T>
        <CopyBlock code={installPrompt(url, key)} name="install prompt" wrap />
      </View>
    </Section>
  );
}

const SIGNIN_CLIENTS = [
  ['claude_code', 'Claude Code'],
  ['claude', 'Claude Desktop, claude.ai'],
  ['chatgpt', 'ChatGPT'],
  ['cursor', 'Cursor'],
  ['codex', 'Codex'],
] as const;

/** The first way to connect: the agent opens the browser, the user presses Allow. No key to copy. */
export function SignInCard({ url }: { url: string }) {
  const [client, setClient] = useState<SignInClient>('claude_code');
  const c = signInSetup(url)[client];
  const name = SIGNIN_CLIENTS.find(([v]) => v === client)![1];
  return (
    <Section title="Sign in from your agent" right={<T v="fine">No key to copy</T>}>
      <T v="muted" className="max-w-read">
        Give your agent the address. It opens your browser, and you allow it here. Then ask it to make a call.
      </T>
      <Chips label="Agent" value={client} options={SIGNIN_CLIENTS} onChange={setClient} />
      <View className="gap-2">
        <CopyBlock code={c.code} name={`${name} set-up`} />
        <Steps items={c.steps} />
      </View>
      <T v="fine">The agent then shows in the key list below with its name. Disable or delete it there to cut it off.</T>
    </Section>
  );
}

const TOOLS: [string, string][] = [
  ['place_call', 'Calls a business with a goal and the details the AI may share.'],
  ['get_call', 'Follows a call: where it is, the transcript, open questions, the outcome.'],
  ['hang_up', 'Ends a call.'],
  ['list_calls', 'Lists recent calls.'],
  ['answer_question', 'Answers a question the AI asks during a call.'],
  ['connect_me', 'Brings you onto a live call, by phone or in this console.'],
  ['hand_back', 'Gives the call back to the AI.'],
  ['set_mode', 'Changes a live call: the AI handles it, or it brings you on when a person answers.'],
  ['get_recordings', 'Gets the recording links of a call.'],
  ['get_profile', 'Reads your saved profile and settings.'],
  ['save_profile', 'Changes your profile and settings.'],
  ['list_voices', 'Lists the AI voices.'],
  ['verify_number', 'Verifies your own number, so calls can show it as caller ID.'],
];
const EXAMPLES = [
  'Call Northstar Internet at (656) 240-5137 and get the plan change reversed. Ask for a reference number.',
  'Call my dentist and move my cleaning to next week. Put me on when a person answers.',
  'How did the call to City Water Billing go?',
];

export function ToolsCard() {
  return (
    <Section label="What the agent can do">
      <Disclosure title="What the agent can do">
        <View className="gap-4 pt-1">
          <View role="list">
            {TOOLS.map(([n, d]) => (
              // The tool's name in mono, then what it does (below the name on phones).
              <View key={n} role="listitem" className="gap-x-4 border-t border-line py-2 md:flex-row">
                <Text className="font-mono text-caption text-ink md:w-60 md:pt-0.5">callenvoy_{n}</Text>
                <Text className="font-body text-small text-ink-soft md:flex-1">{d}</Text>
              </View>
            ))}
          </View>
          <T v="base" className="max-w-read text-ink-soft">
            If you have not saved how calls are handled, the agent asks before it dials: the AI does the whole call, or it brings you on when a person answers.
          </T>
          <View className="max-w-read gap-2">
            <T v="subhead">Things to say to the agent</T>
            {EXAMPLES.map((e) => (
              <T key={e} v="base" className="text-ink-soft">
                “{e}”
              </T>
            ))}
          </View>
        </View>
      </Disclosure>
    </Section>
  );
}
