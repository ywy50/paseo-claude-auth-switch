import { createHash } from "node:crypto";
import { z } from "zod";
import { usd } from "../shared/spending";
import type { PluginServerContext } from "@getpaseo/plugin/server";
import type { SpendingLedger } from "./spending";
import type { KeyFile } from "../shared/settings";

const usageInput = z.object({ keyId: z.string(), agentId: z.string().nullable() });
export function registerSpendingSource(
  server: PluginServerContext,
  ledger: SpendingLedger,
  keys: () => Promise<KeyFile[]>,
) {
  server.registerUsageSource({
    id: "claude-key-spending",
    label: "Claude API spending",
    input: usageInput,
    discover: async (scope) => {
      if (scope.kind !== "session" || scope.provider !== "claude") return [];
      const selected = scope.env.PASEO_CLAUDE_AUTH_KEY_ID;
      if (!selected) return [];
      const agentId = scope.env.PASEO_CLAUDE_AUTH_AGENT_ID || null;
      return (await keys())
        .filter((key) => key.id === selected)
        .map((key) => ({
          key:
            "key-" +
            createHash("sha256").update(JSON.stringify([key.id, agentId ?? null])).digest("hex").slice(0, 32),
          label: key.name,
          harness: "Claude",
          input: { keyId: key.id, agentId: agentId ?? null },
        }));
    },
    fetch: async (input) => {
      const { keyId, agentId } = usageInput.parse(input);
      const summary = await ledger.summary(await keys());
      const row = summary.keys.find(
        (key) => key.id === keyId,
      );
      if (!row)
        return {
          status: "unavailable",
          problem: { kind: "no_quota", detail: "This named key was removed." },
        };
      return {
        status: "available",
        planLabel: "Local spending estimate",
        windows:
          row.allowanceUsd !== null && row.allowanceUsd > 0
            ? [
                {
                  id: "monthly",
                  label: "Cycle allowance estimate",
                  summary: true,
                  usedPct: (row.cycleUsd / row.allowanceUsd) * 100,
                  resetsAt: row.resetsAt,
                },
              ]
            : [],
        balances: [
          {
            id: "cycle",
            label: "Recorded this cycle",
            used: row.cycleUsd,
            remaining: row.remainingUsd,
            limit: row.allowanceUsd,
            unit: "usd",
            resetsAt: row.resetsAt,
          },
          {
            id: "recorded",
            label: "All recorded API spending",
            used: row.lifetimeUsd,
            unit: "usd",
          },
        ],
        details: [
          ...(agentId ? [{ id: "session-spending", label: "This session · recorded API spend", value: usd(summary.sessions[agentId] ?? 0) }] : []),
          {
            id: "coverage",
            label: "Coverage",
            value:
              "This Paseo daemon only; remaining is an upper-bound estimate, not Anthropic's balance.",
          },
          ...(row.missingSamples
            ? [
                {
                  id: "gaps",
                  label: "Unmeasured results this cycle",
                  value: String(row.missingSamples),
                },
              ]
            : []),
        ],
      };
    },
  });
}
