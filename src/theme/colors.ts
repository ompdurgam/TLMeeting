/* =========================================================================
   COLOURS — the only file in the app that contains colour values.

   Change a value here and it updates everywhere: Material UI components,
   CSS Modules, charts, the LED displays and the mobile app.

   How it works
   - Each key becomes a CSS variable:  primary600  →  var(--primary-600)
   - Material UI reads the same values in theme/theme.ts
   - `npm run check:colors` fails if a colour is written in any other file
   ========================================================================= */

/** Light theme — Indian e-Governance (Lakhpati Didi / MeetingOnline inspired) */
const light = {
  // Brand — Deep Government Emerald-Teal
  primary700: "#0b4635",
  primary600: "#0f5c46",
  primary500: "#177a5e",
  primary100: "#d4ebe3",
  primary50: "#edf7f3",
  onPrimary: "#ffffff",

  // Accent — Warm Marigold / Saffron
  accent500: "#b45309",
  accent50: "#fef3c7",
  accentFill: "#d97706",

  // Surfaces — Crisp off-white & warm neutral borders
  bgCanvas: "#f7f8f7",
  bgSurface: "#ffffff",
  bgSubtle: "#f4f6f5",
  bgSunken: "#ebeeec",
  border: "#dfe3e1",
  borderStrong: "#c2c9c5",
  cardBorder: "#dfe3e1",

  // Text
  text1: "#111827",
  text2: "#4b5563",
  text3: "#5f6878",

  // Status: text colour, tinted background, and solid fill
  stCompleted: "#157347",
  stCompletedBg: "#e8f5ee",
  stCompletedFill: "#198754",
  stDue: "#9a5b00",
  stDueBg: "#fef3c7",
  stDueFill: "#d97706",
  stOverdue: "#b91c1c",
  stOverdueBg: "#fee2e2",
  stOverdueFill: "#dc2626",
  stEscalated: "#9f1239",
  stEscalatedBg: "#ffe4e6",
  stEscalatedFill: "#be123c",
  stNotstarted: "#4b5563",
  stNotstartedBg: "#f1f3f2",
  stProgress: "#0f5c46",
  stProgressBg: "#e6f3ee",
  stProgressFill: "#177a5e",

  // Assistant / Drafting — restrained teal-slate (no neon purple)
  aiBg: "#edf7f3",
  aiBorder: "#b7dfd0",
  aiIcon: "#0f5c46",
  aiText: "#0b4635",
  onAi: "#ffffff",

  // Recording indicator
  recording: "#c81e32",

  // Photo-map placeholder
  mapLand: "#dfe8e3",

  // Shadows (tint of every drop shadow)
  shadow: "#101828",
};

/** Dark theme — same keys as light */
const dark: typeof light = {
  primary700: "#8cd4bc",
  primary600: "#5ec2a2",
  primary500: "#7ad0b4",
  primary100: "#17332a",
  primary50: "#112620",
  onPrimary: "#0b1411",

  accent500: "#f59e0b",
  accent50: "#2e200a",
  accentFill: "#f59e0b",

  bgCanvas: "#0e1311",
  bgSurface: "#151c19",
  bgSubtle: "#1a221f",
  bgSunken: "#202a26",
  border: "#2a3631",
  borderStrong: "#3d4d47",
  cardBorder: "#2a3631",

  text1: "#f3f4f6",
  text2: "#a7b3ae",
  text3: "#909e98",

  stCompleted: "#4ade80",
  stCompletedBg: "#132a1d",
  stCompletedFill: "#22c55e",
  stDue: "#fbbf24",
  stDueBg: "#2e240e",
  stDueFill: "#f59e0b",
  stOverdue: "#f87171",
  stOverdueBg: "#331717",
  stOverdueFill: "#ef4444",
  stEscalated: "#fb7185",
  stEscalatedBg: "#31161e",
  stEscalatedFill: "#f43f5e",
  stNotstarted: "#9ca3af",
  stNotstartedBg: "#1e2623",
  stProgress: "#5ec2a2",
  stProgressBg: "#122922",
  stProgressFill: "#2ea885",

  aiBg: "#122620",
  aiBorder: "#265244",
  aiIcon: "#5ec2a2",
  aiText: "#9fe0ca",
  onAi: "#0b1411",

  recording: "#ff7a88",

  mapLand: "#22302a",

  shadow: "#000000",
};

/** High contrast — only the keys that change */
const highContrastLight: Partial<typeof light> = {
  border: "#5b6472",
  borderStrong: "#2b313a",
  cardBorder: "#2b313a",
  text2: "#1f2937",
  text3: "#374151",
};
const highContrastDark: Partial<typeof light> = {
  border: "#8a94a4",
  borderStrong: "#c4cad4",
  cardBorder: "#c4cad4",
  text2: "#e5e7eb",
  text3: "#d1d5db",
};

/** Fixed colours — the same in light and dark */
const fixed = {
  // Text and lines on any dark or brand surface
  onDark: "#ffffff",
  onDarkMuted: "#cbd5ee",
  ink: "#111827",

  // Navigation badges
  navBadge: "#fdecea",
  navBadgeText: "#c5281d",

  // Banners (next meeting, login, hub)
  heroFrom: "#0b4635",
  heroAccent: "#d97706",
  onHeroAccent: "#ffffff",

  // Official documents (always printed on white paper)
  paper: "#ffffff",
  paperText: "#111827",
  paperText2: "#4b5563",
  paperText3: "#6b7280",
  paperLine: "#cdd5e1",
  paperBrand: "#0f5c46",
  paperMark: "#fff4d6",
  paperMarkLine: "#b27a00",
  paperDesk: "#eef2f7",

  // LED and lounge displays
  ledBackdrop: "#070d18",
  ledMid: "#0f1f3d",
  ledBase: "#0b1730",
  ledText: "#f3f6fb",
  ledText2: "#c9d7ec",
  ledText3: "#a9bedc",
  ledText4: "#8ea3c4",
  ledAccent: "#f29a4a",
  ledAccentSoft: "#ffd2a8",
  ledWarn: "#f2c14e",
  ledOk: "#4cc26e",
  ledRed: "#ff6b60",
  ledRec: "#ff5468",
  ledEscalated: "#e3b5f2",
  ledEscalatedBg: "#c27bdb2e",

  // WhatsApp previews (WhatsApp's own colours)
  waBar: "#075e54",
  waGreen: "#25d366",
  waTeal: "#128c7e",
  waLink: "#027eb5",
  waChat: "#e9e1d8",
  waOut: "#dcf8c6",
  waText: "#111b21",
  waMeta: "#667781",
  waLine: "#eeeeee",
  waHover: "#f5f5f5",
  waDay: "#e1f2fb",
  waDayText: "#3b4a54",
  waIcon: "#1a8f50",

  // Phone frame
  phoneFrame: "#0d1626",
};

/** Department tags — one colour each */
export const departmentColors = {
  health: "#d93025",
  school: "#1a73e8",
  finance: "#0b8043",
  revenue: "#e07b1f",
  rural: "#7b1fa2",
  pwd: "#795548",
  water: "#00838f",
  home: "#455a64",
  agri: "#558b2f",
  energy: "#f9a825",
  social: "#ad1457",
  wcd: "#c2185b",
  higher: "#3949ab",
  industries: "#6d4c41",
  labour: "#5e35b1",
  transport: "#0277bd",
  housing: "#00695c",
  forest: "#2e7d32",
  fisheries: "#0097a7",
  tourism: "#ef6c00",
  it: "#1565c0",
  cooperation: "#8d6e63",
  food: "#9e9d24",
  planning: "#546e7a",
};

export const colors = { light, dark, highContrastLight, highContrastDark, fixed };
