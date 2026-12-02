// Console sign-in by a one-time email link (plan round 2, B1; round 3 B1). The session is an HttpOnly cookie.
import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { api, ApiError } from '../api';
import { useNow, useSession } from '../hooks';
import { loadLocal, saveLocal } from '../platform/storage';
import { AFTER_SIGNIN } from './Connect';
import { Brand } from './TopBar';
import { Button, CopyBlock, Gate, Note, Stack, T, TextField, TextLink } from './ui';

const RESEND_SECONDS = 30;
const SIGNIN_COMMAND = 'uv run python -m callenvoy.signin';
// Refusals the visitor must understand; other errors show the server's message.
const REFUSED: Record<string, string> = {
  signups_closed: 'New accounts are closed right now. If you already have an account, check the address.',
  account_disabled: 'This account is disabled, so it cannot sign in.',
};
const reason = (e: unknown) => (e instanceof ApiError && e.code && REFUSED[e.code]) || (e as Error).message;

/** Email field and "Send sign-in link" (signs in, or makes the account at the first sign-in), then "Check your email".
 *  `fieldId`: the email field's id, so the page can move focus there. */
export function SignInForm({ fieldId }: { fieldId: string }) {
  const { me } = useSession();
  const [email, setEmail] = useState('');
  const [sentAt, setSentAt] = useState<number | null>(null); // the last link request; kept when going back to the address
  const [checking, setChecking] = useState(false); // "Check your email" shown
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const left = (t: number) => (sentAt ? Math.min(RESEND_SECONDS, Math.max(0, RESEND_SECONDS - Math.floor((t - sentAt) / 1000))) : 0);
  const now = useNow(1000, left(Date.now()) > 0); // ticks only while there is a wait
  const wait = left(now);

  const send = async () => {
    if (left(Date.now()) > 0) return; // Enter in the field during the wait
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Enter your email address, like name@example.com.');
    setBusy(true);
    setError(null);
    try {
      await api.requestLink(email.trim());
      setSentAt(Date.now());
      setChecking(true);
    } catch (e) {
      setError(reason(e));
    }
    setBusy(false);
  };

  if (me && !me.mail_ready)
    return (
      <Stack>
        <T v="muted">Email sign-in is not set up on this server. Run this command on the server to get a one-time sign-in link, then open the link in this browser.</T>
        <CopyBlock code={SIGNIN_COMMAND} name="sign-in command" />
        <T v="fine">To send links by email, set OWNER_EMAIL and the SMTP settings in the server's .env file.</T>
      </Stack>
    );

  if (checking)
    return (
      <Stack>
        <Note kind="saved" title="Check your email">
          {`We sent a sign-in link to ${email.trim()}. Open it in this browser. The link works once, for 15 minutes.`}
        </Note>
        {error ? <Note kind="errsum">{error}</Note> : null}
        <Button
          label={busy ? 'Sending...' : wait ? `Send again (${wait} s)` : 'Send again'}
          kind="secondary"
          busy={busy}
          disabled={wait > 0}
          full
          onPress={send}
        />
        <Button label="Use another address" kind="link" onPress={() => setChecking(false)} />
      </Stack>
    );

  return (
    <Stack>
      {me && !me.signups_open ? <Note kind="warn">New accounts are closed right now. If you already have an account, you can still sign in.</Note> : null}
      <TextField
        label="Email"
        nativeID={fieldId}
        value={email}
        onChangeText={setEmail}
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        onSubmitEditing={send}
        error={error}
      />
      <Button label={busy ? 'Sending...' : wait ? `Send sign-in link (${wait} s)` : 'Send sign-in link'} busy={busy} disabled={wait > 0} onPress={send} full />
      {me?.signups_open ? <T v="fine">New here? The same link makes your account.</T> : null}
      {/* One sentence with two links in it; it wraps as words on a phone. */}
      <T v="fine">
        By signing in you agree to the{' '}
        <Text role="link" onPress={() => router.push('/terms')} className="font-semibold text-link underline">
          terms
        </Text>{' '}
        and the{' '}
        <Text role="link" onPress={() => router.push('/privacy')} className="font-semibold text-link underline">
          privacy page
        </Text>
        .
      </T>
    </Stack>
  );
}

/** The page of the emailed link. Opening it does nothing by itself (mail scanners open links): the button signs in. */
export function SignInLink({ token }: { token: string | undefined }) {
  const { reload } = useSession();
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState(!token);
  const [error, setError] = useState<string | null>(null);
  const [verified, setVerified] = useState(false); // the link is used up: a retry only loads the account

  const signIn = async () => {
    setBusy(true);
    setError(null);
    try {
      if (!verified) {
        await api.verifyLink(token!);
        setVerified(true);
      }
      if (await reload()) {
        // Back to an agent's sign-in request that asked for this sign-in (only that page: never an outside address).
        const next = loadLocal(AFTER_SIGNIN);
        saveLocal(AFTER_SIGNIN, '');
        router.replace((next?.startsWith('/connect?request=') ? next : '/') as '/');
        return;
      }
      setError('You are signed in, but the console could not load. Check your connection and try again.');
    } catch (e) {
      if (e instanceof ApiError && e.code === 'bad_link') setBad(true);
      else setError(reason(e));
    }
    setBusy(false);
  };

  return (
    <Gate>
      <Brand />
      {bad ? (
        <>
          <T v="h1">This link does not work</T>
          <T v="muted">A sign-in link works once, for 15 minutes. This one was used, has expired, or is incomplete.</T>
          <Button label="Send a new link" full onPress={() => router.replace('/')} />
        </>
      ) : (
        <>
          <T v="h1">Sign in to CallEnvoy</T>
          <T v="muted">Press the button to sign in on this browser. You stay signed in for 30 days.</T>
          {error ? <Note kind="errsum">{error}</Note> : null}
          <Button label={busy ? 'Signing in...' : 'Sign in to CallEnvoy'} busy={busy} full onPress={signIn} />
        </>
      )}
    </Gate>
  );
}
