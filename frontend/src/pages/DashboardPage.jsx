import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  LayoutDashboard, FileText, Workflow, Terminal, RefreshCw, FilePlus2, History as HistoryIcon,
  AlertTriangle, Inbox, FlaskConical, Sparkles,
} from "lucide-react";
import { AGENTS } from "../constants";
import WorkspaceLayout from "../components/WorkspaceLayout";
import ExportBlueprintModal from "../components/ExportBlueprintModal";
import { Badge, Button, Card, CardHeader, EmptyState, Skeleton, Tabs } from "../components/ui";
import KpiRow, { Coverage } from "../components/dashboard/KpiRow";
import AgentReports from "../components/dashboard/AgentReports";
import PipelineStepper from "../components/dashboard/PipelineStepper";
import RunConsole from "../components/dashboard/RunConsole";
import RunStatus from "../components/dashboard/RunStatus";
import { MarketFunnel, ArrChart, UnitEconomics, ScoreMeters } from "../components/charts/Charts";
import {
  startStartupGeneration,
  pollStartupStatus,
  formatBackendBlueprintToReports,
  getUserStorageKey,
} from "../services/api";
import { generateDynamicAgentReports } from "../services/agentEngine";
import { deriveKpis } from "../lib/metrics";
import { buildReport } from "../lib/reportModel";
import { tabSwap } from "../lib/motion";

const SAMPLE_INTAKE = {
  idea: "Autonomous Multi-Agent Startup Acceleration Platform",
  problem: "Founders spend weeks on fragmented market research and manual modeling.",
  audience: "Early-stage founders and startup studios",
  industry: "SaaS / B2B",
};

function readJson(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
}

function readIntake() {
  const saved = readJson("startup_intake", null);
  if (saved?.idea) return saved;
  const idea = localStorage.getItem("startup_idea");
  return idea ? { idea, problem: "", audience: "", industry: "Other" } : null;
}

const cacheKey = (idea, user) => `${getUserStorageKey("blueprint", user)}_${idea}`;

/** Where the numbers on screen came from. Never ambiguous. */
function SourceBadge({ phase, source }) {
  if (phase === "running") return <Badge tone="accent" icon={RefreshCw}>Running</Badge>;
  if (phase === "failed") return <Badge tone="danger" icon={AlertTriangle}>Failed</Badge>;
  if (source === "demo") return <Badge tone="warn" icon={FlaskConical}>Illustrative sample, not AI output</Badge>;
  if (source === "live") return <Badge tone="ok" icon={Sparkles}>AI-generated</Badge>;
  return null;
}

function Panel({ id, children }) {
  return (
    <motion.div key={id} role="tabpanel" id={`dash-panel-${id}`} aria-labelledby={`dash-${id}`} tabIndex={0} {...tabSwap} className="outline-none space-y-6">
      {children}
    </motion.div>
  );
}

export default function DashboardPage({ go, user, setUser }) {
  const selectedKeys = useMemo(() => readJson("selected_agent_keys", AGENTS.map((a) => a.key)), []);
  const agents = useMemo(() => AGENTS.filter((a) => selectedKeys.includes(a.key)), [selectedKeys]);

  const [intake, setIntake] = useState(readIntake);
  const [tab, setTab] = useState("overview");
  const [phase, setPhase] = useState(intake ? "running" : "empty"); // empty | running | done | failed
  const [source, setSource] = useState(null); // live | demo
  const [reports, setReports] = useState(null);
  const [error, setError] = useState(null);
  const [statuses, setStatuses] = useState({});
  const [durations, setDurations] = useState({});
  const [events, setEvents] = useState([]);
  const [exportOpen, setExportOpen] = useState(false);

  const runId = useRef(0);
  const startedOnce = useRef(false);
  const userPickedTab = useRef(false);

  const log = useCallback((level, msg, agent = null) => setEvents((e) => [...e, { t: Date.now(), level, msg, agent }]), []);
  const allDone = useCallback(() => Object.fromEntries(agents.map((a) => [a.key, "done"])), [agents]);

  const changeTab = (t) => { userPickedTab.current = true; setTab(t); };

  /** Save a finished LIVE run to user-scoped local cache (Supabase row is persisted by backend). */
  const saveHistory = useCallback((idea, data, intakeData) => {
    try {
      const histKey = getUserStorageKey("startup_history", user);
      const list = readJson(histKey, []);
      const score = deriveKpis(data._raw).feasibility;
      const item = {
        id: `hist-${Date.now()}`, title: idea, industry: intakeData.industry || "Other",
        date: `Today, ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`,
        agentsRunCount: agents.length, feasibility: score != null ? `${score}/100` : null, intakeData,
      };
      const i = list.findIndex((x) => x.title === idea);
      if (i >= 0) list[i] = item; else list.unshift(item);
      localStorage.setItem(histKey, JSON.stringify(list));
    } catch { /* storage unavailable */ }
  }, [agents.length, user]);

  const run = useCallback(async ({ force = false } = {}) => {
    if (!intake) return;
    const id = ++runId.current;
    const current = () => id === runId.current;
    setError(null); setEvents([]); setDurations({}); setReports(null); setSource(null);

    if (!force) {
      const loaded = readJson("startup_loaded_blueprint", null);
      if (loaded?.rawBlueprint && loaded?.intakeData?.idea === intake.idea) {
        localStorage.removeItem("startup_loaded_blueprint");
        const formatted = formatBackendBlueprintToReports(loaded.rawBlueprint);
        const stamped = {
          ...formatted,
          _meta: { source: "live", at: loaded.createdAt ? new Date(loaded.createdAt).getTime() : Date.now() },
        };
        setReports(stamped); setSource("live"); setStatuses(allDone()); setPhase("done");
        log("info", "Loaded saved blueprint from Supabase history.");
        return;
      }

      const cached = readJson(cacheKey(intake.idea, user), null);
      // Only trust caches that are explicitly marked as real AI output.
      if (cached?._meta?.source === "live" && cached._raw) {
        setReports(cached); setSource("live"); setStatuses(allDone()); setPhase("done");
        log("info", `Loaded saved blueprint from ${new Date(cached._meta.at).toLocaleString()}.`);
        return;
      }
    }

    setPhase("running");
    if (!userPickedTab.current) setTab("pipeline");
    setStatuses(Object.fromEntries(agents.map((a) => [a.key, "queued"])));
    log("info", "Submitting idea to the generation service.");

    let mark = Date.now();
    const finished = new Set();
    let announced = null;

    try {
      const task = await startStartupGeneration(intake.idea, user, intake);
      if (!current()) return;
      log("info", `Task ${task.task_id} accepted. Agents run sequentially.`);

      const result = await pollStartupStatus(task.task_id, (u) => {
        if (!current()) return;
        const done = Array.isArray(u.completed_agents) ? u.completed_agents : [];
        const running = u.status === "processing" ? u.current_agent : null;
        const now = Date.now();
        done.forEach((k) => {
          if (finished.has(k)) return;
          finished.add(k);
          setDurations((d) => ({ ...d, [k]: now - mark }));
          mark = now;
          log("info", "Finished.", k);
        });
        if (running && running !== announced) { announced = running; log("info", "Started.", running); }
        setStatuses((prev) => {
          const next = { ...prev };
          agents.forEach((a) => { next[a.key] = done.includes(a.key) ? "done" : a.key === running ? "running" : prev[a.key] === "done" ? "done" : "queued"; });
          return next;
        });
      });
      if (!current()) return;

      const formatted = formatBackendBlueprintToReports(result);
      if (!formatted._raw || Object.keys(formatted._raw).length === 0) throw new Error("The service returned an empty blueprint.");
      const stamped = { ...formatted, _meta: { source: "live", at: Date.now() } };
      setReports(stamped); setSource("live"); setStatuses(allDone()); setPhase("done");
      log("info", "Blueprint complete.");
      try { localStorage.setItem(cacheKey(intake.idea, user), JSON.stringify(stamped)); } catch { /* quota */ }
      saveHistory(intake.idea, stamped, intake);
      if (!userPickedTab.current) setTab("overview");
    } catch (err) {
      if (!current()) return;
      const base = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";
      const unreachable = err instanceof TypeError || /failed to fetch|networkerror/i.test(err?.message || "");
      const msg = unreachable ? `Could not reach the generation service at ${base}. Check that the backend is running and the URL is correct.` : (err?.message || "Unknown error");
      setError(msg); setPhase("failed");
      setStatuses((prev) => Object.fromEntries(Object.entries(prev).map(([k, v]) => [k, v === "running" ? "failed" : v])));
      log("error", `Generation failed: ${msg}`);
      if (!userPickedTab.current) setTab("overview");
    }
  }, [intake, agents, allDone, log, saveHistory, user]);

  useEffect(() => {
    if (startedOnce.current || !intake) return;
    startedOnce.current = true;
    run();
  }, [intake, run]);

  /** Explicit, labelled sample. Never loaded automatically. */
  const loadSample = () => {
    runId.current += 1;
    const data = generateDynamicAgentReports(intake || SAMPLE_INTAKE);
    if (!intake) setIntake(SAMPLE_INTAKE);
    setReports(data); setSource("demo"); setError(null); setStatuses(allDone()); setDurations({}); setPhase("done");
    setEvents([{ t: Date.now(), level: "warn", msg: "Loaded an illustrative sample generated locally. These are not AI results.", agent: null }]);
    setTab("overview");
  };

  const raw = reports?._raw;
  const kpis = useMemo(() => deriveKpis(raw), [raw]);
  const running = phase === "running";
  const doneCount = agents.filter((a) => statuses[a.key] === "done").length;
  const risks = useMemo(() => (raw ? buildReport("riskAssessment", raw, intake).risks.slice(0, 3) : []), [raw, intake]);
  const nextSteps = useMemo(() => (raw ? buildReport("ideaValidation", raw, intake).recommendations.slice(0, 3) : []), [raw, intake]);

  const tabs = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "reports", label: "Agent reports", icon: FileText, badge: phase === "done" ? agents.length : undefined },
    { id: "pipeline", label: "Pipeline", icon: Workflow, badge: phase === "empty" ? undefined : `${doneCount}/${agents.length}` },
    { id: "log", label: "Run log", icon: Terminal, badge: events.length || undefined },
  ];

  const openReport = (key) => {
    changeTab("reports");
    setTimeout(() => document.getElementById(`agent-section-${key}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
  };

  /* ------------------------------------------------------------ */
  return (
    <WorkspaceLayout go={go} user={user} setUser={setUser} currentKey="dashboard"
      onExportBlueprint={phase === "done" && source === "live" ? () => setExportOpen(true) : undefined}>
      <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 text-left">

        {/* Page header */}
        <header className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <SourceBadge phase={phase} source={source} />
              {intake && <Badge icon={null}>Sector: {intake.industry || "Other"}</Badge>}
              {reports?._meta?.at && <span className="text-xs text-textMuted">Generated {new Date(reports._meta.at).toLocaleString()}</span>}
            </div>
            <h1 className="font-display text-h2 text-text break-words">{intake ? intake.idea : "No idea submitted yet"}</h1>
            {intake?.problem && <p className="text-sm text-textMuted max-w-3xl leading-relaxed">{intake.problem}</p>}
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <Button size="sm" icon={FilePlus2} onClick={() => go("questions")}>New idea</Button>
            <Button size="sm" icon={HistoryIcon} onClick={() => go("history")}>History</Button>
            {intake && <Button size="sm" variant="secondary" icon={RefreshCw} loading={running} onClick={() => run({ force: true })}>{running ? "Running" : "Re-run"}</Button>}
          </div>
        </header>

        {phase === "empty" ? (
          <Card><EmptyState icon={Inbox} title="Start with an idea"
            description="Describe your startup in the intake form and the agents will build the blueprint. Want to see the layout first? Open a clearly labelled sample."
            action={<div className="flex flex-wrap gap-2 justify-center mt-2"><Button variant="primary" icon={FilePlus2} onClick={() => go("questions")}>Describe my idea</Button><Button onClick={loadSample}>View sample</Button></div>} /></Card>
        ) : (
          <>
            <Tabs tabs={tabs} value={tab} onChange={changeTab} idPrefix="dash" />

            <AnimatePresence mode="wait" initial={false}>
              {tab === "overview" && (
                <Panel id="overview" key="overview">
                  {phase === "failed" && (
                    <Card className="border-statusErr/40 p-5">
                      <div className="flex items-start gap-3">
                        <AlertTriangle size={20} className="text-statusErr shrink-0 mt-0.5" aria-hidden="true" />
                        <div className="space-y-3 min-w-0">
                          <div>
                            <h2 className="text-base font-semibold text-text">The analysis could not be completed</h2>
                            <p className="text-sm text-textMuted mt-1 break-words">{error}</p>
                            <p className="text-xs text-textMuted mt-2">No results are shown unless they come from the AI service or you choose the sample below.</p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <Button variant="primary" size="sm" icon={RefreshCw} onClick={() => run({ force: true })}>Try again</Button>
                            <Button size="sm" onClick={loadSample}>View labelled sample instead</Button>
                          </div>
                        </div>
                      </div>
                    </Card>
                  )}

                  {source === "demo" && (
                    <Card className="border-statusWarn/40 bg-statusWarnSoft p-4 text-sm text-text">
                      This is an <strong>illustrative sample</strong> generated locally from the idea text. Its numbers are not AI analysis, so export is disabled.
                    </Card>
                  )}

                  {running && (
                    <Card className="p-5 sm:p-6"><RunStatus agents={agents} statuses={statuses} /></Card>
                  )}

                  {phase !== "failed" && (
                    <>
                      <KpiRow kpis={kpis} loading={running} />
                      {!running && raw && source === "live" && (
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <Coverage have={kpis.coverage} total={kpis.coverageTotal} />
                          <p className="text-xs text-textMuted">Scores use one scale (0 to 100). Missing figures show as "Not reported", never as a guess.</p>
                        </div>
                      )}

                      <div className="grid lg:grid-cols-2 gap-4">
                        <Card><CardHeader title="Market size" subtitle="TAM, SAM and SOM in USD" />
                          <div className="p-5">{running ? <Skeleton className="h-44" /> : <MarketFunnel tam={kpis.tam} sam={kpis.sam} som={kpis.som} />}</div></Card>
                        <Card><CardHeader title="Revenue projection" subtitle="Annual recurring revenue by year" />
                          <div className="p-5">{running ? <Skeleton className="h-44" /> : <ArrChart arr={kpis.arr} />}</div></Card>
                        <Card><CardHeader title="Unit economics" subtitle="What a customer costs vs. what they return" />
                          <div className="p-5">{running ? <Skeleton className="h-44" /> : <UnitEconomics cac={kpis.cac} ltv={kpis.ltv} ltvCac={kpis.ltvCac} paybackMonths={kpis.breakEvenMonths} />}</div></Card>
                        <Card><CardHeader title="Validation scores" subtitle="Both on the same 0 to 100 scale" />
                          <div className="p-5">{running ? <Skeleton className="h-44" /> : <ScoreMeters items={[{ label: "Feasibility", value: kpis.feasibility }, { label: "Innovation", value: kpis.innovation }]} />}</div></Card>
                      </div>

                      {!running && raw && (risks.length > 0 || nextSteps.length > 0) && (
                        <div className="grid lg:grid-cols-2 gap-4">
                          {[["Top risks", risks, "text-statusWarn"], ["Recommended next steps", nextSteps, "text-accentText"]].map(([title, items, tone]) => items.length > 0 && (
                            <Card key={title}><CardHeader title={title} action={<Button size="sm" variant="ghost" onClick={() => changeTab("reports")}>All reports</Button>} />
                              <ul className="list-none m-0 p-5 space-y-2.5">
                                {items.map((t, i) => <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-text"><span aria-hidden="true" className={`mt-2 w-1 h-1 rounded-full shrink-0 bg-current ${tone}`} /><span>{t}</span></li>)}
                              </ul></Card>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </Panel>
              )}

              {tab === "reports" && (
                <Panel id="reports" key="reports">
                  {running && <Card className="p-4 text-sm text-textMuted">Reports appear as soon as the run finishes. Follow progress in the Pipeline tab.</Card>}
                  {!running && !raw && <Card><EmptyState icon={FileText} title="No reports to show" description="Run the analysis to generate agent reports." /></Card>}
                  {raw && <AgentReports reports={reports} intake={intake} agents={agents} source={source} />}
                </Panel>
              )}

              {tab === "pipeline" && (
                <Panel id="pipeline" key="pipeline">
                  <Card className="p-5">
                    <PipelineStepper agents={agents} statuses={statuses} durations={durations} raw={raw} intake={intake} source={source} onOpenReport={openReport} />
                    <p className="text-[11px] text-textMuted mt-4">Durations are measured between status updates, so they are accurate to about one polling interval (about 1 second).</p>
                  </Card>
                </Panel>
              )}

              {tab === "log" && (
                <Panel id="log" key="log">
                  <RunConsole events={events} agents={agents} />
                </Panel>
              )}
            </AnimatePresence>
          </>
        )}
      </div>

      <ExportBlueprintModal isOpen={exportOpen} onClose={() => setExportOpen(false)} intakeData={intake || SAMPLE_INTAKE} reports={reports || {}} />
    </WorkspaceLayout>
  );
}
