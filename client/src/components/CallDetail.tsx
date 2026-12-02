// Parts of the call screen: header, transcript (with the recording player when finished), question box, outcome, call options.
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View, type ScrollViewInstance } from 'react-native';
import { api, ApiError, type Call, type Line, type Mode, type Question } from '../api';
import { callSeconds, clock, costText, duration, ENDED_BY, lineAt, mergeLines, modeLine, money, phone, RESULT_TEXT, statusLabel, stepIndex, when } from '../format';
import { useNow } from '../hooks';
import { focusRingProps } from '../platform/focus';
import { DIR } from '../platform/head';
import { space, transcriptHeight } from '../theme';
import { CallLine } from './CallLine';
import { StatusBadge } from './CallList';
import { RecordingPlayer, usePlayer, type PlayerControl } from './RecordingPlayer';
import { Button, Card, cx, Disclosure, LiveDot, Note, Section, Segmented, SwitchRow, T, TextField } from './ui';

const HAND_SCROLL_PAUSE_MS = 5000; // no automatic scrolling this long after the reader scrolled the transcript
const AUTO_SCROLL_MS = 1000; // scroll events this soon after an automatic scroll are not the reader's

/** A part of the call page. Direction A: a panel. Direction B: a section under a hairline. (Trial.) */
function Block({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return DIR === 'b' ? (
    <Section label={label} className={className}>
      {children}
    </Section>
  ) : (
    <Card label={label} className={cx('gap-3', className)}>
      {children}
    </Card>
  );
}

/** One fact: a name on the left, its value on the right, a hairline above. */
function Fact({ name, children }: { name: string; children: ReactNode }) {
  return (
    <View className="flex-row gap-3.5 border-t border-line py-2">
      <Text className="w-2/5 max-w-44 shrink font-body text-small text-ink-muted">{name}</Text>
      <View className="flex-1">{typeof children === 'string' ? <Text className="font-body text-small text-ink tabular-nums">{children}</Text> : children}</View>
    </View>
  );
}

/** Who was called, the state of the call and its length; while it runs, also the goal and the call line. */
export function CallHeader({ call }: { call: Call }) {
  const now = useNow(1000, !call.finished);
  const inbound = call.direction === 'inbound';
  const times = call.ended_at ? `${when(call.created_at)} – ${clock(call.ended_at)}` : `Started ${clock(call.created_at)}`;
  const meta = [call.number ? phone(call.number) : null, times, call.calling_number && !call.finished ? `Caller ID ${phone(call.calling_number)}` : null].filter(Boolean);
  return (
    <View className="gap-4">
      <View className="gap-3 md:flex-row md:items-start md:justify-between">
        <View className="min-w-0 flex-1 gap-1">
          <T v="h1">{call.business}</T>
          {/* B shows these facts in the side panel on wide screens. */}
          <View className={cx('flex-row flex-wrap gap-x-4 gap-y-0.5', DIR === 'b' && 'lg:hidden')}>
            {meta.map((m) => (
              <Text key={m} className="font-body text-small text-ink-muted tabular-nums">
                {m}
              </Text>
            ))}
          </View>
        </View>
        <View className="flex-row flex-wrap items-center gap-3 md:flex-col md:items-end md:gap-1.5 dirb:md:flex-row-reverse dirb:md:items-center dirb:md:gap-4">
          <Text className="font-num text-title font-bold text-ink tabular-nums" aria-label="Call length">
            {duration(callSeconds(call, now))}
          </Text>
          <StatusBadge call={call} />
        </View>
      </View>
      {inbound ? (
        <T v="soft">A business called your CallEnvoy number. The call was forwarded to your phone, so there is no transcript.</T>
      ) : call.finished ? null : (
        <>
          <View className="max-w-read gap-1">
            <T>{call.goal}</T>
            <View className={cx('gap-1', DIR === 'b' && 'lg:hidden')}>
              <T v="fine">{modeLine(call)}</T>
              {call.secrets_allowed?.length ? <T v="fine">{`May use: ${call.secrets_allowed.join(', ')}`}</T> : null}
            </View>
          </View>
          <CallLine at={stepIndex(call)} tone={statusLabel(call).tone} />
        </>
      )}
    </View>
  );
}

/** The call's facts as a list, for the side panel (direction B, wide screens). */
export function CallDetails({ call }: { call: Call }) {
  return (
    <Section title="Details">
      <View>
        {call.number ? <Fact name="Number">{phone(call.number)}</Fact> : null}
        <Fact name="Started">{when(call.created_at)}</Fact>
        {call.ended_at ? <Fact name="Ended">{clock(call.ended_at)}</Fact> : null}
        {call.calling_number ? <Fact name="Caller ID">{phone(call.calling_number)}</Fact> : null}
        <Fact name="Handling">{modeLine(call).replace(/^Mode: /, '')}</Fact>
        <Fact name="Recording">{call.recorded ? 'On' : 'Off'}</Fact>
        {call.secrets_allowed?.length ? <Fact name="May use">{call.secrets_allowed.join(', ')}</Fact> : null}
      </View>
    </Section>
  );
}

/** Finished call: the recording player above the transcript, in one card. */
export function CallRecording({ call }: { call: Call }) {
  const rec = call.recorded ? call.recordings?.[0] : undefined;
  if (rec) return <PlayerTranscript call={call} url={rec.url} seconds={rec.duration_seconds} />;
  const note = !call.recorded ? (
    <T v="muted">
      <Text className="font-bold text-ink">Not recorded.</Text> Recording was off for this call.
    </T>
  ) : (call.talk_seconds ?? 0) > 0 ? (
    <T v="muted">The recording is still being processed. It shows here in a minute or two.</T>
  ) : null;
  return <TranscriptLog call={call} top={note} />;
}

/** The recording player above the transcript, in one card. */
export function PlayerTranscript({ call, url, seconds, level }: { call: Call; url: string; seconds: number; level?: 3 }) {
  const player = usePlayer(url, seconds);
  return <TranscriptLog call={call} title="Recording and transcript" player={player} top={<RecordingPlayer player={player} url={url} />} level={level} />;
}

/**
 * Transcript. Live: keeps the scroll position unless the reader is at the bottom.
 * With a player: lines with `at` jump there, and the playing line is highlighted and kept in view.
 */
export function TranscriptLog({ call, title, player, top, level, bare, height }: { call: Call; title?: string; player?: PlayerControl; top?: ReactNode; level?: 3; bare?: boolean; height?: number }) {
  const lines = useMemo(() => mergeLines(call.transcript ?? []), [call.transcript]);
  const ref = useRef<ScrollViewInstance>(null);
  const atBottom = useRef(true);
  const boxes = useRef<Record<number, { y: number; h: number }>>({});
  const view = useRef({ y: 0, h: 0 });
  const handAt = useRef(0);
  const autoAt = useRef(0);
  const them = call.business.split(' ')[0];
  const start = Date.parse(call.created_at);
  const heading = title ?? (call.finished ? 'Transcript' : 'Live transcript');
  const current = player ? lineAt(lines, player.time) : -1;
  const playing = !!player?.playing;

  useEffect(() => {
    if (!playing || current < 0 || Date.now() - handAt.current < HAND_SCROLL_PAUSE_MS) return;
    const box = boxes.current[current];
    const v = view.current;
    if (!box || (box.y >= v.y && box.y + box.h <= v.y + v.h)) return;
    autoAt.current = Date.now();
    ref.current?.scrollTo({ y: Math.max(0, box.y - space.ml), animated: true });
  }, [current, playing]);

  const log = (
    <ScrollView
      ref={ref}
      className={bare ? undefined : 'border-t border-line'}
      style={{ maxHeight: height ?? transcriptHeight }}
      contentContainerClassName={cx('py-3.5 pr-3', DIR === 'b' ? 'gap-0.5' : 'gap-2.5')} // room for the scroll bar
      role="log"
      aria-live={call.finished ? undefined : 'polite'}
      aria-label={call.finished ? 'Transcript' : heading}
      scrollEventThrottle={100}
      onLayout={(e) => (view.current.h = e.nativeEvent.layout.height)}
      onScroll={(e) => {
        const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
        view.current = { y: contentOffset.y, h: layoutMeasurement.height };
        atBottom.current = contentOffset.y + layoutMeasurement.height >= contentSize.height - space.x3;
        if (Date.now() - autoAt.current > AUTO_SCROLL_MS) handAt.current = Date.now();
      }}
      onContentSizeChange={() => !call.finished && atBottom.current && ref.current?.scrollToEnd({ animated: false })}
    >
      {lines.length === 0 ? (
        <T v="fine" className="px-2 text-center">
          {call.finished ? 'No transcript for this call.' : 'Nothing said yet. Lines show here as the call goes on.'}
        </T>
      ) : (
        lines.map((l, i) => (
          <View key={l.n} onLayout={(e) => (boxes.current[i] = { y: e.nativeEvent.layout.y, h: e.nativeEvent.layout.height })}>
            <LineView line={l} them={them} start={start} now={i === current} onJump={player && l.at != null ? () => player.seek(l.at!, true) : undefined} />
          </View>
        ))
      )}
    </ScrollView>
  );
  if (bare) return log;
  return (
    <Block label={heading}>
      <View className="flex-row items-baseline justify-between gap-3">
        <T v="h2" level={level}>
          {heading}
        </T>
        {call.finished ? (
          <T v="fine">{`${lines.length} line${lines.length === 1 ? '' : 's'}`}</T>
        ) : (
          <View className="flex-row items-center">
            <LiveDot />
            <T v="fine">Updating</T>
          </View>
        )}
      </View>
      {top}
      {log}
    </Block>
  );
}

const WHO_B = { them: 'text-ink', ai: 'text-accent-ink', owner: 'text-attn-ink' } as const;
const BUBBLE_A = { them: 'self-start bg-them', ai: 'self-end bg-ai', owner: 'self-end bg-live-soft' } as const;

/** One transcript line. A: a bubble, the other side on the left, the AI and the user on the right.
 *  B: a row as in a script: time, who, what was said. */
function LineView({ line, them, start, now, onJump }: { line: Line; them: string; start: number; now: boolean; onJump?: () => void }) {
  if (line.who === 'event')
    return (
      <View className={DIR === 'b' ? 'px-2 py-1 md:pl-39' : 'self-center px-2'}>
        <Text className={cx('font-body text-small text-ink-muted', DIR !== 'b' && 'text-center')}>{line.text}</Text>
      </View>
    );
  const who = line.who === 'them' ? them : line.who === 'ai' ? 'AI' : 'You';
  const t = Date.parse(line.t);
  // Time from the start of the recording when known, else from the start of the call.
  const at = line.at != null ? duration(line.at) : Number.isNaN(t) ? null : duration((t - start) / 1000);
  const body =
    DIR === 'b' ? (
      <>
        <View className="flex-row gap-3 md:contents">
          <Text className="font-num text-caption text-ink-muted tabular-nums md:w-11 md:pt-0.5">{at ?? ''}</Text>
          <Text className={cx('font-body text-caption font-semibold md:w-20 md:pt-0.5', WHO_B[line.who])} numberOfLines={1}>
            {who}
          </Text>
        </View>
        <Text className="font-body text-body text-ink md:flex-1">{line.text}</Text>
      </>
    ) : (
      <>
        <Text className="font-body text-caption font-bold text-ink-soft">
          {who}
          {at ? <Text className="font-normal text-ink-muted tabular-nums">{'  ' + at}</Text> : null}
        </Text>
        <Text className="font-body text-small text-ink">{line.text}</Text>
      </>
    );
  const box =
    DIR === 'b'
      ? cx('gap-0.5 rounded-control border border-transparent px-2 py-1.5 md:flex-row md:gap-3', now && 'bg-accent-soft')
      : cx('max-w-5/6 rounded-box border px-3 py-2', BUBBLE_A[line.who], now ? 'border-accent' : 'border-transparent');
  if (!onJump) return <View className={box}>{body}</View>;
  return (
    <Pressable
      role="button"
      aria-label={`Jump to ${at}. ${who}: ${line.text}`}
      aria-current={now ? 'true' : undefined}
      onPress={onJump}
      {...focusRingProps()}
      className={cx(box, 'cursor-pointer', !now && 'hover:border-edge')}
    >
      {body}
    </Pressable>
  );
}

/** Something on the call that waits for the user: the question as the heading, why it matters, then the controls. */
function NeedsYou({ label, question, children }: { label: string; question: string; children: ReactNode }) {
  return (
    <View className="gap-3 rounded-box border border-attn bg-attn-soft p-4 md:p-5" role="region" aria-label={label}>
      <View className="flex-row items-start gap-3">
        <View className="mt-2 size-2.5 flex-none animate-waits rounded-full bg-attn motion-reduce:animate-none" aria-hidden />
        <Text role="alert" className="flex-1 font-display text-heading font-bold text-ink">
          {question}
        </Text>
      </View>
      {children}
    </View>
  );
}

/** Open question from the AI with an answer box. Works while the owner listens. */
export function QuestionBox({ callId, q }: { callId: string; q: Question }) {
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const send = async () => {
    if (!answer.trim()) return setError('Type an answer first.');
    setBusy(true);
    setError(null);
    try {
      await api.answer(callId, q.id, answer.trim());
      setSent(true); // the question leaves the list on the next update
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };
  return (
    <NeedsYou label="Question from the AI" question={q.question}>
      {sent ? (
        <Note kind="saved">Answer sent. The AI tells them now.</Note>
      ) : (
        <>
          <TextField label="Your answer" rows={2} value={answer} onChangeText={setAnswer} maxLength={1000} error={error} help="The person on the phone is waiting. The AI passes your answer on." />
          <Button label={busy ? 'Sending...' : 'Send answer'} busy={busy} onPress={send} />
        </>
      )}
    </NeedsYou>
  );
}

/** A request about a protected detail: allow a saved one on this call, or type one for it. Only the console can
 *  answer, and the person on the phone is waiting, so this sits at the top of the call page. */
export function SecretBox({ callId, q }: { callId: string; q: Question }) {
  const typed = q.kind === 'secret';
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState<'yes' | 'no' | null>(null);
  const [sent, setSent] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const send = async (allow: boolean) => {
    setError(null);
    setFieldError(null);
    if (allow && typed && !value.trim()) return setFieldError(`Type the ${q.label ?? 'detail'} first.`);
    setBusy(allow ? 'yes' : 'no');
    try {
      await api.answerSecret(callId, q.id, allow, allow && typed ? value.trim() : undefined);
      setValue(''); // the value does not stay in the page
      setSent(allow); // the request leaves the list on the next update
    } catch (e) {
      if (e instanceof ApiError && e.field === 'value') setFieldError(e.message);
      else setError((e as Error).message);
    }
    setBusy(null);
  };
  return (
    <NeedsYou label="The call needs your OK" question={q.question}>
      {sent != null ? (
        <Note kind="saved">{sent ? (typed ? 'Given. It is said on the call now, and not stored.' : 'Allowed. It is given on the call now.') : 'Not given. The AI says it cannot share that.'}</Note>
      ) : (
        <>
          {typed ? (
            <TextField
              label={q.label ?? 'The detail'}
              value={value}
              onChangeText={setValue}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="off"
              maxLength={200}
              help="The person on the phone is waiting. Used on this call only: not stored, not in the transcript, and the AI model does not see it."
              error={fieldError}
              onSubmitEditing={() => void send(true)}
            />
          ) : (
            <T v="fine">The person on the phone is waiting. The AI model does not see the value: the server says it or keys it in, and it is masked in the transcript.</T>
          )}
          {error ? <T v="err">{error}</T> : null}
          <View className="flex-row flex-wrap gap-2">
            <Button label={busy === 'yes' ? 'Sending...' : typed ? 'Give it' : 'Allow'} busy={busy === 'yes'} disabled={busy === 'no'} onPress={() => void send(true)} />
            <Button label={typed ? "Don't give" : "Don't allow"} kind="secondary" busy={busy === 'no'} disabled={busy === 'yes'} onPress={() => void send(false)} />
          </View>
        </>
      )}
    </NeedsYou>
  );
}

const LIVE_MODES = [
  ['handle', 'The AI handles the call'],
  ['transfer', 'Bring me on when a person answers'],
] as const;

/** While the call runs: who handles it, and whether the user is alerted when a person answers. The AI is told at once. */
export function ModeSwitch({ call }: { call: Call }) {
  // What the user chose shows at once; the call's own values take over again when the next update brings them.
  const [chosen, setChosen] = useState<{ mode?: Mode; alert_on_human?: boolean }>({});
  const [error, setError] = useState<string | null>(null);
  useEffect(() => setChosen({}), [call.mode, call.alert_on_human]);
  const change = async (patch: { mode?: Mode; alert_on_human?: boolean }) => {
    setError(null);
    setChosen((c) => ({ ...c, ...patch }));
    try {
      await api.setMode(call.id, patch);
    } catch (e) {
      setChosen({});
      setError((e as Error).message);
    }
  };
  const mode = chosen.mode ?? call.mode;
  return (
    <Section title="How this call is handled">
      <Segmented
        label="When a person answers"
        value={mode}
        options={LIVE_MODES}
        onChange={(m) => void change({ mode: m })}
        help={mode === 'transfer' ? 'The AI gets through the menu and the hold, then brings you on.' : 'The AI does the whole call. You can still listen or join.'}
      />
      <SwitchRow title="Alert me when a person answers" value={chosen.alert_on_human ?? call.alert_on_human} onChange={(v) => void change({ alert_on_human: v })} />
      {error ? <T v="err">{error}</T> : null}
    </Section>
  );
}

/** A finished call: did it reach its goal, what was agreed, what to do next, and the facts it brought back. */
export function OutcomeCard({ call, level }: { call: Call; level?: 3 }) {
  const o = call.outcome;
  const details = Object.entries(o?.details ?? {}).filter(([, v]) => v != null && v !== '');
  const e = call.evals;
  return (
    <View className="max-w-read gap-3" role="region" aria-label="Outcome">
      {/* The status mark is in the header above; the heading here says it in words. */}
      <T v="h2" level={level}>
        {o ? RESULT_TEXT[o.result] ?? 'Outcome' : call.status === 'failed' ? 'The call did not go through' : 'Ended without an outcome'}
      </T>
      {call.error ? <Note kind="errsum">{call.error}</Note> : null}
      {o?.summary ? <T>{o.summary}</T> : null}
      {e?.follow_up ? (
        <T>
          <Text className="font-bold">Next: </Text>
          {e.follow_up}
        </T>
      ) : null}
      {details.length ? (
        <View>
          {details.map(([k, v]) => (
            <Fact key={k} name={label(k)}>
              {typeof v === 'string' ? v : JSON.stringify(v)}
            </Fact>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** Plain measures of a finished call, each shown only when there is something to say, then its estimated cost
 *  and the questions it asked the user. */
export function CallFacts({ call }: { call: Call }) {
  const e = call.evals;
  const cost = call.cost;
  const went: [string, string][] = [];
  if (e?.seconds_to_person != null) went.push(['A person answered after', duration(e.seconds_to_person)]);
  else if (e && call.status === 'completed' && !e.reached_person) went.push(['A person answered', 'No']);
  if (e?.keys_pressed) went.push(['Menu keys pressed', String(e.keys_pressed)]);
  if (e?.questions_asked) went.push(['Questions it asked you', String(e.questions_asked)]);
  if (call.owner_seconds) went.push(['You on the call', duration(call.owner_seconds)]);
  if (e?.ended_by) went.push(['Ended by', ENDED_BY[e.ended_by]]);
  if (call.talk_seconds) went.push(['Length', duration(call.talk_seconds)]);
  if (!went.length && !cost && !call.answered_questions.length) return null;
  return (
    <>
      {went.length || cost ? (
        <Section title="How it went">
          <View>
            {went.map(([k, v]) => (
              <Fact key={k} name={k}>
                {v}
              </Fact>
            ))}
            {cost ? (
              <Fact name="Estimated cost">
                <Text className="font-body text-small text-ink tabular-nums">{costText(cost)}</Text>
                <Text className="font-body text-small text-ink-muted tabular-nums">
                  {`Phone ${money(cost.parts.phone)}, hearing ${money(cost.parts.hearing)}, AI model ${
                    cost.parts.ai == null ? 'not known' : money(cost.parts.ai)
                  }, voice ${money(cost.parts.voice)}`}
                </Text>
              </Fact>
            ) : null}
          </View>
          {cost ? (
            <T v="fine">{`An estimate from list prices. ${cost.complete ? '' : 'The price of your own AI service is not known, so it is left out. '}Your own providers bill it. CallEnvoy bills nothing.`}</T>
          ) : null}
        </Section>
      ) : null}
      {call.answered_questions.length ? (
        <Section title="Questions asked">
          {call.answered_questions.map((q) => (
            <View key={q.id} className="gap-0.5">
              <T v="base" className="font-bold">
                {q.question}
              </T>
              <T v="base" className="text-ink-soft">
                {q.answer}
              </T>
            </View>
          ))}
        </Section>
      ) : null}
    </>
  );
}

const label = (k: string) => (k.charAt(0).toUpperCase() + k.slice(1)).replace(/_/g, ' ');

/** What the call was asked to do and how, collapsed (finished calls). */
export function CallRequest({ call }: { call: Call }) {
  return (
    <Section label="Call options">
      <Disclosure title="Call options">
        <View className="mt-1 max-w-read gap-1.5">
          <T v="label">Goal</T>
          <T v="soft">{call.goal}</T>
          <T v="fine">{modeLine(call)}</T>
          {call.calling_number ? <T v="fine">{`Caller ID ${phone(call.calling_number)}`}</T> : null}
          <T v="fine">{call.recorded ? 'Recorded' : 'Not recorded'}</T>
          {call.secrets_allowed?.length ? <T v="fine">{`May use: ${call.secrets_allowed.join(', ')}`}</T> : null}
        </View>
      </Disclosure>
    </Section>
  );
}
