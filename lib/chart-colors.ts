/**
 * Chart colours, validated with the dataviz palette checker against the ink surface
 * #201e1f (dark mode): lightness band, chroma, CVD separation, normal-vision floor
 * and 3:1 contrast all pass. Each is a deeper step of the ghost's own wall colour,
 * so identity matches the rest of the UI while staying legible as a thin mark.
 */
export const SERIES: Record<string, string> = {
  "first-timer": "#e0609a",
  impatient: "#b38f1e",
  "keyboard-only": "#8f6cea",
};

/** Ordered magnitude (severity): one hue, dim → bright on the dark surface. */
export const SEVERITY_RAMP = {
  low: "#6d4038",
  medium: "#9c4d3c",
  high: "#cf5b3f",
  critical: "#ff7a57",
} as const;

/** Single-series accent (the red dot). */
export const ACCENT = "#fc4109";

export const CHART = {
  surface: "#2a2728",
  grid: "#3d393a",
  axis: "rgba(244,239,232,0.55)",
  text: "#f4efe8",
  muted: "rgba(244,239,232,0.62)",
} as const;
