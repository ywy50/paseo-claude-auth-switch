import { test } from "node:test";
import assert from "node:assert/strict";
import contribute from "./client/controls.ts";
import { state, keyFiles } from "./shared/rpc.ts";
test("the composer opens one chooser action instead of a shared menu", async () => {
  const pills = new Map(),
    headers = new Map(),
    modes = {};
  const opened = [];
  const agent = {
    id: "existing",
    provider: "claude",
    workspaceId: "workspace",
    status: "idle",
  };
  let listener;
  const ctx = {
    openScreen: (input) => opened.push(input),
    paseo: {
      agents: {
        list: async () => ({
          subscription: {
            subscribe: (hooks) => {
              listener = hooks;
              hooks.snapshot({
                entries: [{ agent }],
                pageInfo: { hasMore: false },
              });
            },
          },
        }),
      },
    },
    rpc: async (contract, input) => {
      if (contract === keyFiles)
        return [
          { id: "default", name: "Personal" },
          { id: "work", name: "Work" },
        ];
      if (contract === state) return { ...modes };

      return { ok: true };
    },
    addComposerPill: (input) => {
      pills.set(input.agentId, input.button);
      return {
        update: (button) => pills.set(input.agentId, button),
        remove: () => pills.delete(input.agentId),
      };
    },
    addHeaderButton: (input) => {
      headers.set(input.workspaceId, input.button);
      return {
        update: (button) => headers.set(input.workspaceId, button),
        remove: () => headers.delete(input.workspaceId),
      };
    },
  };
  const stop = contribute(ctx);
  try {
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(pills.size, 1);
    assert.equal(headers.size, 0);
    const action = pills.get("existing").behavior;
    assert.equal(action.kind, "action");
    action.onPress();
    assert.deepEqual(opened, [{ screenId: "authentication", params: { agentId: "existing" } }]);
    listener.update({
      type: "agent_update",
      payload: { kind: "update", agent: { ...agent, status: "running" } },
    });
    assert.equal(pills.get("existing").disabled, true);
  } finally {
    stop();
  }
  assert.equal(pills.size, 0);
  assert.equal(headers.size, 0);
});
