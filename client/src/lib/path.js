// What to celebrate on the learning path when the learner comes back from
// finishing `justCompletedId` for the first time: that node, the node it
// unlocked and, when the unlocked node starts a new level, that level.
export function celebrationFor(levels, justCompletedId) {
  const none = { completedId: null, unlockedId: null, openedLevelId: null };
  if (!levels || !justCompletedId) return none;

  const nodes = levels.flatMap((level) =>
    level.units.flatMap((unit) => unit.nodes.map((node) => ({ ...node, level: level.id }))),
  );
  const i = nodes.findIndex((node) => node.id === justCompletedId);
  if (i === -1 || nodes[i].status !== "completed") return none;

  const next = nodes[i + 1]?.status === "current" ? nodes[i + 1] : null;
  return {
    completedId: justCompletedId,
    unlockedId: next?.id ?? null,
    openedLevelId: next && next.level !== nodes[i].level ? next.level : null,
  };
}

// Which level tab Learn opens on: the level a lesson just opened, else the
// one of the lesson just finished (it can be behind the next one), else the
// one with the learner's next lesson, else the last open level (everything
// done), else the first.
export function defaultLevelId(levels, celebration) {
  if (!levels?.length) return null;
  if (celebration?.openedLevelId) return celebration.openedLevelId;
  const levelWith = (matches) =>
    levels.find((level) => level.units.some((unit) => unit.nodes.some(matches)));
  const finished = celebration?.completedId;
  const withFinished = finished && levelWith((node) => node.id === finished);
  if (withFinished) return withFinished.id;
  const withNext = levelWith((node) => node.status === "current");
  if (withNext) return withNext.id;
  return (levels.findLast((level) => level.status === "open") ?? levels[0]).id;
}
