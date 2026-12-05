import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import Badges from "./Badges";

let response = {};

vi.mock("../hooks/useApi", () => ({ useApi: () => response }));

const badges = [
  {
    id: "on-fire",
    name: "On Fire",
    description: "Practice 7 days in a row.",
    icon: "flame",
    earnedAt: "2026-12-03T18:00:00.000Z",
  },
  {
    id: "night-owl",
    name: "Night Owl",
    description: "Finish a lesson between 11 PM and 4 AM.",
    icon: "moon",
    earnedAt: null,
  },
];

describe("Badges page", () => {
  it("lists every badge, with the date earned or how to earn it", () => {
    response = { data: { badges }, loading: false, error: null };
    render(<Badges />);

    expect(screen.getByText("You've earned 1 of 2.")).toBeInTheDocument();
    const [onFire, nightOwl] = screen.getAllByRole("listitem");
    expect(within(onFire).getByRole("heading", { name: "On Fire" })).toBeInTheDocument();
    expect(onFire).toHaveTextContent("Earned Dec 3, 2026");
    expect(onFire).toHaveClass("earned");
    expect(
      within(nightOwl).getByText("Finish a lesson between 11 PM and 4 AM."),
    ).toBeInTheDocument();
    expect(nightOwl).toHaveTextContent("Not earned yet");
    expect(nightOwl).toHaveClass("locked");
  });

  it("offers to retry when loading fails", () => {
    response = { data: null, loading: false, error: "Couldn't load data", reload: vi.fn() };
    render(<Badges />);

    expect(screen.getByText("Couldn't load data")).toBeInTheDocument();
    screen.getByRole("button", { name: "Retry" }).click();
    expect(response.reload).toHaveBeenCalled();
  });
});
