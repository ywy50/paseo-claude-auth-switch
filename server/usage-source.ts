import { createHash } from "node:crypto";
import { z } from "zod";
import type { PluginServerContext } from "@getpaseo/plugin/server";
import type { SpendingLedger } from "./spending";
import type { KeyFile } from "../shared/settings";
export function registerSpendingSource(
  server: PluginServerContext,
  ledger: SpendingLedger,
  keys: () => Promise<KeyFile[]>,
) {
  server.registerUsageSource({
    id: "claude-key-spending",
    label: "Claude API spending",
    icon: "assets/icon.png",
    input: z.object({ keyId: z.string() }),
    discover: async (scope) => {
      const entries = await keys();
      const selected =
        scope.kind === "session" && scope.provider === "claude"
          ? scope.env.PASEO_CLAUDE_AUTH_KEY_ID
          : undefined;
      if (scope.kind === "session" && !selected) return [];
      return entries
        .filter((key) => scope.kind === "global" || key.id === selected)
        .map((key) => ({
          key:
            "key-" +
            createHash("sha256").update(key.id).digest("hex").slice(0, 32),
          label: key.name,
          harness: "Claude",
          input: { keyId: key.id },
        }));
    },
    fetch: async (input) => {
      const { keyId } = z.object({ keyId: z.string() }).parse(input);
      const row = (await ledger.summary(await keys())).keys.find(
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
