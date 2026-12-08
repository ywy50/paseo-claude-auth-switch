import React from "react";
export function SidebarRow({
  onPress,
  active,
}: {
  onPress: () => void;
  active?: boolean;
}) {
  return (
    <button
      aria-label="Claude API"
      className={active ? "sidebar-row active" : "sidebar-row"}
      onClick={onPress}
    >
      ◈ Claude API
    </button>
  );
}
