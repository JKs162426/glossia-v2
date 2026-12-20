// The preset avatars (users.avatar), on a 48×48 grid: a gradient circle in
// Glossia's colors and a motif from travel and discovery. The names must stay
// in sync with server/src/config/avatars.js. Drawn by components/Avatar.jsx.
//
// Each shape is [element, attributes]. `ink` is the motif's color: dark on
// the light backgrounds (gold, green, cyan), white on the others.

const CYAN = "#00d4ff";
const PURPLE = "#8b5cf6";
const GOLD = "#fbbf24";
const AMBER = "#f59e0b";
const GREEN = "#10b981";
const NIGHT = "#3b2f7a";
const DEEP = "#0e7490";

const DARK = "#14141a";
const WHITE = "#ffffff";

const line = (d, width = 2.5) => [
  "path",
  { d, fill: "none", strokeWidth: width, strokeLinecap: "round", strokeLinejoin: "round" },
];

export const AVATARS = [
  {
    id: "globe",
    label: "Globe",
    colors: [CYAN, PURPLE],
    ink: WHITE,
    shapes: [
      ["circle", { cx: 24, cy: 24, r: 11, fill: "none", strokeWidth: 2.5 }],
      ["ellipse", { cx: 24, cy: 24, rx: 5, ry: 11, fill: "none", strokeWidth: 2 }],
      line("M13 24h22", 2),
      line("M15.5 18h17M15.5 30h17", 1.5),
    ],
  },
  {
    id: "compass",
    label: "Compass",
    colors: [GOLD, AMBER],
    ink: DARK,
    shapes: [
      ["circle", { cx: 24, cy: 24, r: 12, fill: "none", strokeWidth: 2.5 }],
      ["path", { d: "M24 14.5 27.5 24h-7z", stroke: "none" }],
      [
        "path",
        { d: "M20.5 24h7L24 33.5z", fill: "none", strokeWidth: 1.8, strokeLinejoin: "round" },
      ],
      ["circle", { cx: 24, cy: 24, r: 1.6, stroke: "none" }],
    ],
  },
  {
    id: "plane",
    label: "Paper plane",
    colors: [PURPLE, CYAN],
    ink: WHITE,
    shapes: [
      [
        "path",
        {
          d: "M12 25 35 14l-6.5 21-6-7.5z",
          fillOpacity: 0.2,
          strokeWidth: 2.2,
          strokeLinejoin: "round",
        },
      ],
      line("M22.5 27.5 35 14", 2.2),
    ],
  },
  {
    id: "book",
    label: "Book",
    colors: [GREEN, CYAN],
    ink: DARK,
    shapes: [
      line(
        "M24 17.5c-3-2.5-7-3.2-11-2.6v17c4-.6 8 .1 11 2.6 3-2.5 7-3.2 11-2.6v-17c-4-.6-8 .1-11 2.6z",
        2.2,
      ),
      line("M24 17.5V34.5", 2),
    ],
  },
  {
    id: "chat",
    label: "Speech bubble",
    colors: [CYAN, GREEN],
    ink: DARK,
    shapes: [
      line(
        "M15 14h18a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H23l-6 5v-5h-2a3 3 0 0 1-3-3v-9a3 3 0 0 1 3-3z",
        2.2,
      ),
      ["circle", { cx: 19, cy: 21.5, r: 1.7, stroke: "none" }],
      ["circle", { cx: 24, cy: 21.5, r: 1.7, stroke: "none" }],
      ["circle", { cx: 29, cy: 21.5, r: 1.7, stroke: "none" }],
    ],
  },
  {
    id: "mountain",
    label: "Mountain",
    colors: [PURPLE, NIGHT],
    ink: WHITE,
    shapes: [
      ["path", { d: "M10 34 20 18l5 7.5 4-5L38 34z", stroke: "none" }],
      ["path", { d: "m17.2 22.5 2.8-4.5 2.6 3.9-1.6 1.6-1.4-1.4z", fill: NIGHT, stroke: "none" }],
      ["circle", { cx: 32, cy: 15, r: 3, fill: GOLD, stroke: "none" }],
    ],
  },
  {
    id: "sun",
    label: "Sun",
    colors: [GOLD, AMBER],
    ink: DARK,
    shapes: [
      ["circle", { cx: 24, cy: 24, r: 6, stroke: "none" }],
      line(
        "M24 11.5v3M24 33.5v3M11.5 24h3M33.5 24h3M15.2 15.2l2.1 2.1M30.7 30.7l2.1 2.1M15.2 32.8l2.1-2.1M30.7 17.3l2.1-2.1",
        2.5,
      ),
    ],
  },
  {
    id: "moon",
    label: "Moon",
    colors: [NIGHT, PURPLE],
    ink: WHITE,
    shapes: [
      ["path", { d: "M27 13a11.5 11.5 0 1 0 8 19.5A9.5 9.5 0 0 1 27 13z", stroke: "none" }],
      ["circle", { cx: 33, cy: 15, r: 1.3, stroke: "none" }],
      ["circle", { cx: 36.5, cy: 21.5, r: 0.9, stroke: "none" }],
    ],
  },
  {
    id: "wave",
    label: "Wave",
    colors: [CYAN, DEEP],
    ink: WHITE,
    shapes: [
      line("M11 20c2.2-2.5 4.4-2.5 6.5 0s4.3 2.5 6.5 0 4.3-2.5 6.5 0 4.3 2.5 6.5 0", 2.5),
      line("M11 27c2.2-2.5 4.4-2.5 6.5 0s4.3 2.5 6.5 0 4.3-2.5 6.5 0 4.3 2.5 6.5 0", 2.5),
      line("M15 34c2.2-2 4.4-2 6.5 0s4.3 2 6.5 0 4.3-2 6.5 0", 2),
    ],
  },
  {
    id: "leaf",
    label: "Leaf",
    colors: [GREEN, DEEP],
    ink: WHITE,
    shapes: [
      ["path", { d: "M14 34c0-12 8-20 20-20 0 12-8 20-20 20z", stroke: "none" }],
      [
        "path",
        {
          d: "M14 34 28.5 19.5",
          fill: "none",
          stroke: DEEP,
          strokeWidth: 2,
          strokeLinecap: "round",
        },
      ],
    ],
  },
  {
    id: "comet",
    label: "Comet",
    colors: [PURPLE, CYAN],
    ink: WHITE,
    shapes: [
      line("M25 23 13 35", 2.5),
      [
        "path",
        {
          d: "M22 19.5 14.5 27M28.5 26 21 33.5",
          fill: "none",
          strokeWidth: 2,
          strokeLinecap: "round",
          strokeOpacity: 0.6,
        },
      ],
      ["circle", { cx: 29.5, cy: 18.5, r: 5, stroke: "none" }],
    ],
  },
  {
    id: "planet",
    label: "Planet",
    colors: [AMBER, PURPLE],
    ink: WHITE,
    shapes: [
      ["circle", { cx: 24, cy: 24, r: 7.5, stroke: "none" }],
      [
        "ellipse",
        {
          cx: 24,
          cy: 24,
          rx: 15,
          ry: 4.5,
          fill: "none",
          strokeWidth: 2.2,
          transform: "rotate(-20 24 24)",
        },
      ],
    ],
  },
];

export const getAvatar = (id) => AVATARS.find((avatar) => avatar.id === id) ?? null;
