import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSettings, type PluginSurfaceProps } from "@getpaseo/plugin/client";
import { preferences, defaultKeyFiles, type KeyFile } from "../shared/settings";

type Draft = KeyFile & { amount: string; day: string; zone: string };
const draft = (key: KeyFile): Draft => ({
  ...key,
  amount:
    key.budget.allowanceUsd === null ? "" : String(key.budget.allowanceUsd),
  day: String(key.budget.billingDay),
  zone: key.budget.timeZone,
});
export function SettingsScreen({ theme, layout, embedded, usageForKey }: PluginSurfaceProps & { embedded?: boolean; usageForKey?: (id: string) => React.ReactNode }) {
  const colors = theme.colors;
  const inputStyle = {
    color: colors.foreground,
    borderColor: colors.border,
    borderWidth: 1,
    padding: 8,
    borderRadius: 6,
  };
  const buttonStyle = {
    padding: 8,
    alignSelf: "flex-start" as const,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: 6,
  };
  const settings = useSettings(preferences);
  const [keys, setKeys] = useState<Draft[]>(() => defaultKeyFiles.map(draft));
  const [saved, setSaved] = useState(false);
  const current =
    settings.status === "ready" ? settings.values.keyFiles : undefined;
  useEffect(() => {
    if (current) setKeys(current.map(draft));
  }, [current]);
  if (settings.status !== "ready")
    return (
      <Text style={{ color: colors.foreground }}>
        {settings.status === "loading" ? "Loading settings…" : settings.error}
      </Text>
    );
  const validation = preferences.schema.safeParse({
    keyFiles: keys.map((key) => ({
      ...key,
      budget: {
        allowanceUsd: key.amount.trim() ? Number(key.amount) : null,
        billingDay: Number(key.day),
        timeZone: key.zone,
      },
    })),
  });
  function update(id: string, values: Partial<Draft>) {
    setKeys((previous) =>
      previous.map((key) => (key.id === id ? { ...key, ...values } : key)),
    );
    setSaved(false);
  }
  const content = (
    <>
      {!embedded && <Text style={{ color: colors.foreground, fontSize: 20 }}>Key files and budgets</Text>}
      <Text style={{ color: colors.foregroundMuted }}>
        Name each key file, then choose it directly from a Claude session. Paths
        refer to the Paseo daemon machine; ~/ uses that machine’s home
        directory.
      </Text>
      {keys.map((key, index) => (
        <View
          key={key.id}
          style={{
            gap: 8,
            padding: 12,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 6,
          }}
        >
          <Text style={{ color: colors.foreground, fontSize: 15, fontWeight: "600" }}>{key.name.trim() || "New key file"}</Text>
          <Text style={{ color: colors.foregroundMuted }}>Key name</Text>
          <TextInput
            accessibilityLabel={`Key file ${index + 1} name`}
            placeholder="Personal or Work"
            placeholderTextColor={colors.foregroundMuted}
            value={key.name}
            onChangeText={(name) => update(key.id, { name })}
            style={inputStyle}
          />
          <Text style={{ color: colors.foregroundMuted }}>Key file path</Text>
          <TextInput
            accessibilityLabel={`Key file ${index + 1} path`}
            value={key.path}
            onChangeText={(path) => update(key.id, { path })}
            autoCapitalize="none"
            autoCorrect={false}
            style={inputStyle}
          />
          {usageForKey?.(key.id)}
          <Text style={{ color: colors.foreground, fontWeight: "600" }}>Budget and billing cycle</Text>
          <View
            style={{
              flexDirection: layout.compact ? "column" : "row",
              gap: 12,
            }}
          >
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={{ color: colors.foregroundMuted }}>
                Monthly allowance (USD, optional)
              </Text>
              <TextInput
                accessibilityLabel={`Key file ${index + 1} allowance USD`}
                placeholder="No allowance set"
                placeholderTextColor={colors.foregroundMuted}
                value={key.amount}
                onChangeText={(amount) => update(key.id, { amount })}
                keyboardType="decimal-pad"
                style={inputStyle}
              />
            </View>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={{ color: colors.foregroundMuted }}>
                Billing cycle day (1–31)
              </Text>
              <TextInput
                accessibilityLabel={`Key file ${index + 1} billing day`}
                value={key.day}
                onChangeText={(day) => update(key.id, { day })}
                keyboardType="number-pad"
                style={inputStyle}
              />
            </View>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={{ color: colors.foregroundMuted }}>Billing time zone</Text>
              <TextInput
                accessibilityLabel={`Key file ${index + 1} time zone`}
                value={key.zone}
                onChangeText={(zone) => update(key.id, { zone })}
                autoCapitalize="none"
                autoCorrect={false}
                style={inputStyle}
              />
            </View>
          </View>
          <Text style={{ color: colors.foregroundMuted, fontSize: 13 }}>
            The allowance is your planning budget, not a provider balance. Short
            months use their last day. No credit carries forward. Shared
            organization credits should be allocated between keys rather than
            entered in full for each.
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Remove key file ${index + 1}`}
            disabled={settings.saving}
            onPress={() => {
              setKeys((previous) =>
                previous.filter((candidate) => candidate.id !== key.id),
              );
              setSaved(false);
            }}
          >
            <Text style={{ color: colors.statusWarning }}>Remove</Text>
          </Pressable>
        </View>
      ))}
      <Pressable
        accessibilityRole="button"
        disabled={settings.saving}
        onPress={() => {
          setKeys((previous) => [
            ...previous,
            draft({
              ...defaultKeyFiles[0],
              id: `key-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
              name: "",
              path: "",
            }),
          ]);
          setSaved(false);
        }}
        style={buttonStyle}
      >
        <Text style={{ color: colors.foreground }}>Add key file</Text>
      </Pressable>
      {!validation.success ? (
        <Text style={{ color: colors.statusWarning }}>
          {validation.error.issues[0].message}
        </Text>
      ) : null}
      {settings.saveError ? (
        <Text style={{ color: colors.statusWarning }}>
          {settings.saveError}
        </Text>
      ) : null}
      <Text style={{ color: colors.foregroundMuted }}>
        Removing an entry never substitutes another key or deletes its spending
        history. Choose an available key or regular login before reopening an
        affected session.
      </Text>
      <Pressable
        accessibilityRole="button"
        disabled={settings.saving || !validation.success}
        onPress={async () => {
          if (validation.success)
            setSaved(await settings.save(validation.data, settings.revision));
        }}
        style={buttonStyle}
      >
        <Text style={{ color: colors.foreground }}>
          {settings.saving ? "Saving…" : "Save key files"}
        </Text>
      </Pressable>
      {saved ? (
        <Text style={{ color: colors.statusSuccess }}>
          Saved. Key choices will refresh in each session. Running sessions keep
          their credentials until reopened.
        </Text>
      ) : null}
    </>
  );
  if (embedded) return <View style={{ gap: 16 }}>{content}</View>;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.surface0 }} contentContainerStyle={{ padding: layout.compact ? 16 : 24, gap: 16 }}>
      {content}
    </ScrollView>
  );
}
