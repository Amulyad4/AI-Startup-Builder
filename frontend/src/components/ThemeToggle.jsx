import React from "react";
import { Sun, Moon } from "lucide-react";
import { useTheme } from "../context/ThemeContext";

export default function ThemeToggle() {
  const { dark, toggle } = useTheme();

  return (
    <button
      onClick={toggle}
      type="button"
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      aria-pressed={dark}
      className="relative inline-flex items-center justify-between w-14 h-7 rounded-full p-0.5 border border-borderContrast bg-surfaceAlt hover:border-accent transition-colors duration-200 cursor-pointer"
    >
      <span
        className={`relative z-10 flex items-center justify-center w-6 h-6 transition-colors ${
          !dark ? "text-accentInk" : "text-textMuted"
        }`}
        aria-hidden="true"
      >
        <Sun size={12} strokeWidth={2} />
      </span>
      <span
        className={`relative z-10 flex items-center justify-center w-6 h-6 transition-colors ${
          dark ? "text-accentInk" : "text-textMuted"
        }`}
        aria-hidden="true"
      >
        <Moon size={12} strokeWidth={2} />
      </span>

      <span
        aria-hidden="true"
        className="absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-accent transition-transform duration-200 ease-out"
        style={{
          transform: dark ? "translateX(26px)" : "translateX(0px)",
        }}
      />
    </button>
  );
}
