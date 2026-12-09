import React, { createContext, useContext, useState, useEffect, useRef } from "react";

const ThemeContext = createContext();

export function ThemeProvider({ children }) {
  const [dark, setDark] = useState(() => {
    try {
      const saved = localStorage.getItem("theme");
      return saved ? saved === "dark" : true;
    } catch {
      return true;
    }
  });

  const first = useRef(true);

  useEffect(() => {
    const root = window.document.documentElement;
    // Cross-fade colours on user toggles (not on first paint).
    let timer;
    if (!first.current) {
      root.classList.add("theme-transition");
      timer = window.setTimeout(() => root.classList.remove("theme-transition"), 500);
    }
    first.current = false;
    if (dark) {
      root.classList.add("dark");
      root.dataset.theme = "dark";
      root.style.colorScheme = "dark";
      localStorage.setItem("theme", "dark");
    } else {
      root.classList.remove("dark");
      root.dataset.theme = "light";
      root.style.colorScheme = "light";
      localStorage.setItem("theme", "light");
    }
    return () => window.clearTimeout(timer);
  }, [dark]);

  const toggle = () => setDark((prev) => !prev);
  const setTheme = (mode) => setDark(mode === "dark");

  return (
    <ThemeContext.Provider
      value={{
        dark,
        theme: dark ? "dark" : "light",
        toggle,
        setTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
