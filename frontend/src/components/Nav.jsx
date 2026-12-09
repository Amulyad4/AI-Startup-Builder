import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Menu, X, LogOut } from "lucide-react";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";
import { scrollToId } from "../hooks/useSmoothScroll";

const SECTIONS = [
  { id: "agents", label: "Agents" },
  { id: "process", label: "Process" },
  { id: "deliverables", label: "Deliverables" },
];

export default function Nav({ go, current, user, setUser }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  // Scroll-spy for the landing page sections
  const [section, setSection] = useState(null);
  useEffect(() => {
    if (current !== "landing") { setSection(null); return undefined; }
    const els = SECTIONS.map((x) => document.getElementById(x.id)).filter(Boolean);
    if (!els.length || !("IntersectionObserver" in window)) return undefined;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) setSection(e.target.id); }),
      { rootMargin: "-40% 0px -55% 0px" }
    );
    els.forEach((el) => io.observe(el));
    const onTop = () => { if (window.scrollY < 200) setSection(null); };
    window.addEventListener("scroll", onTop, { passive: true });
    return () => { io.disconnect(); window.removeEventListener("scroll", onTop); };
  }, [current]);

  const onLanding = current === "landing";
  const links = onLanding
    ? [
        ...SECTIONS.map((x) => ({ ...x, anchor: true })),
        ...(user ? [{ id: "dashboard", label: "Dashboard" }] : [{ id: "auth", label: "Sign in" }]),
      ]
    : user
    ? [
        { id: "dashboard", label: "Dashboard" },
        { id: "questions", label: "New idea" },
        { id: "history", label: "History" },
        { id: "landing", label: "Home" },
      ]
    : [
        { id: "landing", label: "Home" },
        { id: "auth", label: "Sign in" },
      ];

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-[background-color,border-color,backdrop-filter] duration-500 ${
        scrolled
          ? "bg-bg/75 backdrop-blur-xl border-border"
          : "bg-transparent border-transparent"
      }`}
    >
      <div className={`max-w-7xl mx-auto px-5 sm:px-8 flex items-center justify-between gap-4 transition-[height] duration-500 ${scrolled ? "h-14" : "h-16"}`}>
        <button
          type="button"
          onClick={() => go(user ? "dashboard" : "landing")}
          className="cursor-pointer border-none bg-transparent p-1 -ml-1 rounded-lg text-left"
          aria-label={user ? "StartupBuilder Dashboard" : "StartupBuilder Home"}
        >
          <Logo size="compact" />
        </button>

        <nav aria-label="Primary" className="hidden md:flex items-center">
          <ul className="flex items-center gap-1 list-none m-0 p-0">
            {links.map((l) => {
              const isActive = l.anchor ? section === l.id : current === l.id && !onLanding;
              const act = () => (l.anchor ? scrollToId(l.id) : go(l.id));
              return (
                <li key={l.id}>
                  <button
                    type="button"
                    onClick={act}
                    aria-current={isActive ? (l.anchor ? "location" : "page") : undefined}
                    className={`relative px-3.5 py-2 whitespace-nowrap text-xs font-medium tracking-[0.06em] uppercase transition-colors duration-300 cursor-pointer border-none bg-transparent ${
                      isActive ? "text-text" : "text-textMuted hover:text-text"
                    }`}
                  >
                    <span>{l.label}</span>
                    {isActive && (
                      <motion.span
                        layoutId="nav-underline"
                        aria-hidden="true"
                        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute inset-x-3.5 -bottom-0.5 h-px bg-accent"
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-3">
          <ThemeToggle />

          {user ? (
            <div className="hidden sm:flex items-center gap-2 bg-surface border border-border px-2.5 py-1.5 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => go("profile")}
                className="flex items-center gap-2 border-none bg-transparent cursor-pointer p-0 text-left hover:opacity-85"
              >
                <span className="w-6 h-6 rounded bg-accentSoft border border-accent/40 text-accentText flex items-center justify-center text-[11px] font-mono font-semibold uppercase">
                  {user.name.charAt(0)}
                </span>
                <span className="text-text font-medium max-w-[100px] truncate">
                  {user.name}
                </span>
              </button>
              <span className="w-px h-3.5 bg-border" aria-hidden="true" />
              <button
                type="button"
                onClick={() => {
                  setUser(null);
                  go("landing");
                }}
                aria-label="Sign out"
                className="text-textMuted hover:text-statusErr cursor-pointer flex items-center p-1 border-none bg-transparent transition-colors"
              >
                <LogOut size={14} aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => go("questions")}
              className="hidden lg:inline-flex whitespace-nowrap items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold tracking-wide text-accentInk bg-accent hover:bg-accentStrong btn-sheen transition-colors cursor-pointer border border-transparent"
            >
              <span>Start with your idea</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            className="md:hidden inline-flex items-center justify-center w-10 h-10 text-text cursor-pointer border border-border rounded-lg bg-surface hover:border-borderContrast transition-colors"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="primary-mobile-nav"
            aria-label={open ? "Close navigation menu" : "Open navigation menu"}
          >
            {open ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {open && (
        <div
          id="primary-mobile-nav"
          className="md:hidden border-t border-border bg-bg/95 backdrop-blur-xl px-5 py-4"
        >
          <nav aria-label="Mobile Primary">
            <ul className="flex flex-col gap-1 list-none m-0 p-0">
              {links.map((l) => {
                const isActive = l.anchor ? section === l.id : current === l.id && !onLanding;
                return (
                  <li key={l.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        if (l.anchor) scrollToId(l.id); else go(l.id);
                      }}
                      aria-current={isActive ? "page" : undefined}
                      className={`w-full text-left px-3.5 py-3 rounded-lg text-xs font-medium transition-colors cursor-pointer border flex items-center justify-between ${
                        isActive
                          ? "text-text bg-surface border-borderContrast"
                          : "text-textMuted border-transparent hover:bg-surfaceAlt hover:text-text"
                      }`}
                    >
                      <span>{l.label}</span>
                      {isActive && (
                        <span className="font-mono text-micro uppercase text-accentText">
                          Active
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="mt-4 pt-3 border-t border-border">
            {user ? (
              <div className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-surface border border-border">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-7 h-7 rounded bg-accentSoft border border-accent/40 text-accentText flex items-center justify-center font-mono font-semibold text-xs uppercase shrink-0">
                    {user.name.charAt(0)}
                  </span>
                  <span className="font-medium text-xs text-text truncate">
                    {user.name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setUser(null);
                    setOpen(false);
                    go("landing");
                  }}
                  className="text-xs text-statusErr font-medium inline-flex items-center gap-1.5 cursor-pointer border-none bg-transparent py-1 px-2"
                >
                  <LogOut size={13} aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  go("questions");
                  setOpen(false);
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-xs font-semibold text-accentInk bg-accent hover:bg-accentStrong border-none cursor-pointer transition-colors"
              >
                <span>Start with your idea</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
