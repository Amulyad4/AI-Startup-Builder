import React, { useEffect, useState } from "react";
import { 
  History, Calendar, ArrowRight, RefreshCw
} from "lucide-react";
import WorkspaceLayout from "../components/WorkspaceLayout";
import {
  clearAllUserBlueprints,
  deleteUserBlueprint,
  fetchUserBlueprints,
  getUserStorageKey,
  mapBlueprintRecordToHistoryItem,
} from "../services/api";

export default function HistoryPage({ go, user, setUser }) {
  const histKey = getUserStorageKey("startup_history", user);
  const [loading, setLoading] = useState(true);
  const [historyList, setHistoryList] = useState([]);

  useEffect(() => {
    let active = true;
    const loadHistory = async () => {
      setLoading(true);
      const records = await fetchUserBlueprints(user);
      if (!active) return;

      if (records.length > 0) {
        const mapped = records.map(mapBlueprintRecordToHistoryItem);
        setHistoryList(mapped);
        try {
          localStorage.setItem(
            histKey,
            JSON.stringify(mapped.map(({ rawBlueprint, ...summary }) => summary))
          );
        } catch {
          // ignore quota errors
        }
      } else {
        try {
          const saved = localStorage.getItem(histKey);
          const parsed = saved ? JSON.parse(saved) : [];
          setHistoryList(Array.isArray(parsed) ? parsed : []);
        } catch {
          setHistoryList([]);
        }
      }
      setLoading(false);
    };

    loadHistory();
    return () => {
      active = false;
    };
  }, [user, histKey]);

  const handleReopenThread = (item) => {
    if (item?.intakeData) {
      localStorage.setItem("startup_intake", JSON.stringify(item.intakeData));
      if (item.intakeData.idea) {
        localStorage.setItem("startup_idea", item.intakeData.idea);
      }
    }
    if (item?.rawBlueprint) {
      localStorage.setItem(
        "startup_loaded_blueprint",
        JSON.stringify({
          intakeData: item.intakeData,
          rawBlueprint: item.rawBlueprint,
          createdAt: item.createdAt,
        })
      );
    } else {
      localStorage.removeItem("startup_loaded_blueprint");
    }
    go("results");
  };

  const handleDeleteItem = async (item) => {
    if (item?.dbId) {
      try {
        await deleteUserBlueprint(item.dbId, user);
      } catch {
        // still remove locally if backend item was already deleted
      }
    }
    const updated = historyList.filter((entry) => entry.id !== item.id);
    setHistoryList(updated);
    localStorage.setItem(
      histKey,
      JSON.stringify(updated.map(({ rawBlueprint, ...summary }) => summary))
    );
  };

  const handleClearAll = async () => {
    if (window.confirm("Are you sure you want to clear all blueprint history?")) {
      try {
        await clearAllUserBlueprints(user);
      } catch {
        // ignore if no DB rows existed
      }
      setHistoryList([]);
      localStorage.removeItem(histKey);
    }
  };

  return (
    <WorkspaceLayout
      go={go}
      user={user}
      setUser={setUser}
      currentKey="history"
      title="PAST HISTORY"
    >
      <div className="p-4 sm:p-6 md:p-8 max-w-5xl w-full mx-auto space-y-6 animate-fadeUp text-left">
        
        <div className="border-b border-border pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-black text-text flex items-center gap-3">
              <History size={26} className="text-accentText" /> Execution History & Saved Blueprints
            </h1>
            <p className="text-xs sm:text-sm text-textMuted leading-relaxed">
              Reopen previous startup idea executions directly into the interactive Results Thread or export saved reports.
            </p>
          </div>

          {historyList.length > 0 && (
            <button
              onClick={handleClearAll}
              className="text-xs font-bold text-statusErr border border-statusErr/30 px-3 py-1.5 rounded-lg bg-surface hover:bg-statusErr/10 cursor-pointer outline-none transition-all self-start sm:self-auto"
            >
              Clear All History
            </button>
          )}
        </div>

        {loading ? (
          <div className="bento-card p-12 rounded-lg border border-border bg-surface text-center space-y-3 shadow-sm">
            <RefreshCw size={24} className="animate-spin text-accentText mx-auto" />
            <p className="text-xs text-textMuted font-mono">Loading your saved blueprints from Supabase...</p>
          </div>
        ) : historyList.length === 0 ? (
          <div className="bento-card p-12 rounded-lg border border-border bg-surface text-center space-y-4 shadow-sm">
            <div className="w-16 h-16 rounded-lg bg-accentSoft text-accentText mx-auto flex items-center justify-center border border-accent/30">
              <History size={32} />
            </div>
            <div className="space-y-1 max-w-md mx-auto">
              <h3 className="font-display text-2xl text-text">No Saved Blueprints Yet</h3>
              <p className="text-xs text-textMuted leading-relaxed">
                When you run the AI specialist agents on your startup ideas, your generated blueprints and pitch decks will be saved here for easy access.
              </p>
            </div>
            <button
              onClick={() => go("questions")}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg text-xs font-bold text-accentInk bg-accent hover:bg-accentStrong border-none cursor-pointer hover:scale-[1.02] transition-all"
            >
              Start New Idea Intake <ArrowRight size={14} />
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {historyList.map((item) => (
              <div
                key={item.id}
                className="bento-card p-6 rounded-lg border border-border bg-surface flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 hover:border-borderContrast transition-all"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-[11px] font-bold bg-accentSoft text-accentText px-2.5 py-0.5 rounded-full border border-accent/30">
                      {item.industry || "SaaS / B2B"}
                    </span>
                    {item.feasibility && (
                      <span className="font-mono text-[11px] font-bold bg-statusOkSoft text-statusOk px-2.5 py-0.5 rounded-full border border-statusOk/30">
                        Fit Score {item.feasibility}
                      </span>
                    )}
                    <span className="font-mono text-[11px] text-textMuted flex items-center gap-1">
                      <Calendar size={11} /> {item.date || "Recently"}
                    </span>
                  </div>

                  <h3 className="font-display text-2xl text-text">
                    "{item.title}"
                  </h3>
                  <p className="text-xs text-textMuted font-mono">
                    Agents Run: <strong className="text-text font-bold">{item.agentsRunCount || 10} / 10 Specialists</strong>
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <button
                    onClick={() => handleDeleteItem(item)}
                    className="p-2 rounded-lg text-xs text-textMuted hover:text-statusErr border border-border hover:border-statusErr/30 bg-surfaceAlt transition-all cursor-pointer"
                    title="Remove from history"
                  >
                    Delete
                  </button>
                  <button
                    onClick={() => handleReopenThread(item)}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-bold text-accentInk bg-accent hover:bg-accentStrong border-none cursor-pointer hover:scale-[1.02] transition-all"
                  >
                    Reopen Results Thread <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </WorkspaceLayout>
  );
}
