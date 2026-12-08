import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useRpc, type PluginScreenProps } from "@getpaseo/plugin/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { choose, keyFiles, keyMode, state, type AuthMode } from "../shared/rpc";

export function AuthenticationScreen({ theme, params }: PluginScreenProps) {
  const agentId = params.agentId;
  const colors = theme.colors;
  const readModes = useRpc(state);
  const readKeys = useRpc(keyFiles);
  const switchAuth = useRpc(choose);
  const queryClient = useQueryClient();
  const queryKey = ["claude-auth-choices", agentId];
  const choices = useQuery({
    queryKey,
    queryFn: async () => {
      const [modes, keys] = await Promise.all([readModes({}), readKeys({})]);
      return { selected: modes[agentId] ?? "regular", keys };
    },
    enabled: Boolean(agentId),
  });
  const change = useMutation({
    mutationFn: (mode: AuthMode) => switchAuth({ agentId, mode }),
    onSuccess: async (_, mode) => {
      queryClient.setQueryData(queryKey, { ...choices.data, selected: mode });
      await queryClient.invalidateQueries({ queryKey });
    },
  });
  const options = choices.data ? [
    { mode: "regular", label: "Use regular login" },
    ...choices.data.keys.map((key) => ({
      mode: keyMode(key.id),
      label: choices.data.keys.length === 1 && key.name === "API key"
        ? "Use API key"
        : `Use API key: ${key.name}`,
    })),
  ] : [];
  const error = change.error ?? choices.error;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.surface0 }}
      contentContainerStyle={{ padding: 16, gap: 12, width: "100%", maxWidth: 480, alignSelf: "center" }}
    >
      <Text style={{ color: colors.foregroundMuted }}>
        {agentId ? "Choose how this Claude session authenticates." : "Open the chooser from a Claude session."}
      </Text>
      {agentId && choices.isPending && <Text style={{ color: colors.foreground }}>Loading choices…</Text>}
      <View accessibilityRole="radiogroup" style={{ gap: 6 }}>
        {options.map(({ mode, label }) => {
          const selected = mode === choices.data?.selected;
          const disabled = change.isPending || selected;
          return (
            <Pressable
              key={mode}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected, disabled }}
              disabled={disabled}
              onPress={() => change.mutate(mode)}
              style={{ padding: 10, borderWidth: 1, borderRadius: 6, borderColor: selected ? colors.accent : colors.border }}
            >
              <Text style={{ color: colors.foreground }}>{label}{selected ? " · Current" : ""}</Text>
            </Pressable>
          );
        })}
      </View>
      {change.isPending && <Text style={{ color: colors.foregroundMuted }}>Switching…</Text>}
      {change.isSuccess && <Text style={{ color: colors.statusSuccess }}>Authentication switched. You can return to the session.</Text>}
      {error && <Text style={{ color: colors.statusDanger }}>{error.message}</Text>}
    </ScrollView>
  );
}
