export type CodeFontId = 'jetbrains' | 'plex' | 'fira' | 'source' | 'system';
export type LinkColorId = 'blue' | 'emerald' | 'indigo' | 'amber' | 'rose';
export type LinkUnderlineMode = 'hover' | 'always';

export interface SiteAppearancePrefs {
  codeFont: CodeFontId;
  codeSizePx: 12 | 13 | 14 | 15;
  showLineNumbers: boolean;
  linkColor: LinkColorId;
  linkUnderline: LinkUnderlineMode;
}

export const DEFAULT_APPEARANCE_PREFS: SiteAppearancePrefs = {
  codeFont: 'jetbrains',
  codeSizePx: 14,
  showLineNumbers: true,
  linkColor: 'blue',
  linkUnderline: 'hover',
};

const STORAGE_KEY = 'kestrel_appearance_prefs_v1';

export const CODE_FONT_OPTIONS: { id: CodeFontId; label: string; stack: string }[] = [
  {
    id: 'jetbrains',
    label: 'JetBrains Mono',
    stack: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
  },
  {
    id: 'plex',
    label: 'IBM Plex Mono',
    stack: '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
  },
  {
    id: 'fira',
    label: 'Fira Code',
    stack: '"Fira Code", ui-monospace, SFMono-Regular, Menlo, monospace',
  },
  {
    id: 'source',
    label: 'Source Code Pro',
    stack: '"Source Code Pro", ui-monospace, SFMono-Regular, Menlo, monospace',
  },
  {
    id: 'system',
    label: 'System SF Mono',
    stack: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Monaco, Consolas, monospace',
  },
];

export const LINK_COLOR_OPTIONS: {
  id: LinkColorId;
  label: string;
  light: string;
  dark: string;
}[] = [
  { id: 'blue', label: 'Swiss Cobalt', light: '#0052FF', dark: '#3B82F6' },
  { id: 'indigo', label: 'Deep Indigo', light: '#4F46E5', dark: '#818CF8' },
  { id: 'emerald', label: 'Signal Emerald', light: '#00875A', dark: '#30D158' },
  { id: 'amber', label: 'Warm Amber', light: '#B45309', dark: '#FF9F0A' },
  { id: 'rose', label: 'Carbon Slate', light: '#3F3F46', dark: '#A1A1AA' },
];

export function loadAppearancePrefs(): SiteAppearancePrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_APPEARANCE_PREFS;
    const parsed = JSON.parse(raw);
    return {
      codeFont: CODE_FONT_OPTIONS.some((o) => o.id === parsed.codeFont)
        ? parsed.codeFont
        : DEFAULT_APPEARANCE_PREFS.codeFont,
      codeSizePx:
        parsed.codeSizePx === 12 || parsed.codeSizePx === 13 || parsed.codeSizePx === 15
          ? parsed.codeSizePx
          : 14,
      showLineNumbers:
        typeof parsed.showLineNumbers === 'boolean' ? parsed.showLineNumbers : true,
      linkColor: LINK_COLOR_OPTIONS.some((o) => o.id === parsed.linkColor)
        ? parsed.linkColor
        : DEFAULT_APPEARANCE_PREFS.linkColor,
      linkUnderline: parsed.linkUnderline === 'always' ? 'always' : 'hover',
    };
  } catch {
    return DEFAULT_APPEARANCE_PREFS;
  }
}

export function saveAndApplyAppearancePrefs(prefs: SiteAppearancePrefs): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota issues
  }
  applyAppearanceCssVars(prefs);
}

export function applyAppearanceCssVars(prefs: SiteAppearancePrefs): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const fontOpt =
    CODE_FONT_OPTIONS.find((f) => f.id === prefs.codeFont) || CODE_FONT_OPTIONS[0];
  const colorOpt =
    LINK_COLOR_OPTIONS.find((c) => c.id === prefs.linkColor) || LINK_COLOR_OPTIONS[0];

  root.style.setProperty('--kestrel-code-font', fontOpt.stack);
  root.style.setProperty('--kestrel-code-size', `${prefs.codeSizePx}px`);
  root.style.setProperty('--kestrel-link-light', colorOpt.light);
  root.style.setProperty('--kestrel-link-dark', colorOpt.dark);
  root.style.setProperty(
    '--kestrel-link-decoration',
    prefs.linkUnderline === 'always' ? 'underline' : 'none'
  );
  root.dataset.codeLineNos = prefs.showLineNumbers ? 'true' : 'false';
}
