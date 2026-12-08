import React from "react";
import type {
  PluginClientContext,
  PluginScreenProps,
  PluginSidebarItemProps,
} from "@getpaseo/plugin/client";
import { SidebarRow } from "@getpaseo/plugin/client/ui";
import contributeControls from "./client/controls";
import { AuthenticationScreen } from "./client/authentication-screen";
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
  return <SpendingScreen {...props}>{(usageForKey) => <SettingsScreen {...props} embedded usageForKey={usageForKey} />}</SpendingScreen>;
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
  const stopAuthentication = client.addScreen({
    id: "authentication",
    title: "Claude authentication",
    Component: AuthenticationScreen,
  });
  const stopControls = contributeControls(client);
  return () => {
    stopControls();
    stopAuthentication();
    stopSidebar();
    stopScreen();
    stopSettings();
  };
}
