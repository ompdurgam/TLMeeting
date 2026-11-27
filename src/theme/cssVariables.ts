import { colors } from "./colors";

/** primary600 → --primary-600, stCompletedBg → --st-completed-bg */
const cssName = (key: string) => "--" + key.replace(/([a-z])([A-Z0-9])/g, "$1-$2").toLowerCase();

const block = (selector: string, values: Record<string, string | undefined>, extra = "") =>
  `${selector}{${Object.entries(values)
    .map(([k, v]) => `${cssName(k)}:${v}`)
    .join(";")}${extra}}`;

/** Turns theme/colors.ts into the CSS variables used by every stylesheet. Rendered once, in app/layout.tsx. */
export const cssVariables = [
  block(":root", { ...colors.fixed, ...colors.light }, ";color-scheme:light"),
  block(':root[data-theme="dark"]', colors.dark, ";color-scheme:dark"),
  block(':root[data-contrast="high"]', colors.highContrastLight),
  block(':root[data-theme="dark"][data-contrast="high"]', colors.highContrastDark),
].join("\n");
