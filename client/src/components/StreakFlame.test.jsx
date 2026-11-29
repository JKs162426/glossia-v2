import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { StreakFlame } from "./StreakFlame";

describe("StreakFlame", () => {
  it("is a moving blue fire while there's a streak", () => {
    const { container } = render(<StreakFlame active />);
    const svg = container.querySelector("svg.streak-flame");

    expect(svg).toBeInTheDocument();
    expect(svg.querySelector(".streak-flame-outer")).toBeInTheDocument();
    expect(svg.querySelector(".streak-flame-core")).toBeInTheDocument();
    // The outer flame is painted with the blue gradient defined in the svg.
    const gradientId = svg.querySelector("linearGradient").id;
    expect(svg.querySelector(".streak-flame-outer")).toHaveAttribute("fill", `url(#${gradientId})`);
  });

  it("is a still gray outline with no streak", () => {
    const { container } = render(<StreakFlame active={false} />);

    expect(container.querySelector(".streak-flame")).toBeNull();
    expect(container.querySelector("svg.streak-flame-out")).toBeInTheDocument();
  });

  it("gives each flame its own gradient id", () => {
    const { container } = render(
      <>
        <StreakFlame />
        <StreakFlame />
      </>,
    );
    const [a, b] = [...container.querySelectorAll("linearGradient")].map((g) => g.id);

    expect(a).not.toBe(b);
    expect(a).toMatch(/^[a-zA-Z0-9_-]+$/);
  });
});
