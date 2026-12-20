import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { UserAvatar } from "./Avatar";
import AvatarPicker from "./AvatarPicker";
import { AVATARS } from "../lib/avatars";

describe("avatar list", () => {
  it("matches the server's list, in the same order", () => {
    // Tests run from client/, locally and in CI.
    const server = readFileSync(resolve("../server/src/config/avatars.js"), "utf8");
    const ids = [...server.matchAll(/"([a-z]+)"/g)].map(([, id]) => id);
    expect(AVATARS.map((avatar) => avatar.id)).toEqual(ids);
  });

  it("gives every avatar a label, two colors, an ink and a drawing", () => {
    for (const avatar of AVATARS) {
      expect(avatar.label).toBeTruthy();
      expect(avatar.colors).toHaveLength(2);
      expect(avatar.ink).toMatch(/^#[0-9a-f]{6}$/);
      expect(avatar.shapes.length).toBeGreaterThan(0);
    }
  });
});

describe("UserAvatar", () => {
  it("draws the picked avatar", () => {
    const { container } = render(<UserAvatar user={{ username: "ana", avatar: "comet" }} />);
    expect(container.querySelector(".avatar-art svg")).not.toBeNull();
    expect(container.textContent).toBe("");
  });

  it("shows the initial without an avatar, or with one no longer in the list", () => {
    const { container, rerender } = render(<UserAvatar user={{ username: "ana", avatar: null }} />);
    expect(container.textContent).toBe("A");
    rerender(<UserAvatar user={{ username: "ana", avatar: "owl" }} />);
    expect(container.textContent).toBe("A");
    expect(container.querySelector("svg")).toBeNull();
  });

  it("is hidden from screen readers, since the name next to it says whose it is", () => {
    const { container } = render(<UserAvatar user={{ username: "ana" }} size="lg" />);
    expect(container.firstChild).toHaveAttribute("aria-hidden", "true");
    expect(container.firstChild).toHaveClass("avatar-lg");
  });
});

describe("AvatarPicker", () => {
  const renderPicker = (value) => {
    const onChange = vi.fn();
    render(<AvatarPicker value={value} onChange={onChange} username="ana" />);
    return onChange;
  };

  it("offers the initial and every avatar, in a group named Avatar", () => {
    renderPicker(null);
    expect(screen.getByRole("group", { name: "Avatar" })).toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(AVATARS.length + 1);
    expect(screen.getByRole("radio", { name: "Use my initial" })).toBeChecked();
  });

  it("marks the current avatar and reports a new pick", () => {
    const onChange = renderPicker("sun");
    expect(screen.getByRole("radio", { name: "Sun" })).toBeChecked();
    fireEvent.click(screen.getByRole("radio", { name: "Planet" }));
    expect(onChange).toHaveBeenCalledWith("planet");
    fireEvent.click(screen.getByRole("radio", { name: "Use my initial" }));
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it("marks the initial when the saved avatar is no longer in the list", () => {
    renderPicker("owl");
    expect(screen.getByRole("radio", { name: "Use my initial" })).toBeChecked();
  });
});
