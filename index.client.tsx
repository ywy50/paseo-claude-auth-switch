import React from "react";
import type {
  PluginClientContext,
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
function SettingsSidebar({ currentScreen, openScreen }: PluginSidebarItemProps) {
  return (
    <SidebarRow
      icon="KeyRound"
      active={currentScreen?.screenId === "key-settings"}
      onPress={() => openScreen({ screenId: "key-settings" })}
    />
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
    Component: (props) => (
      <SpendingScreen
        {...props}
        onSettings={() => client.openScreen({ screenId: "key-settings" })}
      />
    ),
  });
  const stopSidebar = client.addSidebarHeaderItem({
    id: "claude-api",
    title: "Claude API spending",
    Component: Sidebar,
  });
  const stopKeyScreen = client.addScreen({
    id: "key-settings",
    title: "Claude API settings",
    Component: SettingsScreen,
  });
  const stopKeySidebar = client.addSidebarHeaderItem({
    id: "claude-api-settings",
    title: "Claude API settings",
    Component: SettingsSidebar,
  });
  const stopControls = contributeControls(client);
  return () => {
    stopControls();
    stopKeySidebar();
    stopKeyScreen();
    stopSidebar();
    stopScreen();
    stopSettings();
  };
}
