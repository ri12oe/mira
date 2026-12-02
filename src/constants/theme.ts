/**
 * Mira's colours, in one place. DESIGN.md explains where each one is used.
 *
 * The first block matches the "Mira colors" variables in the Figma file
 * (Mira V3). The second block holds colours the app used before the tokens
 * existed. They keep their exact values so nothing changes on screen, and
 * the polish pass folds them into the Figma tokens one flow at a time.
 */
export const Colors = {
  // ── Figma "Mira colors" ───────────────────────────────────────────
  /** Indigo: links, selection, the "I'm okay" button, focus */
  indigo: "#4338CA",
  /** Ink: headings, body text, the main CTA pill */
  ink: "#15163A",
  /** Canvas: screen background */
  canvas: "#F5F4FA",
  /** Lilac: selected / indigo-tinted surfaces */
  lilac: "#E7E4FB",
  lilacSoft: "#EEEDFB",
  /** Mint: "checked in" surfaces; text on mint uses mintText */
  mint: "#DDF3EE",
  mintText: "#08665A",
  /** Teal: the "checked in" hero card */
  teal: "#0B7A66",
  /** Sun: warm action surfaces ("Check in now", "I need help") */
  sun: "#FFE8DB",
  sunText: "#A8440F",
  sunDeep: "#8A3509",
  /** Amber: waiting / late surfaces */
  amber: "#FFF1D6",
  amberText: "#7A4B00",
  /** Dot's body colour (Dot itself is drawn only by components/dot.tsx) */
  dotOrange: "#FF9F6B",
  /** Slate: secondary text */
  slate: "#54566E",
  border: "#E6E4EF",
  borderStrong: "#DCD9E8",
  white: "#FFFFFF",

  // ── Incumbent colours (not in Figma yet; values kept as they were) ─
  indigoDeep: "#2D2A8C",
  lilacPale: "#F1EFFD",
  lilacLine: "#CFCBE3",
  lilacLine2: "#D9D6EA",
  lilacMist: "#E9E7F2",
  lilacDisabled: "#B9B4E6",
  canvasRaised: "#FAF9FD",
  canvasRaised2: "#F9F8FC",
  divider: "#EFEDF5",
  grayLine: "#F0F1F5",
  offDay: "#D6D4E0",
  skipped: "#B9B6C8",
  grayDisabled: "#C9C7D6",
  /** Muted grey text: 3.0:1 on canvas (fails 4.5:1), being retired */
  muted: "#8B8DA3",
  mutedAlt: "#8E8FA3",
  inkSoft: "#3A3C55",
  inkShadow: "#14173B",
  mintInk: "#075E4F",
  mintDeep: "#134A40",
  tealMid: "#157A66",
  tealSoft: "#2F8F7C",
  orange: "#C2551F",
  orangeDeep: "#9A4416",
  rust: "#8A3A12",
  sunInk: "#6B3A1D",
  amberPale: "#FFF3D1",
  amberInk: "#9A6408",
  amberInk2: "#7A4F06",
  amberInk3: "#7A4E05",
  amberInk4: "#8A5A06",
  amberStrong: "#D98E0B",
  amberBright: "#F5B53D",
  alert: "#C43A2B",
  alertText: "#A52F22",
  alertDeep: "#8C1D18",
  danger: "#B3261E",
  alertBg: "#FDE7E3",
  alertBg2: "#FDECEC",
  alertBg3: "#FDE4E1",
  alertLine: "#F0C2BA",
  alertBorder: "#E8998F",
  sky: "#DCEBFA",
  skyIcon: "#1D5FA8",
  rose: "#FDE4EC",
  roseIcon: "#B4325A",
} as const;

export type ColorToken = keyof typeof Colors;

/**
 * The three shadows of the redesign (Figma: Shadow/Card, Shadow/Float,
 * Shadow/Glow). Spread one into a style: `{ ...Shadows.card }`.
 * - card: cards, option cards and the round back button sit softly on the canvas
 * - float: things that hover over the screen (sheets, the floating tab bar)
 * - glow: the screen's main indigo button, in its own colour
 */
export const Shadows = {
  card: {
    shadowColor: Colors.ink,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 18,
    elevation: 2,
  },
  float: {
    shadowColor: Colors.ink,
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.16,
    shadowRadius: 34,
    elevation: 8,
  },
  glow: {
    shadowColor: Colors.indigo,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.28,
    shadowRadius: 24,
    elevation: 6,
  },
} as const;
