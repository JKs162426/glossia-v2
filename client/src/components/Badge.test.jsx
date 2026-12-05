import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { BadgeShelf, BadgeToast } from "./Badge";
import { TOAST_MS } from "../lib/badges";

// What GET /users/me/badges answers (see useApi below).
let response = {};

vi.mock("../hooks/useApi", () => ({ useApi: () => response }));

const badge = (id, name, earnedAt = null) => ({
  id,
  name,
  description: `How to earn ${name}.`,
  icon: "flame",
  earnedAt,
});

const BADGES = [
  badge("on-fire", "On Fire", "2026-12-01T18:00:00.000Z"),
  badge("first-hundred", "First Hundred"),
  badge("speed-run", "Speed Run", "2026-12-03T18:00:00.000Z"),
];

const inRouter = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>);

describe("BadgeShelf", () => {
  beforeEach(() => {
    response = { data: { badges: BADGES }, error: null };
  });

  it("shows the earned badges, newest first, with their name and date", () => {
    inRouter(<BadgeShelf />);

    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent("Badges2 of 3");
    const items = screen.getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual([
      "Speed Run · Dec 3, 2026",
      "On Fire · Dec 1, 2026",
    ]);
    expect(screen.getByRole("link", { name: "See all" })).toHaveAttribute("href", "/badges");
  });

  it("says how to earn badges when there are none yet", () => {
    response = { data: { badges: [badge("on-fire", "On Fire")] }, error: null };
    inRouter(<BadgeShelf />);

    expect(screen.getByText(/No badges yet/)).toBeInTheDocument();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("uses the heading level the page needs", () => {
    inRouter(<BadgeShelf headingLevel={2} />);
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Badges");
  });

  it("says when the badges couldn't load", () => {
    response = { data: null, error: "Network Error" };
    inRouter(<BadgeShelf />);
    expect(screen.getByText("Couldn't load your badges.")).toBeInTheDocument();
  });
});

describe("BadgeToast", () => {
  const earned = [
    { id: "on-fire", name: "On Fire", description: "Practice 7 days in a row.", icon: "flame" },
  ];

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("keeps an empty live region until a badge is earned", () => {
    const { rerender } = inRouter(<BadgeToast badges={[]} />);
    const region = screen.getByRole("status");
    expect(region).toBeEmptyDOMElement();

    rerender(
      <MemoryRouter>
        <BadgeToast badges={earned} />
      </MemoryRouter>,
    );
    expect(within(region).getByText("You earned: On Fire!")).toBeInTheDocument();
    expect(within(region).getByText("Practice 7 days in a row.")).toBeInTheDocument();
    expect(within(region).getByRole("link", { name: "See your badges" })).toHaveAttribute(
      "href",
      "/badges",
    );
  });

  it("shows nothing without badges", () => {
    inRouter(<BadgeToast badges={undefined} />);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("closes with its button", () => {
    inRouter(<BadgeToast badges={earned} />);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("goes away on its own, but not while the pointer or focus is on it", () => {
    inRouter(<BadgeToast badges={earned} />);
    const toast = screen.getByText("You earned: On Fire!").closest(".badge-toast");

    fireEvent.mouseEnter(toast);
    act(() => vi.advanceTimersByTime(TOAST_MS * 2));
    expect(screen.getByText("You earned: On Fire!")).toBeInTheDocument();

    fireEvent.mouseLeave(toast);
    act(() => vi.advanceTimersByTime(TOAST_MS - 100));
    expect(screen.getByText("You earned: On Fire!")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(200));
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });
});
