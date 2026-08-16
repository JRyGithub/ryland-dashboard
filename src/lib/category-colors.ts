// Validated categorical palette (dataviz skill, references/palette.md) —
// fixed order clears CVD/contrast checks, used as swatch presets and as the
// fallback for categories without a color assigned.
export const CATEGORY_COLOR_PALETTE = [
  "#2a78d6",
  "#eb6834",
  "#1baf7a",
  "#eda100",
  "#e87ba4",
  "#008300",
  "#4a3aa7",
  "#e34948",
];

export const getCategoryColor = (
  color: string | null,
  fallbackIndex: number,
) => color ?? CATEGORY_COLOR_PALETTE[fallbackIndex % CATEGORY_COLOR_PALETTE.length];
