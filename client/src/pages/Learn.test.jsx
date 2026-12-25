import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import Learn from "./Learn";

const node = (id, status, type = "lesson") => ({
  id,
  type,
  status,
  title: id,
  wordCount: 6,
  stars: status === "completed" ? 3 : 0,
});

const level = (id, status, nodes) => ({
  id,
  title: `${id} title`,
  description: "",
  status,
  completed: nodes.filter((n) => n.status === "completed").length,
  total: nodes.length,
  units: nodes.length ? [{ id: `${id}-u1`, title: `${id} unit`, icon: "chat", nodes }] : [],
});

// What GET /api/learn/path returns right after finishing the first lesson.
const afterFirstLesson = [
  level("A1", "open", [
    node("a1-u1-l1", "completed"),
    node("a1-u1-l2", "current"),
    node("a1-u1-test", "locked", "checkpoint"),
  ]),
  level("A2", "locked", [node("a2-u1-l1", "locked"), node("a2-u1-l2", "locked")]),
  level("B1", "coming_soon", []),
  level("B2", "coming_soon", []),
];
// Right after passing A1's checkpoint, which opened A2.
const afterA1 = [
  level("A1", "open", [
    node("a1-u1-l1", "completed"),
    node("a1-u1-test", "completed", "checkpoint"),
  ]),
  level("A2", "open", [node("a2-u1-l1", "current"), node("a2-u1-l2", "locked")]),
  level("B1", "coming_soon", []),
  level("B2", "coming_soon", []),
];

let levels = afterFirstLesson;
vi.mock("../hooks/useApi", () => ({
  useApi: () => ({ loading: false, error: null, data: { levels } }),
}));
vi.mock("../context/language-context", () => ({ useLanguage: () => ({ targetLanguage: "es" }) }));

// Shows the router's history state so the test can read it.
function StateSpy() {
  return <output data-testid="history-state">{JSON.stringify(useLocation().state)}</output>;
}

const renderLearn = (state) =>
  render(
    <MemoryRouter initialEntries={[{ pathname: "/learn", state }]}>
      <Routes>
        <Route
          path="/learn"
          element={
            <>
              <Learn />
              <StateSpy />
            </>
          }
        />
      </Routes>
    </MemoryRouter>,
  );

const nodeEl = (id) => document.querySelector(`[data-node-id="${id}"]`);
const tab = (name) => screen.getByRole("tab", { name: new RegExp(`^(Locked )?${name}\\b`) });

beforeEach(() => {
  levels = afterFirstLesson;
});

describe("<Learn> unlock animation", () => {
  it("marks the finished node and the one it unlocked, with a lock to shake off", () => {
    renderLearn({ justCompleted: "a1-u1-l1" });

    expect(nodeEl("a1-u1-l1")).toHaveClass("just-completed");
    expect(nodeEl("a1-u1-l2")).toHaveClass("current", "just-unlocked");
    expect(nodeEl("a1-u1-l2").querySelector(".unlock-lock")).toBeInTheDocument();
    expect(nodeEl("a1-u1-test")).not.toHaveClass("just-unlocked");
  });

  it("clears the history state so a reload doesn't replay it, but keeps animating", () => {
    renderLearn({ justCompleted: "a1-u1-l1" });
    expect(screen.getByTestId("history-state")).toHaveTextContent("null");
    expect(nodeEl("a1-u1-l2")).toHaveClass("just-unlocked");
  });

  it("animates nothing on a normal visit", () => {
    renderLearn(undefined);
    expect(document.querySelector(".just-completed, .just-unlocked")).toBeNull();
    expect(screen.getByText("Start")).toBeInTheDocument();
  });
});

describe("<Learn> level tabs", () => {
  it("shows A1 | A2 | B1 | B2 with their progress, on the level with the next lesson", () => {
    renderLearn(undefined);
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((t) => t.id)).toEqual([
      "level-tab-A1",
      "level-tab-A2",
      "level-tab-B1",
      "level-tab-B2",
    ]);
    expect(tab("A1")).toHaveAttribute("aria-selected", "true");
    expect(tab("A1")).toHaveAccessibleName("A1 1 of 3 lessons done");
    expect(tab("A2")).toHaveAccessibleName("Locked A2 0 of 2 lessons done");
    expect(tab("B1")).toHaveAccessibleName("B1 Coming soon");

    // Only the selected tab is in the Tab order; its panel is labelled by it.
    expect(tabs.map((t) => t.tabIndex)).toEqual([0, -1, -1, -1]);
    const panel = screen.getByRole("tabpanel");
    expect(panel).toHaveAccessibleName(/^A1/);
    expect(tab("A1")).toHaveAttribute("aria-controls", panel.id);
    expect(within(panel).getByText("A1 unit")).toBeInTheDocument();
  });

  it("moves with the arrow keys, Home and End, wrapping around", () => {
    renderLearn(undefined);
    fireEvent.keyDown(tab("A1"), { key: "ArrowRight" });
    expect(tab("A2")).toHaveAttribute("aria-selected", "true");
    expect(tab("A2")).toHaveFocus();
    expect(screen.getByRole("tabpanel")).toHaveTextContent("A2 unit");

    fireEvent.keyDown(tab("A2"), { key: "End" });
    expect(tab("B2")).toHaveFocus();
    expect(screen.getByRole("tabpanel")).toHaveTextContent("B2 is coming soon");

    fireEvent.keyDown(tab("B2"), { key: "ArrowRight" });
    expect(tab("A1")).toHaveFocus();
    fireEvent.keyDown(tab("A1"), { key: "ArrowLeft" });
    expect(tab("B2")).toHaveFocus();
    fireEvent.keyDown(tab("B2"), { key: "Home" });
    expect(tab("A1")).toHaveAttribute("aria-selected", "true");
  });

  it("opens a tab on click, and shows locked lessons as locked", () => {
    renderLearn(undefined);
    fireEvent.click(tab("A2"));
    expect(nodeEl("a2-u1-l1")).toHaveClass("locked");
    expect(nodeEl("a2-u1-l1")).toHaveAccessibleName("a2-u1-l1 — locked");
  });

  it("opens on the level a checkpoint just unlocked, and celebrates it", () => {
    levels = afterA1;
    renderLearn({ justCompleted: "a1-u1-test" });
    expect(tab("A2")).toHaveAttribute("aria-selected", "true");
    expect(document.querySelector(".level-header")).toHaveClass("just-opened");
    expect(nodeEl("a2-u1-l1")).toHaveClass("current", "just-unlocked");
  });
});
