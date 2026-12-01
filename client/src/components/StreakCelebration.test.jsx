import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { StreakCelebration } from "./StreakCelebration";

describe("<StreakCelebration>", () => {
  it("shows the streak with its big blue flame", () => {
    const { container } = render(<StreakCelebration days={5} />);

    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.getByText(/day streak!/)).toBeInTheDocument();
    expect(screen.getByText("You kept your streak going. See you tomorrow!")).toBeInTheDocument();
    expect(container.querySelector("svg.streak-flame")).toHaveAttribute("width", "88");
  });

  it("says a 1-day streak has just started", () => {
    render(<StreakCelebration days={1} />);
    expect(screen.getByText(/Your streak has started/)).toBeInTheDocument();
  });

  it("shows nothing without a new streak", () => {
    const { container } = render(<StreakCelebration days={null} />);
    expect(container).toBeEmptyDOMElement();
  });
});
