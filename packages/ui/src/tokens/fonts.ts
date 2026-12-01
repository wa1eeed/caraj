/**
 * Font-family stacks. The two brand fonts (IBM Plex Sans Arabic, Readex Pro) are
 * self-hosted at the app level via next/font and the Expo bundle (CLAUDE.md §3);
 * these stacks name them and provide fallbacks. The plate uses Arial Bold only.
 */
export const fontFamily = {
  ui: "'IBM Plex Sans Arabic', system-ui, sans-serif",
  display: "'Readex Pro', 'IBM Plex Sans Arabic', sans-serif",
  plate: "Arial, 'Arial Unicode MS', 'Helvetica Neue', sans-serif",
} as const;
