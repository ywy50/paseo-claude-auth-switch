import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type {
  PluginClientContext,
  PluginScreenProps,
  PluginSidebarItemProps,
} from "@getpaseo/plugin/client";
import { SidebarRow } from "@getpaseo/plugin/client/ui";
import contributeControls from "./client/controls";
import { SettingsScreen } from "./client/settings-screen";
import { SpendingScreen } from "./client/spending-screen";

export function Sidebar({ currentScreen, openScreen }: PluginSidebarItemProps) {
  return (
    <SidebarRow
      icon="Wallet"
      active={currentScreen?.screenId === "usage"}
      onPress={() => openScreen({ screenId: "usage" })}
    />
  );
}

export function ClaudeApiScreen(props: PluginScreenProps) {
  const [tab, setTab] = useState<"spending" | "settings">("spending");
  const { colors } = props.theme;
  return (
    <View style={{ flex: 1, backgroundColor: colors.surface0 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12, paddingHorizontal: 16, borderBottomWidth: 1, borderColor: colors.border }}>
        {(["spending", "settings"] as const).map((option) => (
          <Pressable
            key={option}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === option }}
            onPress={() => setTab(option)}
            style={{ padding: 12, borderBottomWidth: 2, borderColor: tab === option ? colors.accent : colors.surface0 }}
          >
            <Text style={{ color: tab === option ? colors.foreground : colors.foregroundMuted }}>
              {option === "spending" ? "Spending" : "Key files and budgets"}
            </Text>
          </Pressable>
        ))}
      </View>
      {tab === "settings" ? (
        <SettingsScreen {...props} />
      ) : (
        <SpendingScreen {...props} />
      )}
    </View>
  );
}

export default function contribute(client: PluginClientContext) {
  const stopSettings = client.addSettingsScreen({
    id: "credentials",
    title: "Claude Auth Switch",
    icon: "KeyRound",
    Component: SettingsScreen,
  });
  const stopScreen = client.addScreen({
    id: "usage",
    title: "Claude API",
    Component: ClaudeApiScreen,
  });
  const stopSidebar = client.addSidebarHeaderItem({
    id: "claude-api",
    title: "Claude API",
    Component: Sidebar,
  });
  const stopControls = contributeControls(client);
  return () => {
    stopControls();
    stopSidebar();
    stopScreen();
    stopSettings();
  };
}
