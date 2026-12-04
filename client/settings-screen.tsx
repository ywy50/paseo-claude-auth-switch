import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSettings } from "@getpaseo/plugin/client";
import { preferences, defaultKeyFiles, type KeyFile } from "../shared/settings";

const inputStyle = {
  color: "#ddd",
  borderColor: "#777",
  borderWidth: 1,
  padding: 12,
  borderRadius: 6,
};
const buttonStyle = {
  padding: 12,
  alignSelf: "flex-start" as const,
  borderWidth: 1,
  borderColor: "#87d0a1",
  borderRadius: 6,
};
export function SettingsScreen() {
  const settings = useSettings(preferences);
  const [keys, setKeys] = useState<KeyFile[]>(() =>
    defaultKeyFiles.map((key) => ({ ...key })),
  );
  const [saved, setSaved] = useState(false);
  const current =
    settings.status === "ready" ? settings.values.keyFiles : undefined;
  useEffect(() => {
    if (current) {
      setKeys(current.map((key) => ({ ...key })));
    }
  }, [current]);
  if (settings.status !== "ready")
    return (
      <Text>
        {settings.status === "loading" ? "Loading settings…" : settings.error}
      </Text>
    );
  const validation = preferences.schema.safeParse({ keyFiles: keys });
  function update(id: string, values: Partial<KeyFile>) {
    setKeys((previous) =>
      previous.map((key) => (key.id === id ? { ...key, ...values } : key)),
    );
    setSaved(false);
  }
  return (
    <ScrollView contentContainerStyle={{ padding: 24, gap: 16 }}>
      <Text style={{ color: "#ddd", fontSize: 20 }}>API key files</Text>
      <Text style={{ color: "#aaa" }}>
        Name each key file, then choose it directly from a Claude session. Paths
        refer to the machine running the Paseo daemon; ~/ uses that machine’s
        home directory. Files contain only the API key.
      </Text>
      {keys.map((key, index) => (
        <View
          key={key.id}
          style={{
            gap: 10,
            padding: 16,
            borderWidth: 1,
            borderColor: "#444",
            borderRadius: 6,
          }}
        >
          <Text style={{ color: "#ddd" }}>Key file {index + 1}</Text>
          <TextInput
            accessibilityLabel={`Key file ${index + 1} name`}
            placeholder="Name, such as Personal or Work"
            placeholderTextColor="#aaa"
            value={key.name}
            onChangeText={(name) => update(key.id, { name })}
            style={inputStyle}
          />
          <TextInput
            accessibilityLabel={`Key file ${index + 1} path`}
            value={key.path}
            onChangeText={(path) => update(key.id, { path })}
            autoCapitalize="none"
            autoCorrect={false}
            style={inputStyle}
          />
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
            <Text style={{ color: "#ffc96b" }}>Remove</Text>
          </Pressable>
        </View>
      ))}
      <Pressable
        accessibilityRole="button"
        disabled={settings.saving}
        onPress={() => {
          setKeys((previous) => [
            ...previous,
            {
              id: `key-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
              name: "",
              path: "",
            },
          ]);
          setSaved(false);
        }}
        style={buttonStyle}
      >
        <Text style={{ color: "#ddd" }}>Add key file</Text>
      </Pressable>
      {!validation.success ? (
        <Text style={{ color: "#ffc96b" }}>
          {validation.error.issues[0].message}
        </Text>
      ) : null}
      {settings.saveError ? (
        <Text style={{ color: "#ffc96b" }}>{settings.saveError}</Text>
      ) : null}
      <Text style={{ color: "#aaa" }}>
        Removing a key file does not switch sessions to another key. A session
        using a removed entry must select another key or regular login before it
        can reopen.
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
        <Text style={{ color: "#ddd" }}>
          {settings.saving ? "Saving…" : "Save key files"}
        </Text>
      </Pressable>
      {saved ? (
        <Text style={{ color: "#87d0a1" }}>
          Saved. Key choices will refresh in each session. Running sessions keep
          their credentials until reopened.
        </Text>
      ) : null}
    </ScrollView>
  );
}
