// Product page for signed-out visitors: what CallEnvoy does, a real example call as proof, who pays for calls,
// and the email sign-in.
import { router, useLocalSearchParams } from 'expo-router';
import { type ReactNode, useEffect, useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { useSession } from '../hooks';
import { track } from '../platform/analytics';
import { scrollToId } from '../platform/scroll';
import { ExampleCard, useExamples } from './Examples';
import { Loading } from './Loading';
import { PublicPage, REPO_URL } from './Public';
import { SignInForm } from './SignIn';
import { Button, Card, Pill, T, TextLink } from './ui';

const ID = { sample: 'example-call', start: 'get-started', email: 'signin-email' };

const STEPS = [
  ['Say who to call and what to get done', 'A phone number, the business, and the goal in a sentence or two. Add details it may share, like an account number.'],
  ['It gets through the menu and the hold', 'It presses the menu keys and waits on hold, for as long as it takes. You do something else.'],
  ['It talks to the person, or brings you in', 'It handles the call and reports back: a short outcome, the transcript, and the recording. Or it alerts you when a person answers, and you take the call.'],
];
const DEMO_FACT = ['The first call is free', 'Call our demo line: a test phone line with a menu, a hold, and a billing agent. It shows the whole thing in about two minutes.'];
const SECRET_FACT = ['Secrets stay secret', 'An SSN or an account PIN is stored encrypted. The AI model never sees it: the server says it on the call, only when you allow it.'];
const KEYS = [
  ['Real calls run on your accounts', 'You add your own Twilio key (the phone line) and OpenAI key (the AI). CallEnvoy places your calls with them and with nothing else.'],
  ['About 3 to 7 cents a minute, paid to them', 'Twilio and OpenAI bill you directly. CallEnvoy charges nothing and adds nothing on top.'],
];
const OPEN_SOURCE = ['Open source', 'Read how it works, report a problem, or run your own copy on your own server. The code is on GitHub.'];
const FAQ: [string, string][] = [
  ['Will they know it is an AI?', 'It says it is calling on your behalf. It does not announce that it is an AI. If someone sincerely asks, it says it is an AI assistant. It never claims to be you.'],
  ['Are calls recorded?', 'Yes at first, so you can hear what was said. You can turn recording off in Settings, or for one call. Some US states require everyone on a call to agree to a recording. That is your responsibility as the caller.'],
  ['Which numbers can it call?', 'Numbers in the US and Canada. Premium-rate numbers are blocked, and it cannot call emergency services.'],
  ['What does it cost?', 'CallEnvoy is free. Real calls cost about 3 to 7 cents a minute, which you pay to your own Twilio and OpenAI accounts. Each call\'s page shows an estimate of what it cost.'],
  ['Can it give my Social Security number or a PIN?', 'Only if you allow it for that call. You save such a detail once, encrypted, or type it while the call runs. The AI model never sees the value: the server says it or keys it in, it is masked in the transcript, and the recording pauses while it is said.'],
  ['Is my data private?', 'Your calls, transcripts, recordings, and details are visible only to your account. The person who runs this server sees usage numbers, not what was said. Your provider keys are stored encrypted. You can delete your account and everything in it from Settings.'],
];

export function Landing() {
  const { signin } = useLocalSearchParams<{ signin?: string }>();
  const { data: examples, error, retry } = useExamples();
  const start = () => scrollToId(ID.start, ID.email);
  useEffect(() => {
    if (signin) start(); // "Sign in" on another public page
  }, [signin]);
  const example = examples?.[0];
  const { me } = useSession();
  const demo = me?.demo !== false; // this server has a demo line (an older server does not say: then it has one)
  return (
    <PublicPage title="CallEnvoy: an AI that makes your phone calls" onSignIn={start}>
      {/* The first screen: the headline, one sentence, the two actions, and a real call to play. */}
      <View className="gap-8 pt-8 lg:flex-row lg:items-start lg:gap-12 lg:pt-16">
        <View className="gap-5 lg:flex-5 lg:pt-6">
          <T v="hero">An AI that makes your phone calls</T>
          <T v="soft" className="max-w-read text-heading">
            It gets through the phone menu, waits on hold, and talks to the person. You can listen in and take over at any time.
          </T>
          <View className="flex-row flex-wrap gap-3">
            <Button
              label="Get started"
              onPress={() => {
                track('get-started');
                start();
              }}
            />
            <Button
              label="Hear a real call"
              kind="secondary"
              onPress={() => {
                track('hear-sample');
                scrollToId(ID.sample);
              }}
            />
          </View>
          <T v="fine">{demo ? 'Sign in with an email link. Your first call, to our demo line, is free.' : 'Sign in with an email link. Calls run on your own Twilio and OpenAI keys.'}</T>
        </View>
        <View className="gap-1 lg:flex-6">
          {example ? <ExampleCard example={example} id={ID.sample} /> : <Loading error={error} retry={retry} label="Loading the example call" />}
          <View className="items-end">
            <TextLink label="More example calls" onPress={() => router.push('/examples')} />
          </View>
        </View>
      </View>

      <Section title="How it works">
        <View role="list">
          {STEPS.map(([title, body], i) => (
            <View key={title} role="listitem" className="flex-row gap-4 border-t border-line py-4">
              <Text className="w-6 font-mono text-body text-ink-muted" aria-hidden>
                {i + 1}
              </Text>
              <View className="flex-1 gap-1">
                <T v="h3">{title}</T>
                <T v="soft">{body}</T>
              </View>
            </View>
          ))}
        </View>
        <View className="gap-4 border-t border-line pt-4">
          <T v="h3">Two ways to start a call</T>
          <View className="gap-6 md:flex-row">
            <View className="gap-2 md:flex-1">
              <T v="label">From your AI agent</T>
              <T v="soft">Add CallEnvoy to Claude, ChatGPT, Codex, or Cursor through MCP. Then ask in your own words:</T>
              <View className="rounded-control bg-sunken px-3.5 py-3">
                <T v="base">“Call my internet provider and get the wrong $30 charge taken off my October bill. Ask for a reference number.”</T>
              </View>
            </View>
            <View className="gap-2 md:flex-1">
              <T v="label">From this website</T>
              <T v="soft">Fill in the number, the business, and the goal. Follow the call live with its transcript, and join it from your browser or your phone.</T>
            </View>
          </View>
        </View>
      </Section>

      <Section title="It is your call. Step in when you want." intro="Most phone agents work alone. This one lets you listen and take the call, from the browser or your phone.">
        <View className="gap-6 md:flex-row md:items-start">
          <View className="md:flex-1">
            <Point title="Listen in">Hear both sides live while the AI works. Nobody on the call hears you.</Point>
            <Point title="Take over">One button, and you are talking. The AI goes silent and keeps following.</Point>
            <Point title="Hand back">Give the call back when your part is done. The AI carries on from what was said.</Point>
            <Point title="Hold for me">Or let it only do the waiting. It alerts you when a person answers, then rings your phone.</Point>
          </View>
          <View className="md:flex-1">
            <AlertPicture />
          </View>
        </View>
      </Section>

      <Section title="Your keys, your bill" intro="CallEnvoy is not a paid service. It is the software. The calls run on accounts you own.">
        <View>
          {[demo ? DEMO_FACT : SECRET_FACT, ...KEYS, OPEN_SOURCE].map(([title, body]) => (
            <Point key={title} title={title}>
              {body}
            </Point>
          ))}
        </View>
        <Button
          label="See the code on GitHub"
          kind="secondary"
          onPress={() => {
            track('github');
            void Linking.openURL(REPO_URL);
          }}
        />
      </Section>

      <Section title="Questions">
        <View className="max-w-read">
          {FAQ.map(([q, a]) => (q === 'What does it cost?' && demo ? [q, a.replace('CallEnvoy is free.', 'CallEnvoy is free. The demo line call costs you nothing.')] : [q, a])).map(([q, a]) => (
            <Faq key={q} q={q} a={a} />
          ))}
        </View>
        <TextLink label="Read the privacy page" onPress={() => router.push('/privacy')} />
      </Section>

      {/* A panel: the form is acted on as one unit, and the links above scroll to it. */}
      <View nativeID={ID.start} role="region" aria-labelledby="get-started-title" className="mt-16 w-full max-w-gate self-center">
        <Card className="gap-3.5">
          <View className="gap-1">
            <T v="h1" level={2} id="get-started-title">
              Get started
            </T>
            <T v="muted">Enter your email. We send a one-time link. No password, no card.</T>
          </View>
          <SignInForm fieldId={ID.email} />
        </Card>
      </View>
    </PublicPage>
  );
}

/** A titled part of the page (h2), a landmark region named by its title. From 1024 px the title and the intro
 *  sit in a column at the left and the content at the right; below that, one under the other. */
function Section({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  const titleId = `${title.toLowerCase().replace(/\W+/g, '-')}-title`;
  return (
    <View role="region" aria-labelledby={titleId} className="mt-16 gap-6 border-t border-line pt-8 lg:flex-row lg:gap-12">
      <View className="max-w-read gap-2 lg:flex-2">
        <T v="h1" level={2} id={titleId}>
          {title}
        </T>
        {intro ? <T v="muted">{intro}</T> : null}
      </View>
      <View className="gap-6 lg:flex-5">{children}</View>
    </View>
  );
}

/** One question: the whole row opens and closes the answer. */
function Faq({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <View className="self-stretch border-t border-line">
      <Pressable role="button" aria-expanded={open} onPress={() => setOpen(!open)} className="min-h-11 flex-row items-center gap-3 py-3 hover:bg-sunken">
        <Text className="flex-1 font-body text-body font-semibold text-ink">{q}</Text>
        <Text className="w-5 text-center font-mono text-heading text-ink-muted" aria-hidden>
          {open ? '−' : '+'}
        </Text>
      </Pressable>
      {open ? (
        <T v="soft" className="max-w-read pb-4">
          {a}
        </T>
      ) : null}
    </View>
  );
}

/** A name and what it means, in a list under hairlines. */
function Point({ title, children }: { title: string; children: string }) {
  return (
    <View className="gap-1 self-stretch border-t border-line py-3">
      <T v="h3">{title}</T>
      <T v="soft" className="max-w-read">
        {children}
      </T>
    </View>
  );
}

/** A picture of the alert, built from the console's own parts. Not a control: hidden from assistive tech.
 *  The dot does not pulse here: nothing on this page waits for the visitor. */
function AlertPicture() {
  return (
    <View className="gap-3 rounded-box border-2 border-attn bg-surface p-5" aria-hidden pointerEvents="none">
      <View className="flex-row flex-wrap items-start gap-3">
        <View className="flex-1">
          <T v="h2" level={3}>
            A person is on the line
          </T>
          <T v="fine">Northstar Internet, billing</T>
        </View>
        <Pill label="Waiting for you" tone="alert" />
      </View>
      <View className="gap-1.5">
        <View className="h-2 overflow-hidden rounded-full bg-line">
          <View className="h-full w-3/5 bg-attn" />
        </View>
        <T v="fine" className="tabular-nums">
          Your phone rings in 12 s
        </T>
      </View>
      <View className="flex-row flex-wrap gap-2">
        <Button label="Join now" kind="go" />
        <Button label="Listen first" kind="secondary" />
      </View>
    </View>
  );
}
