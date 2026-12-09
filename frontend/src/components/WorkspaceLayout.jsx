import React, { useState, useEffect, useRef } from "react";
import {
  LayoutDashboard, FilePlus2, GitBranch, History, User, Settings, LogOut,
  Menu, X, Download, PanelLeftClose, PanelLeftOpen, ChevronRight,
} from "lucide-react";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";
import { Button } from "./ui";

/**
 * App shell: collapsible grouped sidebar, sticky top bar with breadcrumbs,
 * and a single scrolling content region. One nav entry per destination
 * (the dashboard's own tabs live inside the dashboard, not in the sidebar).
 */
const NAV = [
  {
    group: "Workspace",
    items: [
      { id: "dashboard", label: "Overview", icon: LayoutDashboard, path: "dashboard" },
      { id: "questions", label: "New idea", icon: FilePlus2, path: "questions" },
      { id: "select", label: "Agent swarm", icon: GitBranch, path: "select" },
    ],
  },
  {
    group: "Account",
    items: [
      { id: "history", label: "History", icon: History, path: "history" },
      { id: "profile", label: "Profile", icon: User, path: "profile" },
      { id: "settings", label: "Settings", icon: Settings, path: "settings" },
    ],
  },
];
const LABELS = Object.fromEntries(NAV.flatMap((g) => g.items.map((i) => [i.id, { label: i.label, group: g.group }])));

export default function WorkspaceLayout({ children, go, user, setUser, currentKey = "dashboard", onExportBlueprint }) {
  const key = currentKey === "results" ? "dashboard" : currentKey;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem("sidebar_collapsed") === "1"; } catch { return false; }
  });
  const menuRef = useRef(null);
  const scrollRef = useRef(null);

  useEffect(() => { try { localStorage.setItem("sidebar_collapsed", collapsed ? "1" : "0"); } catch { /* ignore */ } }, [collapsed]);
  useEffect(() => { scrollRef.current?.scrollTo({ top: 0 }); }, [key]);

  useEffect(() => {
    if (!menuOpen && !mobileOpen) return undefined;
    const onKey = (e) => { if (e.key === "Escape") { setMenuOpen(false); setMobileOpen(false); } };
    const onDown = (e) => { if (menuOpen && menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false); };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => { window.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onDown); };
  }, [menuOpen, mobileOpen]);

  const crumb = LABELS[key] || { label: "Workspace", group: "Workspace" };
  const initial = (user?.name || "F").charAt(0).toUpperCase();
  const navigate = (item) => { setMobileOpen(false); go(item.path); };
  const wide = !collapsed;

  return (
    <div className="h-screen flex flex-col bg-transparent text-text font-body overflow-hidden">
      <header className="shrink-0 z-topbar h-14 bg-bg/80 backdrop-blur-xl border-b border-border px-3 sm:px-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button type="button" onClick={() => setMobileOpen((v) => !v)} aria-expanded={mobileOpen} aria-controls="workspace-sidebar"
            aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
            className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-border bg-surface cursor-pointer">
            {mobileOpen ? <X size={17} aria-hidden="true" /> : <Menu size={17} aria-hidden="true" />}
          </button>
          <button type="button" onClick={() => go("dashboard")} aria-label="Go to overview" className="cursor-pointer border-none bg-transparent p-0 shrink-0">
            <Logo size="compact" />
          </button>
          <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-1.5 text-sm text-textMuted min-w-0 pl-3 ml-1 border-l border-border">
            <span>{crumb.group}</span>
            <ChevronRight size={14} aria-hidden="true" />
            <span className="text-text font-medium truncate" aria-current="page">{crumb.label}</span>
          </nav>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onExportBlueprint && <Button variant="primary" size="sm" icon={Download} onClick={onExportBlueprint}>Export</Button>}
          <ThemeToggle />
          <div className="relative" ref={menuRef}>
            <button type="button" onClick={() => setMenuOpen((v) => !v)} aria-expanded={menuOpen} aria-haspopup="menu" aria-label="Account menu"
              className="flex items-center gap-2 h-9 pl-1.5 pr-2.5 rounded-lg border border-border bg-surface hover:border-borderContrast transition-colors cursor-pointer">
              <span className="w-6 h-6 rounded-md bg-accentSoft text-accentText flex items-center justify-center text-xs font-semibold">{initial}</span>
              <span className="text-xs font-medium max-w-[96px] truncate hidden sm:inline">{user?.name || "Founder"}</span>
            </button>
            {menuOpen && (
              <div role="menu" className="absolute right-0 mt-2 w-56 rounded-lg bg-surface border border-borderContrast shadow-studio-lg p-1.5 z-dropdown text-left">
                <div className="px-3 py-2 border-b border-border mb-1">
                  <p className="text-sm font-semibold truncate">{user?.name || "Founder"}</p>
                  <p className="text-xs text-textMuted truncate">{user?.email || "No email on file"}</p>
                </div>
                {[["profile", "Profile", User], ["settings", "Settings", Settings]].map(([id, label, Icon]) => (
                  <button key={id} type="button" role="menuitem" onClick={() => { setMenuOpen(false); go(id); }}
                    className="w-full flex items-center gap-2.5 px-3 h-9 text-sm rounded-lg hover:bg-surfaceAlt cursor-pointer border-none bg-transparent text-left text-text">
                    <Icon size={15} className="text-textMuted" aria-hidden="true" />{label}
                  </button>
                ))}
                <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); setUser?.(null); go("landing"); }}
                  className="w-full flex items-center gap-2.5 px-3 h-9 text-sm rounded-lg text-statusErr hover:bg-statusErrSoft cursor-pointer border-none bg-transparent text-left mt-1">
                  <LogOut size={15} aria-hidden="true" />Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="flex-1 min-h-0 flex relative">
        {mobileOpen && <div onClick={() => setMobileOpen(false)} className="fixed inset-0 bg-black/55 z-sidebar md:hidden" aria-hidden="true" />}

        <aside id="workspace-sidebar" aria-label="Workspace navigation"
          className={`fixed md:static top-14 bottom-0 left-0 z-sidebar shrink-0 border-r border-border bg-bgElevated md:bg-bg/60 md:backdrop-blur-md flex flex-col transition-[transform,width] duration-panel ease-out ${wide ? "w-60" : "md:w-16 w-60"} ${mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}>
          <div className="flex-1 overflow-y-auto p-3 space-y-5">
            {NAV.map((g) => (
              <div key={g.group}>
                <p className={`px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-textMuted ${wide ? "" : "md:hidden"}`}>{g.group}</p>
                <ul className="list-none m-0 p-0 space-y-0.5">
                  {g.items.map((item) => {
                    const active = key === item.id;
                    const btn = (
                      <button type="button" onClick={() => navigate(item)} aria-current={active ? "page" : undefined} aria-label={item.label} title={wide ? undefined : item.label}
                        className={`relative w-full flex items-center gap-3 h-10 px-3 rounded-lg text-sm font-medium cursor-pointer border-none text-left transition-colors ${active ? "bg-surfaceAlt text-text" : "bg-transparent text-textMuted hover:text-text hover:bg-surfaceAlt/60"} ${wide ? "" : "md:justify-center md:px-0"}`}>
                        {active && <span aria-hidden="true" className="absolute left-0 top-2 bottom-2 w-0.5 rounded-r bg-accent" />}
                        <item.icon size={17} className={active ? "text-accentText" : ""} aria-hidden="true" />
                        <span className={`truncate ${wide ? "" : "md:hidden"}`}>{item.label}</span>
                      </button>
                    );
                    return <li key={item.id}>{btn}</li>;
                  })}
                </ul>
              </div>
            ))}
          </div>

          <div className="hidden md:flex p-3 border-t border-border">
            <button type="button" onClick={() => setCollapsed((c) => !c)} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className={`flex items-center gap-3 h-9 px-3 rounded-lg text-xs font-medium text-textMuted hover:text-text hover:bg-surfaceAlt cursor-pointer border-none bg-transparent w-full ${wide ? "" : "justify-center px-0"}`}>
              {collapsed ? <PanelLeftOpen size={16} aria-hidden="true" /> : <PanelLeftClose size={16} aria-hidden="true" />}
              {wide && <span>Collapse</span>}
            </button>
          </div>
        </aside>

        <div ref={scrollRef} className="flex-1 min-w-0 overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
}
