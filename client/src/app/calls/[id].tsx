import { useLocalSearchParams } from 'expo-router';
import { type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import type { Call } from '../../api';
import { AlertBanner } from '../../components/AlertBanner';
import { BackLink } from '../../components/BackLink';
import { CallDetails, CallFacts, CallHeader, CallRecording, CallRequest, ModeSwitch, OutcomeCard, QuestionBox, SecretBox, TranscriptLog } from '../../components/CallDetail';
import { Loading } from '../../components/Loading';
import { OwnerControls } from '../../components/OwnerControls';
import { Screen } from '../../components/ui';
import { useCall, useSettings } from '../../hooks';
import { DIR } from '../../platform/head';
import { useSideNav } from '../../theme';

/** One call: live (transcript, question, owner panel) or finished (outcome, recording with transcript, options). */
export default function CallScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { call, error } = useCall(id);
  const { settings } = useSettings();
  const workspace = useSideNav() && DIR === 'b';
  if (!call)
    return (
      <Screen>
        <BackLink />
        <Loading error={error} label="Loading call" />
      </Screen>
    );

  const inbound = call.direction === 'inbound';
  // A request about a protected detail goes to the top of the page: only the user can answer it, here.
  const requests = call.open_questions.filter((q) => q.kind).map((q) => <SecretBox key={q.id} callId={call.id} q={q} />);
  const questions = call.open_questions.filter((q) => !q.kind).map((q) => <QuestionBox key={q.id} callId={call.id} q={q} />);
  const controls = <OwnerControls call={call} callbackNumber={settings?.callback_number || null} />;

  // Direction B, wide screens: the call in the middle, what the user does and the facts in a panel at the right.
  if (workspace)
    return (
      <Workspace
        side={
          inbound ? (
            <CallDetails call={call} />
          ) : call.finished ? (
            <>
              <CallDetails call={call} />
              <CallFacts call={call} />
            </>
          ) : (
            <>
              {controls}
              <ModeSwitch call={call} />
              <CallDetails call={call} />
            </>
          )
        }
      >
        <BackLink />
        {requests}
        {questions}
        <CallHeader call={call} />
        {inbound ? null : call.finished ? (
          <>
            <OutcomeCard call={call} />
            <CallRecording call={call} />
          </>
        ) : (
          <TranscriptLog call={call} />
        )}
      </Workspace>
    );

  if (call.finished)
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

  return (
    <Screen>
      <BackLink />
      {requests}
      <CallHeader call={call} />
      {!inbound && <LiveColumns call={call} side={<>{questions}{controls}<ModeSwitch call={call} /></>} />}
    </Screen>
  );
}

/** The transcript with the owner panel right of it on wide screens and above it on narrow ones. */
function LiveColumns({ call, side }: { call: Call; side: ReactNode }) {
  return (
    <View className="gap-6 md:flex-row-reverse md:items-start">
      <View className="gap-6 md:flex-1">{side}</View>
      <View className="md:flex-[1.5]">
        <TranscriptLog call={call} />
      </View>
    </View>
  );
}

/** Direction B: the page as a workspace with a side panel. */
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
