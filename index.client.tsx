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
        onSettings={() => client.openSettings("credentials")}
      />
    ),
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
