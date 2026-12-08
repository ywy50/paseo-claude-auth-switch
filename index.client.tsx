import React from "react";
import type {
  PluginClientContext,
  PluginScreenProps,
  PluginSidebarItemProps,
} from "@getpaseo/plugin/client";
import { SidebarRow } from "@getpaseo/plugin/client/ui";
import contributeControls from "./client/controls";
import { RegularLoginIcon, SelectedRegularLoginIcon } from "./client/menu-icon";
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
  return <SpendingScreen {...props}>{(usageForKey, heading) => <SettingsScreen heading={heading} {...props} embedded usageForKey={usageForKey} />}</SpendingScreen>;
}

export default function contribute(client: PluginClientContext) {
  const stopSettings = client.addSettingsScreen({
    id: "credentials",
    title: "Claude Auth Switch",
    icon: "KeyRound",
    Component: (props) => <ClaudeApiScreen {...props} params={{}} />,
  });
  const stopScreen = client.addScreen({
    id: "usage",
    title: "Claude API keys",
    Component: ClaudeApiScreen,
  });
  const stopSidebar = client.addSidebarHeaderItem({
    id: "claude-api",
    title: "Claude API keys",
    Component: Sidebar,
  });
  const stopControls = contributeControls(client, { checked: SelectedRegularLoginIcon, unchecked: RegularLoginIcon });
  return () => {
    stopControls();
    stopSidebar();
    stopScreen();
    stopSettings();
  };
}
