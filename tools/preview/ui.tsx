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

export function Icon({ name }: { name: string }) {
  return <span aria-hidden="true">{name === "CircleCheck" ? "●" : "○"}</span>;
}
