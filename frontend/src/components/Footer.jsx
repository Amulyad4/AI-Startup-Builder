import React from "react";
import Logo from "./Logo";

export default function Footer({ go }) {
  return (
    <footer className="border-t border-border bg-bg/70 backdrop-blur-md font-body text-text relative z-10 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-14 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-border">
          <div className="md:col-span-5 space-y-4 text-left">
            <button
              type="button"
              onClick={() => go && go("landing")}
              className="cursor-pointer border-none bg-transparent p-0"
              aria-label="Return to overview"
            >
              <Logo size="compact" />
            </button>
            <p className="text-xs text-textMuted leading-relaxed max-w-sm">
              Structured venture planning across ten specialist analysts. Converts a founder brief into market sizing, unit economics, risk analysis, and an investor-ready outline.
            </p>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-surface border border-border text-textMuted font-mono text-[11px]">
              <span
                className="w-2 h-2 rounded-full bg-statusOk"
                aria-hidden="true"
              />
              <span>Ten specialist modules ready</span>
            </div>
          </div>

          <div className="md:col-span-2 space-y-3 text-left">
            <h2 className="font-mono text-micro font-semibold text-accentText uppercase tracking-widest">
              Workspace
            </h2>
            <ul className="space-y-2 text-xs text-textMuted list-none m-0 p-0">
              <li>
                <button
                  type="button"
                  onClick={() => go && go("questions")}
                  className="hover:text-text cursor-pointer border-none bg-transparent p-0 transition-colors"
                >
                  Idea Intake
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go && go("auth")}
                  className="hover:text-text cursor-pointer border-none bg-transparent p-0 transition-colors"
                >
                  Console Sign In
                </button>
              </li>
              <li>
                <span>10 Specialist Analysts</span>
              </li>
              <li>
                <span>Export as PDF, Markdown or JSON</span>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3 text-left">
            <h2 className="font-mono text-micro font-semibold text-accentText uppercase tracking-widest">
              Core Disciplines
            </h2>
            <ul className="space-y-2 text-xs text-textMuted font-mono list-none m-0 p-0">
              <li>AGENT.01 · Idea Validation</li>
              <li>AGENT.02 · Market Research</li>
              <li>AGENT.03 · Competitor Moat</li>
              <li>AGENT.07 · Financial Modeling</li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3 text-left">
            <h2 className="font-mono text-micro font-semibold text-accentText uppercase tracking-widest">
              Architecture
            </h2>
            <ul className="space-y-2 text-xs text-textMuted list-none m-0 p-0">
              <li>CVR College of Engineering</li>
              <li>Dept. of CSE (AI &amp; ML)</li>
              <li>Multi-Agent Strategy Engine</li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-textMuted">
          <p className="m-0">
            &copy; {new Date().getFullYear()} StartupBuilder Studio. Built for early-stage founders.
          </p>
          <div className="flex items-center gap-6 font-mono text-[11px]">
            <span>Local History Persistence</span>
            <span>Deterministic Offline Fallback</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
