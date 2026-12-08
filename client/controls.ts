import type {
  PluginClientContext,
  PluginButtonRegistration,
} from "@getpaseo/plugin/client";
import {
  state,
  report,
  keyFiles,
  selectedKeyId,
  type AuthMode,
} from "../shared/rpc";
type Agent = {
  id: string;
  provider: string;
  workspaceId?: string | null;
  status: string;
};
export default function contribute(client: PluginClientContext) {
  const agents = new Map<string, Agent>();
  const pills = new Map<string, PluginButtonRegistration>();
  let modes: Record<string, AuthMode> = {};
  let keys: { id: string; name: string }[] = [];
  const lifetime = new AbortController();
  let stopped = false;
  function sync(agent: Agent) {
    if (stopped) return;
    if (agent.provider !== "claude" || !agent.workspaceId) {
      pills.get(agent.id)?.remove();
      pills.delete(agent.id);
      return;
    }
    const selected = modes[agent.id] || "regular";
    const selectedKey = keys.find((key) => key.id === selectedKeyId(selected));
    const apiLabel = selectedKey
      ? keys.length === 1 && selectedKey.name === "API key"
        ? "API key"
        : `API key · ${selectedKey.name}`
      : "API key unavailable";
    const button = {
      title: "Claude authentication",
      label: selected === "regular" ? "Claude: regular login" : `Claude: ${apiLabel}`,
      disabled: agent.status === "running" || agent.status === "initializing",
      icon: "KeyRound" as const,
      behavior: {
        kind: "action" as const,
        onPress: () => client.openScreen({ screenId: "authentication", params: { agentId: agent.id } }),
      },
    };
    const existing = pills.get(agent.id);
    if (existing) existing.update(button);
    else
      pills.set(
        agent.id,
        client.addComposerPill({
          id: "authentication",
          workspaceId: agent.workspaceId,
          agentId: agent.id,
          button,
        }),
      );
  }
  function track(agent: Agent) {
    agents.set(agent.id, agent);
    sync(agent);
  }
  async function refreshModes() {
    const [nextModes, nextKeys] = await Promise.all([
      client.rpc(state, {}),
      client.rpc(keyFiles, {}),
    ]);
    if (stopped) return;
    modes = nextModes;
    keys = nextKeys;
    for (const a of agents.values()) sync(a);
  }
  async function older(cursor: string | null | undefined) {
    while (cursor && !stopped) {
      const result = await client.paseo.agents.list({
        signal: lifetime.signal,
        page: { limit: 200, cursor },
      });
      for (const { agent } of result.entries) track(agent);
      cursor = result.pageInfo.hasMore ? result.pageInfo.nextCursor : null;
    }
  }
  void refreshModes().catch(() => {});
  const timer = setInterval(() => {
    void refreshModes().catch(() => {});
  }, 5000);
  void client.paseo.agents
    .list({ subscribe: {}, signal: lifetime.signal, page: { limit: 200 } })
    .then(({ subscription }) => {
      subscription.subscribe({
        snapshot: ({ entries, pageInfo }) => {
          for (const { agent } of entries) track(agent);
          void older(pageInfo.hasMore ? pageInfo.nextCursor : null).catch(
            () => {},
          );
        },
        update: (message) => {
          if (message.type !== "agent_update") return;
          const u = message.payload;
          if (u.kind === "remove") {
            agents.delete(u.agentId);
            pills.get(u.agentId)?.remove();
            pills.delete(u.agentId);
          } else track(u.agent);
        },
      });
    })
    .catch((error) => {
      void client
        .rpc(report, { registered: pills.size, error: String(error) })
        .catch(() => {});
    });
  const diagnostics = setTimeout(() => {
    void client.rpc(report, { registered: pills.size }).catch(() => {});
  }, 1500);
  return () => {
    clearTimeout(diagnostics);
    stopped = true;
    lifetime.abort();
    clearInterval(timer);
    for (const pill of pills.values()) pill.remove();
  };
}
