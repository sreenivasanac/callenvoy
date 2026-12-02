import { useLocalSearchParams } from 'expo-router';
import { type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import type { Call } from '../../api';
import { AlertBanner } from '../../components/AlertBanner';
import { BackLink } from '../../components/BackLink';
import { CallDetails, CallFacts, CallHeader, CallRecording, CallRequest, ModeSwitch, OutcomeCard, QuestionBox, SecretBox, TranscriptLog } from '../../components/CallDetail';
import { Loading } from '../../components/Loading';
import { useOwnerControls } from '../../components/OwnerControls';
import { Screen } from '../../components/ui';
import { useCall, useSettings } from '../../hooks';
import { useSideNav } from '../../theme';

/** One call: live (transcript, question, owner panel) or finished (outcome, recording with transcript, options). */
export default function CallScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { call, error } = useCall(id);
  const { settings } = useSettings();
  if (!call)
    return (
      <Screen>
        <BackLink />
        <Loading error={error} label="Loading call" />
      </Screen>
    );
  // A live call that CallEnvoy placed has the owner panel with its audio; LiveCall stays mounted for all of it.
  if (!call.finished && call.direction !== 'inbound') return <LiveCall call={call} callbackNumber={settings?.callback_number || null} />;
  return <QuietCall call={call} />;
}

/** A live call. The layout changes with the width (a workspace with a side panel from 1024 px), but this component
 *  and the owner panel's state stay: a resize or a turned tablet must not close the call's audio. */
function LiveCall({ call, callbackNumber }: { call: Call; callbackNumber: string | null }) {
  const workspace = useSideNav();
  const controls = useOwnerControls(call, callbackNumber);
  // A request about a protected detail goes to the top of the page: only the user can answer it, here.
  const requests = call.open_questions.filter((q) => q.kind).map((q) => <SecretBox key={q.id} callId={call.id} q={q} />);
  const questions = call.open_questions.filter((q) => !q.kind).map((q) => <QuestionBox key={q.id} callId={call.id} q={q} />);
  // Wide screens: the call in the middle, what the user does and the facts in a panel at the right.
  if (workspace)
    return (
      <Workspace
        side={
          <>
            {controls}
            <ModeSwitch call={call} />
            <CallDetails call={call} />
          </>
        }
      >
        <BackLink />
        {requests}
        {questions}
        <CallHeader call={call} />
        <TranscriptLog call={call} />
      </Workspace>
    );
  return (
    <Screen>
      <BackLink />
      {requests}
      <CallHeader call={call} />
      <LiveColumns
        call={call}
        side={
          <>
            {questions}
            {controls}
            <ModeSwitch call={call} />
          </>
        }
      />
    </Screen>
  );
}

/** A finished call, or a call a business made to the user's number (forwarded to their phone: no transcript). */
function QuietCall({ call }: { call: Call }) {
  const workspace = useSideNav();
  const inbound = call.direction === 'inbound';
  if (workspace)
    return (
      <Workspace
        side={
          inbound ? (
            <CallDetails call={call} />
          ) : (
            <>
              <CallDetails call={call} />
              <CallFacts call={call} />
              <CallRequest call={call} />
            </>
          )
        }
      >
        <BackLink />
        <CallHeader call={call} />
        {inbound ? null : (
          <>
            <OutcomeCard call={call} />
            <CallRecording call={call} />
          </>
        )}
      </Workspace>
    );
  return (
    <Screen>
      <BackLink />
      <CallHeader call={call} />
      {!inbound && (
        <>
          <OutcomeCard call={call} />
          <CallRecording call={call} />
          <CallFacts call={call} />
          <CallRequest call={call} />
        </>
      )}
    </Screen>
  );
}

/** The transcript with the owner panel right of it on wide screens and above it on narrow ones. */
function LiveColumns({ call, side }: { call: Call; side: ReactNode }) {
  return (
    <View className="gap-6 md:flex-row-reverse md:items-start">
      <View className="gap-6 md:flex-2">{side}</View>
      <View className="md:flex-3">
        <TranscriptLog call={call} />
      </View>
    </View>
  );
}

/** The page as a workspace: the call, and a side panel for what the user does and the facts. */
function Workspace({ children, side }: { children: ReactNode; side: ReactNode }) {
  return (
    <View className="flex-1 flex-row">
      <ScrollView className="flex-1" contentContainerClassName="w-full max-w-content gap-6 px-8 pt-6 pb-12" role="main">
        <AlertBanner />
        {children}
      </ScrollView>
      <ScrollView className="w-full max-w-side grow-0 border-l border-line" contentContainerClassName="gap-6 px-5 pt-6 pb-12" role="complementary" aria-label="This call">
        {side}
      </ScrollView>
    </View>
  );
}
