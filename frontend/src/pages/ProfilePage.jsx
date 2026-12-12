import React, { useEffect, useMemo, useState } from "react";
import { 
  User, Mail, FileText, Settings, LogOut, ChevronRight, Cpu, Clock, Award, Activity, Database
} from "lucide-react";
import WorkspaceLayout from "../components/WorkspaceLayout";
import {
  fetchUserBlueprints,
  getUserStorageKey,
  mapBlueprintRecordToHistoryItem,
} from "../services/api";

export default function ProfilePage({ go, user, setUser }) {
  const histKey = getUserStorageKey("startup_history", user);
  const [recentActivities, setRecentActivities] = useState([]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const records = await fetchUserBlueprints(user);
      if (!active) return;
      if (records.length > 0) {
        setRecentActivities(records.map(mapBlueprintRecordToHistoryItem));
        return;
      }
      try {
        const saved = localStorage.getItem(histKey);
        const parsed = saved ? JSON.parse(saved) : [];
        setRecentActivities(Array.isArray(parsed) ? parsed : []);
      } catch {
        setRecentActivities([]);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [user, histKey]);

  const totalRuns = recentActivities.reduce((acc, a) => acc + (a.agentsRunCount || 10), 0);
  const timeSaved = (recentActivities.length * 3.5).toFixed(1);

  const avgFeasibility = useMemo(() => {
    if (recentActivities.length === 0) return "N/A";
    const scores = recentActivities
      .map(a => parseFloat(a.feasibility))
      .filter(n => !isNaN(n));
    if (scores.length === 0) return "N/A";
    const sum = scores.reduce((a, b) => a + b, 0);
    return `${Math.round(sum / scores.length)} / 100`;
  }, [recentActivities]);

  return (
    <WorkspaceLayout
      go={go}
      user={user}
      setUser={setUser}
      currentKey="profile"
      title="FOUNDER PROFILE"
    >
      <div className="p-4 sm:p-6 md:p-8 max-w-6xl w-full mx-auto space-y-8 animate-fadeUp text-left">
        
        {/* Founder Hero Header Card */}
        <div className="bento-card p-6 sm:p-8 rounded-lg border border-border bg-surface flex flex-col sm:flex-row items-center justify-between gap-6 hover:border-borderContrast transition-all">
          <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
            
            {/* Avatar Circle */}
            <div className="w-20 h-20 rounded-lg bg-accent hover:bg-accentStrong text-accentInk flex items-center justify-center font-display font-extrabold text-3xl shrink-0">
              {(user?.name || "F").charAt(0).toUpperCase()}
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-text">
                  {user?.name || "Founder Workspace"}
                </h1>
                <span className="font-mono text-[11px] font-bold text-accentText bg-accentSoft px-2.5 py-0.5 rounded-full border border-accent/30">
                  PRO FOUNDER TIER
                </span>
              </div>
              <p className="text-xs text-textMuted font-mono flex items-center justify-center sm:justify-start gap-1.5">
                <Mail size={13} className="text-accentText" /> {user?.email || "founder@startup.com"}
              </p>
              <p className="text-[11px] text-textMuted font-mono">
                Active Workspace · <strong className="text-text">AI Specialist Engine Online</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => go("settings")}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-bold bg-surfaceAlt border border-border text-text hover:bg-border transition-all cursor-pointer shadow-xs"
            >
              <Settings size={14} /> Workspace Settings
            </button>

            <button
              onClick={() => {
                if (setUser) setUser(null);
                go("landing");
              }}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-bold text-statusErr border border-statusErr/30 bg-surface hover:bg-statusErr/10 transition-all cursor-pointer"
            >
              <LogOut size={14} /> Sign Out
            </button>
          </div>
        </div>

        {/* 4 KEY STAT FLASHCARDS GRID */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Blueprints Generated", value: `${recentActivities.length} Blueprint${recentActivities.length === 1 ? '' : 's'}`, color: "#06B6D4", icon: FileText },
            { label: "Specialists Executed", value: `${totalRuns} Swarm Runs`, color: "#6366F1", icon: Cpu },
            { label: "Estimated Time Saved", value: `${timeSaved} Hours`, color: "#10B981", icon: Clock },
            { label: "Avg Feasibility Score", value: avgFeasibility, color: "#A855F7", icon: Award },
          ].map((stat, sIdx) => {
            const StatIcon = stat.icon;
            return (
              <div
                key={sIdx}
                className="bento-card p-5 rounded-lg border border-border bg-surface space-y-2 shadow-xs hover:border-borderContrast hover: transition-all"
              >
                <div className="flex items-center justify-between text-textMuted">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider">{stat.label}</span>
                  <StatIcon size={16} style={{ color: stat.color }} />
                </div>
                <span className="font-display font-extrabold text-xl sm:text-2xl text-text block">
                  {stat.value}
                </span>
              </div>
            );
          })}
        </div>

        {/* RECENT BLUEPRINT HISTORY & INTEGRATIONS */}
        <div className="grid lg:grid-cols-3 gap-8">
          
          {/* Left 2 Cols: Activity Timeline */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bento-card p-6 rounded-lg border border-border bg-surface space-y-4 shadow-xs">
              <div className="flex items-center justify-between border-b border-border pb-4">
                <h3 className="font-display text-xl text-text flex items-center gap-2">
                  <Activity size={18} className="text-accentText" /> Recent AI Blueprint Runs
                </h3>
                <button
                  onClick={() => go("history")}
                  className="font-mono text-xs font-bold text-accentText hover:underline border-none bg-transparent cursor-pointer"
                >
                  View All History →
                </button>
              </div>

              {recentActivities.length === 0 ? (
                <div className="py-8 text-center space-y-3">
                  <p className="text-xs text-textMuted">No blueprint activity recorded yet.</p>
                  <button
                    onClick={() => go("questions")}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-accentInk bg-accent hover:bg-accentStrong border-none cursor-pointer"
                  >
                    Start First Idea Intake →
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentActivities.slice(0, 5).map((act, aIdx) => (
                    <div
                      key={act.id || aIdx}
                      onClick={() => {
                        if (act.intakeData) {
                          localStorage.setItem("startup_intake", JSON.stringify(act.intakeData));
                          if (act.intakeData.idea) localStorage.setItem("startup_idea", act.intakeData.idea);
                        }
                        if (act.rawBlueprint) {
                          localStorage.setItem(
                            "startup_loaded_blueprint",
                            JSON.stringify({
                              intakeData: act.intakeData,
                              rawBlueprint: act.rawBlueprint,
                              createdAt: act.createdAt,
                            })
                          );
                        } else {
                          localStorage.removeItem("startup_loaded_blueprint");
                        }
                        go("results");
                      }}
                      className="p-4 rounded-lg bg-surfaceAlt border border-border hover:border-borderContrast transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                    >
                      <div className="space-y-1">
                        <h4 className="font-semibold text-sm text-text group-hover:text-accentText transition-colors">
                          "{act.title}"
                        </h4>
                        <p className="text-[11px] text-textMuted font-mono">
                          Executed {act.agentsRunCount || 10} Agents · {act.date || "Recently"}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {act.feasibility && (
                          <span className="font-mono text-[11px] font-bold px-2.5 py-1 rounded-full bg-statusOkSoft text-statusOk border border-statusOk/30">
                            Feasibility: {act.feasibility}
                          </span>
                        )}
                        <ChevronRight size={16} className="text-textMuted group-hover:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right 1 Col: Workspace Integrations */}
          <div className="space-y-4">
            <div className="bento-card p-6 rounded-lg border border-border bg-surface space-y-4 shadow-xs">
              <h3 className="font-display text-xl text-text flex items-center gap-2 border-b border-border pb-4">
                <Database size={18} className="text-accentText" /> Workspace Status
              </h3>

              <div className="space-y-3 font-mono text-xs">
                <div className="p-3 rounded-lg bg-surfaceAlt border border-border space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="text-textMuted text-[11px]">STORAGE</span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-statusOkSoft text-statusOk border border-statusOk/30">Supabase</span>
                  </div>
                  <p className="font-bold text-text text-[11px]">Per-user cloud history synced</p>
                </div>

                <div className="p-3 rounded-lg bg-surfaceAlt border border-border space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="text-textMuted text-[11px]">AGENTS</span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-accentSoft text-accentText border border-accent/30">10 agents</span>
                  </div>
                  <p className="font-bold text-text text-[11px]">Sequential specialist pipeline</p>
                </div>

                <div className="p-3 rounded-lg bg-surfaceAlt border border-border space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="text-textMuted text-[11px]">EXPORT FORMAT</span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-accentSoft text-accentText border border-accent/30">PDF / MD / JSON</span>
                  </div>
                  <p className="font-bold text-text text-[11px]">Blueprint export formats</p>
                </div>
              </div>
            </div>
          </div>

        </div>

      </div>
    </WorkspaceLayout>
  );
}
