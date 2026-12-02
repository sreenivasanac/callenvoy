// Small shared UI parts, styled with the tokens in global.css (Tailwind classes; DESIGN.md says when to use which).
import { Children, type ReactNode, useEffect, useId, useRef, useState } from 'react';
import {
  Clipboard,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import type { Tone } from '../format';
import { AlertBanner } from './AlertBanner';
import { bodyLine, cssColor, meter } from '../theme';

/** Joins class names; false, null and undefined are left out. */
export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

/** Scrolling page body: a column of at most 1080 px. In the console it starts at the left, next to the
 *  navigation; `center` puts it in the middle (the public pages, which have no side navigation).
 *  `footer` stays below the scrolling part (always in view). */
export function Screen({ children, footer, center }: { children: ReactNode; footer?: ReactNode; center?: boolean }) {
  const body = (
    <ScrollView className="flex-1" contentContainerClassName={cx('w-full max-w-content gap-6 px-4 pt-6 pb-12 md:px-6 lg:px-8', center && 'self-center')} role="main">
      <AlertBanner />
      {children}
    </ScrollView>
  );
  return footer ? (
    <View className="flex-1">
      {body}
      {footer}
    </View>
  ) : (
    body
  );
}

/** The top of a page: its title, and what can be done on the page at the right (below the title on phones). */
export function PageHead({ title, right, children }: { title: string; right?: ReactNode; children?: ReactNode }) {
  return (
    <View className="gap-1">
      <View className="gap-3 md:flex-row md:items-center md:justify-between">
        <T v="h1">{title}</T>
        {right}
      </View>
      {children}
    </View>
  );
}

/** One fact: a name on the left, its value on the right, a hairline above. */
export function Fact({ name, children }: { name: string; children: ReactNode }) {
  return (
    <View className="flex-row gap-3.5 border-t border-line py-2">
      <Text className="w-2/5 max-w-44 shrink font-body text-small text-ink-muted">{name}</Text>
      <View className="flex-1">{typeof children === 'string' ? <Text className="font-body text-small text-ink tabular-nums">{children}</Text> : children}</View>
    </View>
  );
}

/** Centred narrow panel for the sign-in gate. */
export function Gate({ children }: { children: ReactNode }) {
  return (
    <ScrollView className="flex-1" contentContainerClassName="grow items-center justify-center px-4 py-6">
      <View className={cx(PANEL, 'w-full max-w-gate gap-3.5')}>{children}</View>
    </ScrollView>
  );
}

const PANEL = 'rounded-box border border-line bg-surface p-5';

/** A boxed panel. Use it for something a person acts on as one unit; plain content goes in a Section. */
export function Card({ children, style, label, id, className }: { children: ReactNode; style?: StyleProp<ViewStyle>; label?: string; id?: string; className?: string }) {
  return (
    <View nativeID={id} className={cx(PANEL, className)} style={style} role={label ? 'region' : undefined} aria-label={label}>
      {children}
    </View>
  );
}

/** A titled part of a page with no box: a hairline above, the title, then the content. */
export function Section({ title, right, children, label, level = 2, className }: { title?: string; right?: ReactNode; children: ReactNode; label?: string; level?: 2 | 3; className?: string }) {
  return (
    <View className={cx('gap-3 border-t border-line pt-4', className)} role="region" aria-label={label ?? title}>
      {title ? (
        <View className="flex-row items-baseline justify-between gap-3">
          <T v="h2" level={level}>
            {title}
          </T>
          {right}
        </View>
      ) : null}
      {children}
    </View>
  );
}

/** Vertical stack with the standard 14 px gap. */
export function Stack({ children, gap = 14, style }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ gap }, style]}>{children}</View>;
}

/** Side by side on wide screens, stacked below 768 px. */
export function Row({ children }: { children: ReactNode }) {
  return <View className="gap-3.5 md:flex-row">{children}</View>;
}

/** Equal-width cell inside a Row. */
export function Cell({ children }: { children: ReactNode }) {
  return <View className="md:flex-1">{children}</View>;
}

// The type roles (global.css): display, title, heading, body, small, caption. The names on the left are the
// variants screens ask for.
const TEXT = {
  hero: 'font-display text-display-sm font-semibold text-ink md:text-display',
  h1: 'font-display text-title font-semibold text-ink',
  h2: 'font-display text-heading font-semibold text-ink',
  h3: 'font-body text-body font-semibold text-ink',
  body: 'font-body text-body text-ink',
  base: 'font-body text-small text-ink',
  m: 'font-body text-small text-ink',
  soft: 'font-body text-body text-ink-soft',
  muted: 'font-body text-body text-ink-muted',
  fine: 'font-body text-small text-ink-muted',
  label: 'font-body text-small font-semibold text-ink-soft',
  err: 'font-body text-small text-danger-ink',
  link: 'font-body text-small font-semibold text-link underline',
  mono: 'font-mono text-caption text-ink-soft',
  brand: 'font-display text-heading font-semibold text-ink',
  subhead: 'font-body text-small font-semibold text-ink',
} as const;
type TVariant = keyof typeof TEXT;
const COLOUR = /\btext-(ink|link|accent|on-|attn|live|hold|danger|info|page)[a-z-]*/;

/** Text in a type role. Heading variants are headings of their own level; `level` sets another level (a
 *  section title inside a section). */
export function T({
  children,
  v = 'body',
  style,
  id,
  level,
  className,
  numberOfLines,
}: {
  children: ReactNode;
  v?: TVariant;
  style?: StyleProp<TextStyle>;
  id?: string;
  level?: 1 | 2 | 3;
  className?: string;
  numberOfLines?: number;
}) {
  const heading = level ?? (v === 'hero' || v === 'h1' ? 1 : v === 'h2' ? 2 : v === 'h3' ? 3 : undefined);
  // A colour in `className` replaces the role's own colour: two colour classes on one element would leave the
  // winner to the order of the stylesheet.
  const role = className && COLOUR.test(className) ? TEXT[v].replace(COLOUR, '') : TEXT[v];
  return (
    <Text
      nativeID={id}
      className={cx(role, className)}
      style={style}
      numberOfLines={numberOfLines}
      role={heading ? 'heading' : v === 'err' ? 'alert' : undefined}
      aria-level={heading}
    >
      {children}
    </Text>
  );
}

type Kind = 'primary' | 'secondary' | 'danger' | 'go' | 'link' | 'outline';

// Hit areas: 44 px, 40 px for the small size (dense desktop rows).
const BTN = 'items-center justify-center self-start rounded-control transition-opacity duration-150 motion-reduce:transition-none aria-disabled:opacity-50 aria-busy:opacity-50';
const BTN_KIND: Record<Kind, string> = {
  primary: 'bg-accent hover:opacity-85 active:opacity-85',
  secondary: 'bg-control hover:opacity-85 active:opacity-85',
  danger: 'bg-danger hover:opacity-85 active:opacity-85',
  go: 'bg-live hover:opacity-85 active:opacity-85',
  link: 'rounded-bar',
  outline: 'border border-edge hover:bg-sunken active:bg-sunken',
};
const BTN_TEXT: Record<Kind, string> = {
  primary: 'text-on-accent',
  secondary: 'text-ink',
  danger: 'text-on-danger',
  go: 'text-on-live',
  link: 'text-link underline',
  outline: 'text-ink',
};

export function Button({
  label,
  onPress,
  kind = 'primary',
  size,
  disabled,
  busy,
  a11yLabel,
  pressed,
  expanded,
  full,
}: {
  label: string;
  onPress?: () => void;
  kind?: Kind;
  size?: 'small' | 'big';
  disabled?: boolean;
  busy?: boolean;
  a11yLabel?: string;
  pressed?: boolean; // toggle buttons (aria-pressed)
  expanded?: boolean; // disclosure buttons (aria-expanded)
  full?: boolean;
}) {
  const off = disabled || busy;
  const box = kind === 'link' ? 'min-h-10 py-2' : size === 'small' ? 'min-h-10 px-3.5 py-1.5' : size === 'big' ? 'min-h-12 self-stretch px-5 py-3' : 'min-h-11 px-5 py-2.5';
  return (
    <Pressable
      onPress={off ? undefined : onPress}
      role="button"
      aria-label={a11yLabel}
      disabled={disabled} // react-native-web sets aria-disabled from this (busy keeps focus: no disabled)
      aria-busy={busy}
      aria-pressed={pressed}
      aria-expanded={expanded}
      className={cx(BTN, BTN_KIND[kind], box, full && 'self-stretch')}
    >
      <Text className={cx('font-body font-semibold', BTN_TEXT[kind], size === 'small' || kind === 'link' ? 'text-small' : size === 'big' ? 'text-heading' : 'text-body')}>{label}</Text>
    </Pressable>
  );
}

/** A text link that runs an action (navigation is done by the caller). */
export function TextLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable role="link" onPress={onPress} className="min-h-10 justify-center self-start">
      <Text className={TEXT.link}>{label}</Text>
    </Pressable>
  );
}

/** A link inside a sentence. It is text, so it wraps with the words around it. It renders as an anchor with `href`,
 *  so the browser's own link actions work (open in a new tab, copy the address); a plain click or Enter runs
 *  `onPress` instead, which keeps in-app navigation in the app. */
type ClickEvent = { preventDefault: () => void; nativeEvent?: { metaKey?: boolean; ctrlKey?: boolean; shiftKey?: boolean; altKey?: boolean; button?: number } };
export function InlineLink({ children, href, onPress }: { children: string; href: string; onPress: () => void }) {
  // React Native's types describe a touch event; on the web it is a mouse event, read as such here.
  const plain = (event: unknown) => {
    const e = event as ClickEvent;
    const n = e.nativeEvent ?? {};
    if (n.metaKey || n.ctrlKey || n.shiftKey || n.altKey || (n.button ?? 0) !== 0) return; // the browser handles it
    e.preventDefault();
    onPress();
  };
  return (
    <Text
      role="link"
      onPress={plain}
      // React Native Web renders a Text with href as an anchor; React Native's types do not list the prop.
      {...({ href } as object)}
      {...({ onKeyDown: (e: { key: string; preventDefault: () => void }) => e.key === 'Enter' && (e.preventDefault(), onPress()) } as object)}
      className="font-semibold text-link underline"
    >
      {children}
    </Text>
  );
}

/** Spread on a View: the slow pulse of something that waits for the user (global.css; off with reduced motion). */
export const PULSE = { dataSet: { pulse: 'on' } } as object;

// Status marks: a dot and a word. Each state of a call has its own tone (format.ts picks it).
const MARK: Record<Tone, string> = {
  neutral: 'text-ink-soft',
  ok: 'text-live-ink', // talking to a person
  hold: 'text-hold-ink', // on hold
  info: 'text-info-ink', // dialing, in the menu, incoming
  alert: 'text-attn-ink', // needs you
  done: 'text-live-ink', // goal reached
  bad: 'text-danger-ink', // failed
};
const DOT: Record<Tone, string> = {
  neutral: 'bg-ink-muted',
  ok: 'bg-live',
  hold: 'bg-hold',
  info: 'bg-info',
  alert: 'bg-attn',
  done: 'bg-live',
  bad: 'bg-danger',
};

/** A status mark. `live`: the state is going on now; one that waits for the user (tone alert) pulses. */
export function Pill({ label, tone = 'neutral', live }: { label: string; tone?: Tone; live?: boolean }) {
  return (
    <View className="max-w-full flex-row items-center self-start">
      <View className={cx('mr-1.5 size-2 flex-none rounded-full', DOT[tone])} aria-hidden {...(live && tone === 'alert' ? PULSE : null)} />
      <Text className={cx('shrink font-body text-caption font-semibold', MARK[tone])}>{label}</Text>
    </View>
  );
}

export function LiveDot() {
  return <View className="mr-1.5 size-2 rounded-full bg-live" aria-hidden />;
}

type NoteKind = 'hint' | 'warn' | 'saved' | 'errsum' | 'blocked';
const NOTE: Record<NoteKind, string> = {
  hint: 'bg-sunken',
  warn: 'bg-hold-soft',
  saved: 'border border-live-line bg-live-soft',
  errsum: 'border border-danger-line bg-danger-soft',
  blocked: 'border border-danger-line bg-danger-soft',
};
const NOTE_TEXT: Record<NoteKind, string> = {
  hint: 'text-ink-soft',
  warn: 'text-hold-ink',
  saved: 'text-live-ink',
  errsum: 'text-danger-ink',
  blocked: 'text-danger-deep',
};

/** Boxed message: hint, warn, saved (green), error summary, blocked (red). */
export function Note({ kind, children, title }: { kind: NoteKind; children?: ReactNode; title?: string }) {
  const role = kind === 'saved' ? 'status' : kind === 'errsum' || kind === 'blocked' ? 'alert' : undefined;
  const words = cx('font-body text-small', NOTE_TEXT[kind]);
  return (
    <View className={cx('gap-1 rounded-control px-3 py-2.5', NOTE[kind])} role={role}>
      {title ? <Text className={cx(words, 'font-semibold', kind === 'blocked' && 'text-danger-ink')}>{title}</Text> : null}
      {/* Plain text, also when it is several pieces ("Saved for {name}."), gets the note's text style. */}
      {Children.toArray(children).every((c) => typeof c === 'string' || typeof c === 'number') ? <Text className={words}>{children}</Text> : children}
    </View>
  );
}

/** The round number of a step (product page, welcome card); green when done. */
export function StepNumber({ n, done }: { n: number; done?: boolean }) {
  return (
    <View className={cx('size-7 flex-none items-center justify-center rounded-full border', done ? 'border-live bg-live' : 'border-edge bg-surface')} aria-hidden>
      <Text className={cx('font-body text-small font-semibold', done ? 'text-on-live' : 'text-ink')}>{n}</Text>
    </View>
  );
}

/** Numbered steps inside a Note or Sheet. */
export function Steps({ items, tone = 'soft' }: { items: string[]; tone?: 'soft' | 'blocked' }) {
  return (
    <View className="mt-1.5 gap-0.5">
      {items.map((it, i) => (
        <Text key={i} className={cx('font-body text-small', tone === 'blocked' ? 'text-danger-deep' : 'text-ink-soft')}>
          {i + 1}. {it}
        </Text>
      ))}
    </View>
  );
}

/** "Microphone blocked." with the steps to allow it; `again` is the last step. */
export function MicBlocked({ what, again }: { what: string; again: string }) {
  return (
    <Note kind="blocked" title="Microphone blocked.">
      <Text className="font-body text-small text-danger-deep">{what}</Text>
      <Steps tone="blocked" items={['Click the lock icon next to the address.', 'Set Microphone to Allow.', again]} />
    </Note>
  );
}

/** Label, control, help text and an error that is announced next to the field. */
export function Field({
  label,
  optional,
  help,
  error,
  children,
  labelId,
}: {
  label: string;
  optional?: boolean;
  help?: ReactNode;
  error?: string | null;
  children: ReactNode;
  labelId?: string;
}) {
  return (
    <View>
      <Text nativeID={labelId} className={cx(TEXT.label, 'mb-1')}>
        {label}
        {optional ? <Text className="font-normal text-ink-muted"> (optional)</Text> : null}
      </Text>
      {children}
      {error ? (
        <Text role="alert" className={cx(TEXT.err, 'mt-1.5')}>
          {error}
        </Text>
      ) : help ? (
        <Text className={cx(TEXT.fine, 'mt-1.5')}>{help}</Text>
      ) : null}
    </View>
  );
}

export function TextField({
  label,
  optional,
  help,
  error,
  rows,
  numeric,
  ...input
}: { label: string; optional?: boolean; help?: ReactNode; error?: string | null; rows?: number; numeric?: boolean } & TextInputProps) {
  return (
    <Field label={label} optional={optional} help={help} error={error}>
      <TextInput
        aria-label={label}
        aria-invalid={error ? true : undefined}
        placeholderTextColor={cssColor.inkMuted}
        multiline={!!rows}
        numberOfLines={rows}
        inputMode={numeric ? 'numeric' : input.inputMode}
        className={cx('min-h-11 w-full rounded-control border bg-surface px-3 py-2.5 font-body text-body text-ink', error ? 'border-2 border-danger-line' : 'border-edge')}
        style={rows ? { minHeight: rows * bodyLine + 20 } : null} // the lines plus the field's own padding
        {...input}
      />
    </Field>
  );
}

/** Choice of 2-3 values, as a radio group. */
export function Segmented<V extends string>({
  label,
  value,
  options,
  onChange,
  help,
  error,
  disabled = [],
}: {
  label: string;
  value: V;
  options: readonly (readonly [V, string])[];
  onChange: (v: V) => void;
  help?: ReactNode;
  error?: ReactNode;
  disabled?: readonly V[];
}) {
  return (
    <Field label={label} help={help}>
      <View role="radiogroup" aria-label={label} className={cx('gap-1 rounded-control bg-sunken p-1 sm:flex-row', error ? 'border-2 border-danger-line' : null)}>
        {options.map(([v, text]) => {
          const on = v === value;
          const off = disabled.includes(v);
          return (
            <Pressable
              key={v}
              role="radio"
              aria-checked={on}
              aria-disabled={off}
              onPress={off ? undefined : () => onChange(v)}
              className={cx('min-h-10 items-center justify-center rounded-inner border px-2.5 py-2 aria-disabled:opacity-50 sm:flex-1', on ? 'border-accent bg-accent-soft' : 'border-transparent', !on && !off && 'hover:bg-surface')}
            >
              <Text className={cx('text-center font-body text-small font-semibold', on ? 'text-accent-ink' : 'text-ink-soft')}>{text}</Text>
            </Pressable>
          );
        })}
      </View>
      {error}
    </Field>
  );
}

/** A radio list where each choice has a title and one line about it (the AI model). */
export function Choices<V extends string>({
  label,
  value,
  options,
  onChange,
  help,
}: {
  label: string;
  value: V;
  options: readonly { id: V; title: string; about?: string; right?: string }[];
  onChange: (v: V) => void;
  help?: ReactNode;
}) {
  return (
    <Field label={label} help={help}>
      <View role="radiogroup" aria-label={label} className="gap-2">
        {options.map((o) => {
          const on = o.id === value;
          return (
            <Pressable
              key={o.id}
              role="radio"
              aria-checked={on}
              onPress={() => onChange(o.id)}
              className={cx('flex-row items-center gap-3 rounded-control border px-3 py-2.5', on ? 'border-accent bg-accent-soft' : 'border-line bg-surface hover:bg-sunken')}
            >
              <View className={cx('size-3.5 flex-none rounded-full border-2', on ? 'border-accent bg-accent' : 'border-ink-muted')} aria-hidden />
              <View className="flex-1">
                <View className="flex-row flex-wrap items-baseline justify-between gap-x-3">
                  <Text className={cx(TEXT.base, 'font-semibold')}>{o.title}</Text>
                  {o.right ? <Text className={cx(TEXT.fine, 'tabular-nums')}>{o.right}</Text> : null}
                </View>
                {o.about ? <Text className={TEXT.fine}>{o.about}</Text> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </Field>
  );
}

/** A row of choices that wraps (filters, client tabs), as a radio group. */
export function Chips<V extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: V;
  options: readonly (readonly [V, string])[];
  onChange: (v: V) => void;
}) {
  return (
    <View role="radiogroup" aria-label={label} className="flex-row flex-wrap gap-1.5">
      {options.map(([v, t]) => {
        const on = v === value;
        return (
          <Pressable
            key={v}
            role="radio"
            aria-checked={on}
            onPress={() => onChange(v)}
            className={cx('min-h-10 justify-center rounded-control border px-3.5 py-1.5', on ? 'border-accent bg-accent-soft' : 'border-line bg-surface hover:bg-sunken')}
          >
            <Text className={cx('font-body text-small font-semibold', on ? 'text-accent-ink' : 'text-ink-soft')}>{t}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** "▸ Title" link that shows its content when opened. Pass `open`/`onToggle` to control it from outside. */
export function Disclosure({ title, children, open, onToggle }: { title: string; children: ReactNode; open?: boolean; onToggle?: () => void }) {
  const [own, setOwn] = useState(false);
  const isOpen = open ?? own;
  return (
    <View>
      <Button label={`${isOpen ? '▾' : '▸'} ${title}`} kind="link" expanded={isOpen} onPress={onToggle ?? (() => setOwn(!own))} />
      {isOpen ? children : null}
    </View>
  );
}

/** A code block with a Copy button. `wrap`: the text is prose to paste (a prompt), which wraps; a command
 *  never does. */
export function CopyBlock({ code, name, wrap }: { code: string; name: string; wrap?: boolean }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const text = (
    <Text className={cx('font-mono text-caption leading-normal text-ink', wrap ? 'flex-1 py-1.5' : 'whitespace-pre')} selectable>
      {code}
    </Text>
  );
  return (
    // The code never wraps (a command broken at "--" reads wrong): it scrolls sideways, and the button stays in view.
    <View className={cx('flex-row gap-2 rounded-control bg-sunken py-1.5 pr-1.5 pl-3.5', wrap ? 'items-start' : 'items-center')}>
      {wrap ? (
        text
      ) : (
        <ScrollView horizontal className="flex-1" contentContainerClassName="items-center py-1.5">
          {text}
        </ScrollView>
      )}
      <Button
        label={copied ? 'Copied' : 'Copy'}
        a11yLabel={`Copy ${name}`}
        kind="secondary"
        size="small"
        onPress={() => {
          Clipboard.setString(code);
          setCopied(true);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => setCopied(false), 2000);
        }}
      />
    </View>
  );
}

/** Column titles above a list shown as a table on wide screens (`flex`: the width share of each column). */
export function TableHead({ titles, flex }: { titles: readonly string[]; flex: readonly number[] }) {
  return (
    <View className="flex-row items-center gap-3 border-b border-line px-1 pb-2" aria-hidden>
      {titles.map((h, i) => (
        <Text key={i} className="font-body text-small font-semibold text-ink-muted" style={{ flex: flex[i] }}>
          {h}
        </Text>
      ))}
    </View>
  );
}

const LINE_ROW = 'flex-row items-center justify-between gap-3.5 border-t border-line py-3';

/** On/off setting with a title and a short line of help. */
export function SwitchRow({
  title,
  help,
  value,
  onChange,
  disabled,
}: {
  title: string;
  help?: string;
  value: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <View className={LINE_ROW}>
      <View className="flex-1">
        <Text className={cx(TEXT.body, 'font-semibold')}>{title}</Text>
        {help ? <Text className={TEXT.fine}>{help}</Text> : null}
      </View>
      <Pressable
        role="switch"
        aria-label={title}
        aria-checked={value}
        disabled={disabled}
        onPress={() => onChange(!value)}
        // Space toggles a switch (React Native Web presses on Enter only, unless the role is button).
        {...({ onKeyDown: (e: { key: string; preventDefault: () => void }) => e.key === ' ' && !disabled && (e.preventDefault(), onChange(!value)) } as object)}
        className="min-h-11 flex-none justify-center aria-disabled:opacity-50"
      >
        <View className={cx('h-6 w-10 justify-center rounded-full px-0.5 transition-colors duration-150 motion-reduce:transition-none', value ? 'bg-accent' : 'bg-edge')}>
          <View className={cx('size-5 rounded-full bg-thumb transition-transform duration-150 motion-reduce:transition-none', value && 'translate-x-4')} />
        </View>
      </Pressable>
    </View>
  );
}

/** A labelled status line with something on the right (a pill or a small button). `first`: no rule above it. */
export function StatusLine({ title, help, right, first }: { title: string; help?: string; right?: ReactNode; first?: boolean }) {
  return (
    <View className={cx(LINE_ROW, first && 'border-t-0 pt-0')}>
      <View className="flex-1">
        <Text className={cx(TEXT.body, 'font-semibold')}>{title}</Text>
        {help ? <Text className={TEXT.fine}>{help}</Text> : null}
      </View>
      {right}
    </View>
  );
}

/** Bottom sheet dialog (permission explainers, confirmations). */
export function Sheet({ title, visible, onClose, children }: { title: string; visible: boolean; onClose: () => void; children: ReactNode }) {
  const id = useId();
  return (
    <Modal transparent visible={visible} onRequestClose={onClose} animationType="none">
      <View className="flex-1 justify-end bg-scrim p-3 md:items-center md:justify-center">
        <View className="w-full animate-rise gap-3 rounded-box border border-line bg-surface p-6 motion-reduce:animate-none md:max-w-gate" role="dialog" aria-modal aria-labelledby={id}>
          <T v="h2" id={id}>
            {title}
          </T>
          {children}
        </View>
      </View>
    </Modal>
  );
}

/** Ten bars that light up with the audio level (0..1). */
export function AudioMeter({ level, label }: { level: number; label: string }) {
  const heights = meter.bars;
  const on = Math.round(Math.min(1, level) * heights.length);
  return (
    <View className="flex-row items-center gap-3 rounded-control bg-sunken px-3 py-2.5">
      <View className="flex-row items-end gap-0.5" style={{ height: meter.height }} aria-hidden>
        {heights.map((h, i) => (
          <View key={i} className={cx('w-1.5 rounded-bar', i < on ? 'bg-live' : 'bg-line')} style={{ height: h }} />
        ))}
      </View>
      <Text className="font-body text-small text-ink-soft">{label}</Text>
    </View>
  );
}
