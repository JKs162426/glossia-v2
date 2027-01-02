import { describe, it, expect } from "vitest";
import { celebrationFor, defaultLevelId } from "./path";

// The shape GET /api/learn/path returns, trimmed to what matters here.
const node = (id, status) => ({ id, status });
const levels = [
  {
    id: "A1",
    completed: 2,
    total: 2,
    units: [{ nodes: [node("a1-u1-l1", "completed"), node("a1-u1-test", "completed")] }],
  },
  {
    id: "A2",
    completed: 1,
    total: 3,
    units: [
      {
        nodes: [node("a2-u1-l1", "completed"), node("a2-u1-l2", "current"), node("a2-u1-test", "locked")],
      },
    ],
  },
];
const none = { completedId: null, unlockedId: null, openedLevelId: null };

describe("celebrationFor", () => {
  it("celebrates nothing when no lesson was just completed", () => {
    expect(celebrationFor(levels, null)).toEqual(none);
    expect(celebrationFor(null, "a2-u1-l1")).toEqual(none);
  });

  it("celebrates the finished node and the one it unlocked", () => {
    expect(celebrationFor(levels, "a2-u1-l1")).toEqual({
      completedId: "a2-u1-l1",
      unlockedId: "a2-u1-l2",
      openedLevelId: null,
    });
  });

  it("also celebrates the new level when the unlocked node starts it", () => {
    const fresh = structuredClone(levels);
    fresh[1].units[0].nodes[0].status = "current";
    fresh[1].units[0].nodes[1].status = "locked";
    expect(celebrationFor(fresh, "a1-u1-test")).toEqual({
      completedId: "a1-u1-test",
      unlockedId: "a2-u1-l1",
      openedLevelId: "A2",
    });
  });

  it("doesn't unlock anything when the next node isn't the current one", () => {
    // a1-u1-l1 was finished long ago: its next node is completed, not current.
    expect(celebrationFor(levels, "a1-u1-l1")).toEqual({
      completedId: "a1-u1-l1",
      unlockedId: null,
      openedLevelId: null,
    });
  });

  it("opens no level after the last checkpoint with content: the next one is coming soon", () => {
    const done = structuredClone(levels);
    done[1].units[0].nodes.forEach((n) => (n.status = "completed"));
    done.push({ id: "B1", status: "coming_soon", completed: 0, total: 0, units: [] });
    const celebration = celebrationFor(done, "a2-u1-test");
    expect(celebration).toEqual({ ...none, completedId: "a2-u1-test" });
    // Learn stays on A2 instead of jumping to B1.
    const path = done.map((level) => ({ status: "open", ...level }));
    expect(defaultLevelId(path, celebration)).toBe("A2");
  });

  it("celebrates nothing if the server doesn't show the node as completed", () => {
    expect(celebrationFor(levels, "a2-u1-l2")).toEqual(none);
    expect(celebrationFor(levels, "a9-u1-l1")).toEqual(none);
  });
});

describe("defaultLevelId", () => {
  const level = (id, status, nodeStatuses) => ({
    id,
    status,
    units: [{ nodes: nodeStatuses.map((nodeStatus, i) => node(`${id}-${i}`, nodeStatus)) }],
  });
  const soon = (id) => ({ id, status: "coming_soon", units: [] });

  it("opens the level with the next lesson", () => {
    const path = [level("A1", "open", ["completed", "current"]), level("A2", "locked", ["locked"])];
    expect(defaultLevelId(path, none)).toBe("A1");
    const later = [
      level("A1", "open", ["completed"]),
      level("A2", "open", ["current"]),
      soon("B1"),
    ];
    expect(defaultLevelId(later, none)).toBe("A2");
  });

  it("opens the level a lesson just opened", () => {
    const path = [level("A1", "open", ["completed", "current"]), level("A2", "open", ["current"])];
    expect(defaultLevelId(path, { ...none, openedLevelId: "A2" })).toBe("A2");
  });

  it("stays on the level of a lesson just finished behind the next one", () => {
    const path = [
      level("A1", "open", ["completed", "available"]),
      level("A2", "open", ["current"]),
    ];
    expect(defaultLevelId(path, celebrationFor(path, "A1-0"))).toBe("A1");
  });

  it("opens the last open level when everything is done, never a coming-soon one", () => {
    const done = [
      level("A1", "open", ["completed"]),
      level("A2", "open", ["completed"]),
      soon("B1"),
    ];
    expect(defaultLevelId(done, none)).toBe("A2");
  });

  it("has nothing to open without levels", () => {
    expect(defaultLevelId(undefined, none)).toBeNull();
    expect(defaultLevelId([], none)).toBeNull();
  });
});
