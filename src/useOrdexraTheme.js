import { useState } from "react";

const themeKey = "ordexra-theme";

export function useOrdexraTheme() {
  const [dark, setDark] = useState(() => {
    const stored = localStorage.getItem(themeKey);
    return stored === "dark" || (stored !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  });

  function toggleTheme() {
    localStorage.setItem(themeKey, dark ? "light" : "dark");
    setDark(!dark);
  }

  return [dark, toggleTheme];
}
