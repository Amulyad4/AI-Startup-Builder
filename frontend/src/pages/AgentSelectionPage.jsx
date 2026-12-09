import React, { useState, useMemo } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import WorkspaceLayout from "../components/WorkspaceLayout";
import SwarmViewport from "../components/swarm3d/SwarmViewport";
import { AGENTS, AGENT_META, getAgentColor } from "../constants";
import { useTheme } from "../context/ThemeContext";

const PRESETS = [
  {
    id: "all",
    label: "Full Swarm (10)",
    keys: AGENTS.map((a) => a.key),
  },
  {
    id: "diligence",
    label: "Core Validation (4)",
    keys: [
      "ideaValidation",
      "marketResearch",
      "competitorAnalysis",
      "financialPlanning",
    ],
  },
  {
    id: "gtm",
    label: "Build & GTM (5)",
    keys: [
      "customerPersona",
      "businessModel",
      "mvpPlanning",
      "marketingStrategy",
      "pitchDeck",
    ],
  },
];

export default function AgentSelectionPage({ go, user, setUser }) {
  const { dark } = useTheme();

  const intakeData = useMemo(() => {
    try {
      const saved = localStorage.getItem("startup_intake");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.idea) return parsed;
      }
    } catch {}
    return {
      idea:
        localStorage.getItem("startup_idea") ||
        "Autonomous Multi-Agent Startup Acceleration Platform",
      industry: "SaaS / B2B",
    };
  }, []);

  const [selectedKeys, setSelectedKeys] = useState(() => {
    try {
      const saved = localStorage.getItem("selected_agent_keys");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return AGENTS.map((a) => a.key);
  });

  const [activeKey, setActiveKey] = useState(AGENTS[0].key);
  const [hoveredKey, setHoveredKey] = useState(null);
  const [selectionError, setSelectionError] = useState("");

  const focusedKey = hoveredKey || activeKey;
  const focusedMeta = AGENT_META[focusedKey] || AGENTS[0];

  const persistKeys = (nextKeys) => {
    setSelectedKeys(nextKeys);
    localStorage.setItem("selected_agent_keys", JSON.stringify(nextKeys));
    if (nextKeys.length > 0) setSelectionError("");
  };

  const toggleAgent = (key) => {
    setActiveKey(key);
    const exists = selectedKeys.includes(key);
    const next = exists
      ? selectedKeys.filter((k) => k !== key)
      : [...selectedKeys, key];
    persistKeys(next);
  };

  const handleNodeSelect = (key) => {
    setActiveKey(key);
    toggleAgent(key);
  };

  const handleLaunch = () => {
    if (selectedKeys.length === 0) {
      setSelectionError("Select at least one specialist node before running synthesis.");
      return;
    }
    localStorage.setItem("selected_agent_keys", JSON.stringify(selectedKeys));
    go("results");
  };

  return (
    <WorkspaceLayout
      go={go}
      user={user}
      setUser={setUser}
      currentKey="select"
      title="SPECIALIST SELECTION"
    >
      <div className="p-5 sm:p-8 lg:p-10 max-w-7xl w-full mx-auto space-y-8 animate-fadeUp text-left">
        {/* Header */}
        <div className="border-b border-border pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <span className="font-mono text-label uppercase text-accentText block">
              Step 02 of 03 &middot; Swarm Configuration
            </span>
            <h1 className="font-display text-h1 font-normal text-text m-0">
              Assign the specialist roster.
            </h1>
            <p className="text-sm text-textMuted leading-relaxed m-0">
              Select a node in the orbital graph or roster ledger to toggle inclusion and inspect its connections to the Supervisor Core.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => go("questions")}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-border bg-surface text-xs font-medium text-textMuted hover:text-text hover:border-borderContrast transition-colors cursor-pointer"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Edit Brief</span>
            </button>
            <button
              type="button"
              onClick={handleLaunch}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold text-accentInk bg-accent hover:bg-accentStrong transition-colors cursor-pointer border-none"
            >
              <span>Execute {selectedKeys.length} Specialists</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Active Brief Strip */}
        <div className="rounded-lg border border-border bg-surface px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="font-mono text-micro uppercase tracking-widest text-textMuted block">
              Active Thesis &middot; {intakeData.industry || "SaaS / B2B"}
            </span>
            <p className="text-sm font-medium text-text truncate m-0 mt-0.5">
              &ldquo;{intakeData.idea}&rdquo;
            </p>
          </div>
          <span className="font-mono text-xs text-accentText shrink-0">
            {selectedKeys.length} / {AGENTS.length} Active
          </span>
        </div>

        {selectionError && (
          <div
            role="alert"
            className="p-3.5 rounded-lg bg-statusErrSoft border border-statusErr/40 text-statusErr text-xs font-medium"
          >
            {selectionError}
          </div>
        )}

        {/* Asymmetric 12-Col Node Inspector + Roster Ledger */}
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Left 6 Cols: Sticky 3D Node System */}
          <div className="lg:col-span-6 lg:sticky lg:top-24 rounded-lg border border-border bg-bgElevated overflow-hidden">
            <div className="px-4 py-3 border-b border-border flex items-center justify-between text-micro font-mono uppercase tracking-widest text-textMuted">
              <span>Node Topology</span>
              <span>Click node to toggle</span>
            </div>

            <SwarmViewport
              mode="selection"
              selectedKeys={selectedKeys}
              focusedKey={focusedKey}
              onSelectAgent={handleNodeSelect}
              onHoverAgent={setHoveredKey}
              heightClass="h-[340px] sm:h-[420px]"
            />

            {/* Highlighted Node Readout */}
            <div className="p-5 border-t border-border bg-surface space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{
                      backgroundColor: getAgentColor(focusedMeta.id, dark),
                    }}
                    aria-hidden="true"
                  />
                  <span className="font-mono text-micro uppercase tracking-widest text-accentText">
                    {focusedMeta.tag}
                  </span>
                  <h2 className="font-display text-2xl font-normal text-text m-0 truncate">
                    {focusedMeta.name}
                  </h2>
                </div>
                <span className="font-mono text-micro uppercase tracking-widest text-textMuted shrink-0">
                  {selectedKeys.includes(focusedMeta.id) ? "Included" : "Excluded"}
                </span>
              </div>
              <p className="text-xs text-textMuted leading-relaxed m-0">
                {focusedMeta.desc}
              </p>
            </div>
          </div>

          {/* Right 6 Cols: Presets & 10-Specialist Checklist */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
              <div className="flex flex-wrap items-center gap-2">
                {PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => persistKeys(preset.keys)}
                    className="px-3 py-1.5 rounded-lg border border-border bg-surface hover:border-borderContrast text-xs font-medium text-textMuted hover:text-text transition-colors cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => persistKeys([])}
                className="text-xs font-mono text-textMuted hover:text-text border-none bg-transparent cursor-pointer p-1"
              >
                Clear all
              </button>
            </div>

            <ul className="divide-y divide-border border-b border-border list-none m-0 p-0">
              {AGENTS.map((agent) => {
                const isSelected = selectedKeys.includes(agent.key);
                const isFocused = focusedKey === agent.key;
                const tone = getAgentColor(agent.key, dark);

                return (
                  <li
                    key={agent.key}
                    onMouseEnter={() => setHoveredKey(agent.key)}
                    onMouseLeave={() => setHoveredKey(null)}
                    className={`transition-colors ${
                      isFocused ? "bg-surface" : "hover:bg-surface/60"
                    }`}
                  >
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isSelected}
                      onFocus={() => setActiveKey(agent.key)}
                      onClick={() => toggleAgent(agent.key)}
                      className="w-full py-3.5 px-3 text-left flex items-center gap-4 bg-transparent border-none cursor-pointer"
                    >
                      <span
                        className="w-1 self-stretch rounded-full shrink-0 transition-opacity"
                        style={{
                          backgroundColor: tone,
                          opacity: isSelected ? 1 : 0.25,
                        }}
                        aria-hidden="true"
                      />

                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-micro uppercase tracking-widest text-textMuted">
                            {agent.tag}
                          </span>
                          <span className="font-mono text-micro uppercase tracking-widest text-textMuted">
                            &middot; {agent.category}
                          </span>
                        </div>
                        <p
                          className={`text-sm font-semibold m-0 transition-colors ${
                            isSelected ? "text-text" : "text-textMuted"
                          }`}
                        >
                          {agent.name}
                        </p>
                        <p className="text-xs text-textMuted truncate m-0">
                          {agent.catchphrase}
                        </p>
                      </div>

                      <span
                        aria-hidden="true"
                        className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          isSelected
                            ? "bg-accent border-accent text-accentInk"
                            : "bg-bgElevated border-borderContrast text-transparent"
                        }`}
                      >
                        <Check size={13} strokeWidth={2.5} />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </WorkspaceLayout>
  );
}
