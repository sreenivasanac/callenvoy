import { useState } from 'react';
import { KeysCard, SetupCard, SignInCard, ToolsCard, useConnectionCheck, useKeys, type FreshKey } from '../components/Agents';
import { Loading } from '../components/Loading';
import { PageHead, Screen, T } from '../components/ui';
import { useSettings } from '../hooks';

/** Agents: sign in from an agent (no key), or use a key; and what the agent can do. */
export default function AgentsScreen() {
  const { config, error, reload } = useSettings();
  const keys = useKeys();
  const [fresh, setFresh] = useState<FreshKey | null>(null); // the key just created; shown once
  const check = useConnectionCheck(fresh, keys.setKeys, keys.gen);
  return (
    <Screen>
      <PageHead title="Agents">
        <T v="muted" className="max-w-read">
          Connect Claude, ChatGPT, Codex, Cursor, or any MCP client. Then ask it to make a call. Every call it places shows on the Calls page.
        </T>
      </PageHead>
      {config ? <SignInCard url={config.mcp_url} /> : <Loading error={error} retry={reload} label="Loading the MCP address" />}
      <KeysCard {...keys} reload={() => void keys.reload()} onCreated={setFresh} fresh={fresh} check={check} />
      {config ? <SetupCard url={config.mcp_url} fresh={fresh} /> : null}
      <ToolsCard />
    </Screen>
  );
}
