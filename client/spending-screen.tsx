import React, { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useRpc, type PluginScreenProps } from "@getpaseo/plugin/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { spending, newCycle, usd } from "../shared/spending";

export function SpendingScreen({
  theme,
  layout,
  params,
  onSettings,
}: { onSettings: () => void } & PluginScreenProps) {
  const colors = theme.colors;
  const read = useRpc(spending),
    reset = useRpc(newCycle),
    queryClient = useQueryClient();
  const [confirm, setConfirm] = useState<string | null>(null);
  const query = useQuery({
    queryKey: ["claude-spending"],
    queryFn: () => read({}),
    refetchInterval: 5000,
  });
  const change = useMutation({
    mutationFn: (keyId: string) => reset({ keyId }),
    onSuccess: async () => {
      setConfirm(null);
      await queryClient.invalidateQueries({ queryKey: ["claude-spending"] });
    },
  });
  const action = {
    padding: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 6,
    alignSelf: "flex-start" as const,
  };
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.surface0 }}
      contentContainerStyle={{ padding: layout.compact ? 16 : 24, gap: 18 }}
    >
      <View
        style={{
          flexDirection: layout.compact ? "column" : "row",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <Text style={{ color: colors.foreground, fontSize: 22 }}>
          Claude API spending
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={onSettings}
          style={action}
        >
          <Text style={{ color: colors.foreground }}>
            Key files and budgets
          </Text>
        </Pressable>
      </View>
      <Text style={{ color: colors.foregroundMuted }}>
        Recorded API costs from this Paseo daemon. Remaining is an upper-bound
        estimate against your configured allowance, not Anthropic’s balance.
        Other apps and machines are not included.
      </Text>
      {params.agentId ? (
        <Text style={{ color: colors.foreground, fontSize: 18 }}>
          This session: {usd(query.data?.sessions[params.agentId] ?? 0)}{" "}
          recorded API spend
        </Text>
      ) : null}
      {query.isPending ? (
        <Text style={{ color: colors.foreground }}>Loading spending…</Text>
      ) : null}
      {query.error ? (
        <Text style={{ color: colors.statusDanger }}>
          {query.error.message}
        </Text>
      ) : null}
      {change.error ? (
        <Text style={{ color: colors.statusDanger }}>
          {change.error.message}
        </Text>
      ) : null}
      {query.data?.keys.map((key) => (
        <View
          key={key.id}
          style={{
            gap: 12,
            padding: 16,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 8,
          }}
        >
          <Text
            style={{
              color: colors.foreground,
              fontSize: 18,
              fontWeight: "600",
            }}
          >
            {key.name}
          </Text>
          <View
            style={{
              flexDirection: layout.compact ? "column" : "row",
              gap: 20,
              justifyContent: "space-between",
            }}
          >
            {[
              { label: "Recorded this cycle", value: usd(key.cycleUsd) },
              {
                label: "Cycle allowance",
                value:
                  key.allowanceUsd === null ? "Not set" : usd(key.allowanceUsd),
              },
              {
                label: "Remaining estimate",
                value:
                  key.remainingUsd === null
                    ? "Set an allowance"
                    : `≤ ${usd(key.remainingUsd)}`,
              },
              { label: "All recorded spend", value: usd(key.lifetimeUsd) },
            ].map((row) => (
              <View key={row.label} style={{ gap: 5 }}>
                <Text style={{ color: colors.foregroundMuted, fontSize: 13 }}>
                  {row.label}
                </Text>
                <Text style={{ color: colors.foreground, fontSize: 20 }}>
                  {row.value}
                </Text>
              </View>
            ))}
          </View>
          <Text style={{ color: colors.foregroundMuted }}>
            Cycle started {new Date(key.cycleStartsAt).toLocaleString()}. Next
            scheduled rollover {new Date(key.resetsAt).toLocaleString()}.
          </Text>
          {key.firstTrackedAt ? (
            <Text style={{ color: colors.foregroundMuted }}>
              First recorded result:{" "}
              {new Date(key.firstTrackedAt).toLocaleString()}.
            </Text>
          ) : (
            <Text style={{ color: colors.foregroundMuted }}>
              No API results recorded yet. Costs before tracking started are not
              recovered.
            </Text>
          )}
          {key.missingSamples > 0 ? (
            <Text style={{ color: colors.statusWarning }}>
              {key.missingSamples} result(s) this cycle could not be costed
              safely. The first result after resuming or resetting a provider
              counter establishes a baseline; following changes are counted.
            </Text>
          ) : null}
          {confirm === key.id ? (
            <View style={{ gap: 10 }}>
              <Text style={{ color: colors.foreground }}>
                Set this cycle’s recorded spend to zero now? History and session
                totals are kept. The next scheduled monthly rollover stays the
                same. Turns finishing after this reset count in the new cycle.
              </Text>
              <View style={{ flexDirection: "row", gap: 12 }}>
                <Pressable
                  accessibilityRole="button"
                  disabled={change.isPending}
                  onPress={() => change.mutate(key.id)}
                  style={action}
                >
                  <Text style={{ color: colors.foreground }}>
                    Confirm new cycle
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setConfirm(null)}
                  style={action}
                >
                  <Text style={{ color: colors.foreground }}>Cancel</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <Pressable
              accessibilityRole="button"
              disabled={change.isPending}
              accessibilityLabel={`Start new cycle for ${key.name}`}
              onPress={() => setConfirm(key.id)}
              style={action}
            >
              <Text style={{ color: colors.foreground }}>
                Start new cycle now
              </Text>
            </Pressable>
          )}
        </View>
      ))}
      <Text style={{ color: colors.foregroundMuted, fontSize: 13 }}>
        Costs are counted from Claude’s cumulative USD counter, never from
        rounded token estimates. Missing results and billing outside this daemon
        can make the remaining estimate higher than the actual balance. No
        allowance is granted or enforced by this plugin.
      </Text>
    </ScrollView>
  );
}
