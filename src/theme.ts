export type Theme = "sang" | "toi" | "sepia";

const KEY = "asm-theme";

function isTheme(t: string | null | undefined): t is Theme {
  return t === "sang" || t === "toi" || t === "sepia";
}

export function getTheme(): Theme {
  const t = document.documentElement.dataset.theme;
  if (isTheme(t)) return t;
  try {
    const saved = localStorage.getItem(KEY);
    if (isTheme(saved)) return saved;
  } catch {
    /* bo qua loi localStorage */
  }
  return "sang";
}

export function setTheme(t: Theme) {
  document.documentElement.dataset.theme = t;
  try {
    localStorage.setItem(KEY, t);
  } catch {
    /* bo qua loi localStorage */
  }
}

export function applyTheme() {
  document.documentElement.dataset.theme = getTheme();
}
