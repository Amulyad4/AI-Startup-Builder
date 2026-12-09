import React, { useState, useEffect } from "react";
import { AlertCircle, ArrowRight, RotateCcw } from "lucide-react";
import WorkspaceLayout from "../components/WorkspaceLayout";
import { AGENTS } from "../constants";

const SECTORS = [
  "SaaS / B2B",
  "FoodTech",
  "FinTech",
  "HealthTech",
  "EdTech",
  "E-commerce",
  "Climate / GreenTech",
  "Other",
];

export default function QuestionsPage({ go, user, setUser }) {
  const [startupIdea, setStartupIdea] = useState(() => {
    try {
      const saved = localStorage.getItem("startup_intake");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.idea) return parsed.idea;
      }
    } catch {}
    return localStorage.getItem("startup_idea") || "";
  });

  const [problem, setProblem] = useState(() => {
    try {
      const saved = localStorage.getItem("startup_intake");
      if (saved) return JSON.parse(saved)?.problem || "";
    } catch {}
    return "";
  });

  const [audience, setAudience] = useState(() => {
    try {
      const saved = localStorage.getItem("startup_intake");
      if (saved) return JSON.parse(saved)?.audience || "";
    } catch {}
    return "";
  });

  const [industry, setIndustry] = useState(() => {
    try {
      const saved = localStorage.getItem("startup_intake");
      if (saved) return JSON.parse(saved)?.industry || "SaaS / B2B";
    } catch {}
    return "SaaS / B2B";
  });

  const [errorMsg, setErrorMsg] = useState("");
  const [touched, setTouched] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    localStorage.setItem("startup_idea", startupIdea);
    if (startupIdea.length > 90) {
    }
  }, [startupIdea]);

  const persistIntake = () => {
    localStorage.setItem(
      "startup_intake",
      JSON.stringify({
        idea: startupIdea.trim(),
        problem: problem.trim(),
        audience: audience.trim(),
        industry,
      })
    );
    if (!localStorage.getItem("selected_agent_keys")) {
      localStorage.setItem(
        "selected_agent_keys",
        JSON.stringify(AGENTS.map((a) => a.key))
      );
    }
  };

  const validateAndProceed = (destination) => {
    setTouched(true);
    setErrorMsg("");

    if (!startupIdea || !startupIdea.trim()) {
      setErrorMsg("Enter a description of your startup concept before proceeding.");
      return;
    }

    setIsSubmitting(true);
    persistIntake();

    if (destination === "results") {
      localStorage.setItem(
        "selected_agent_keys",
        JSON.stringify(AGENTS.map((a) => a.key))
      );
    }

    setTimeout(() => {
      go(destination);
    }, 180);
  };

  const handleClear = () => {
    setStartupIdea("");
    setProblem("");
    setAudience("");
    setIndustry("SaaS / B2B");
    setErrorMsg("");
    setTouched(false);
  };

  const completenessCount = [
    startupIdea.trim().length > 15,
    problem.trim().length > 0,
    audience.trim().length > 0,
    Boolean(industry),
  ].filter(Boolean).length;

  return (
    <WorkspaceLayout
      go={go}
      user={user}
      setUser={setUser}
      currentKey="questions"
      title="CONCEPT INTAKE"
    >
      <div className="p-5 sm:p-8 lg:p-10 max-w-6xl w-full mx-auto space-y-8 animate-fadeUp text-left">
        {/* Page Header */}
        <div className="border-b border-border pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <span className="font-mono text-label uppercase text-accentText block">
              Step 01 of 03 &middot; Founding Brief
            </span>
            <h1 className="font-display text-h1 font-normal text-text m-0">
              Define the venture thesis.
            </h1>
            <p className="text-sm text-textMuted leading-relaxed m-0">
              Provide the core product hypothesis, operational friction, and target buyer. Every specialist module builds directly on these parameters.
            </p>
          </div>
          <div className="font-mono text-xs text-textMuted shrink-0">
            Brief signals: <strong className="text-text">{completenessCount} / 4</strong>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Left 8 Columns: Intake Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              validateAndProceed("select");
            }}
            noValidate
            className="lg:col-span-8 rounded-lg border border-border bg-surface p-6 sm:p-8 space-y-6"
          >
            {errorMsg && (
              <div
                role="alert"
                className="p-4 rounded-lg bg-statusErrSoft border border-statusErr/40 text-statusErr text-xs flex items-start gap-3"
              >
                <AlertCircle size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold m-0">Concept description required</p>
                  <p className="mt-0.5 m-0 text-textMuted">{errorMsg}</p>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <label
                  htmlFor="intake-idea"
                  className="text-xs font-semibold text-text"
                >
                  Startup Concept &amp; Product Thesis <span className="text-statusErr">*</span>
                </label>
                <span className="font-mono text-micro text-textMuted">
                  {startupIdea.length} chars
                </span>
              </div>
              <p id="intake-idea-hint" className="text-xs text-textMuted m-0">
                Describe what you are building, who uses it, and how value is delivered.
              </p>
              <textarea
                id="intake-idea"
                autoFocus
                rows={5}
                required
                aria-required="true"
                aria-invalid={Boolean(errorMsg)}
                aria-describedby="intake-idea-hint"
                value={startupIdea}
                onChange={(e) => {
                  setStartupIdea(e.target.value);
                  if (touched && e.target.value.trim()) setErrorMsg("");
                }}
                onBlur={() => setTouched(true)}
                placeholder="e.g. A B2B procurement platform connecting regional organic farms directly with multi-unit urban restaurants, replacing wholesale broker markups with algorithmic route consolidation."
                className={`w-full p-4 rounded-lg border bg-bgElevated text-sm text-text leading-relaxed placeholder:text-textMuted/50 outline-none transition-colors font-body ${
                  errorMsg
                    ? "border-statusErr"
                    : "border-borderContrast focus:border-accent"
                }`}
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label
                  htmlFor="intake-problem"
                  className="text-xs font-semibold text-text block"
                >
                  Core Operational Problem <span className="text-textMuted font-normal">(Optional)</span>
                </label>
                <input
                  id="intake-problem"
                  type="text"
                  value={problem}
                  onChange={(e) => setProblem(e.target.value)}
                  placeholder="e.g. 28% distributor margin loss and unpredictable lead times"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-borderContrast bg-bgElevated text-xs text-text placeholder:text-textMuted/50 outline-none focus:border-accent transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="intake-audience"
                  className="text-xs font-semibold text-text block"
                >
                  Primary Buyer / ICP <span className="text-textMuted font-normal">(Optional)</span>
                </label>
                <input
                  id="intake-audience"
                  type="text"
                  value={audience}
                  onChange={(e) => setAudience(e.target.value)}
                  placeholder="e.g. Multi-location restaurant purchasing directors"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-borderContrast bg-bgElevated text-xs text-text placeholder:text-textMuted/50 outline-none focus:border-accent transition-colors"
                />
              </div>
            </div>

            <fieldset className="space-y-2.5 border-none p-0 m-0">
              <legend className="text-xs font-semibold text-text mb-1">
                Industry Sector
              </legend>
              <div className="flex flex-wrap gap-2">
                {SECTORS.map((opt) => {
                  const active = industry === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setIndustry(opt)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        active
                          ? "bg-accent text-accentInk border-accent font-semibold"
                          : "bg-bgElevated text-textMuted border-border hover:text-text hover:border-borderContrast"
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="pt-5 border-t border-border flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-border text-xs font-medium bg-bgElevated text-textMuted hover:text-text hover:border-borderContrast transition-colors cursor-pointer"
              >
                <RotateCcw size={13} aria-hidden="true" />
                <span>Reset Brief</span>
              </button>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => validateAndProceed("results")}
                  className="px-4 py-2.5 rounded-lg border border-borderContrast text-xs font-medium bg-bgElevated text-text hover:bg-surfaceAlt transition-colors cursor-pointer disabled:opacity-50"
                >
                  Run All 10 Directly
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold text-accentInk bg-accent hover:bg-accentStrong transition-colors cursor-pointer border-none disabled:opacity-50"
                >
                  <span>Select Specialist Swarm</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
          </form>

          {/* Right 4 Columns: Briefing Context Panel */}
          <aside className="lg:col-span-4 space-y-5">
            <div className="rounded-lg border border-border bg-surface p-6 space-y-4">
              <span className="font-mono text-micro uppercase tracking-widest text-accentText block">
                Dossier Scope
              </span>
              <h2 className="font-display text-2xl font-normal text-text m-0">
                What the brief informs
              </h2>
              <ul className="space-y-3 text-xs text-textMuted list-none m-0 p-0 border-t border-border pt-4">
                <li className="flex items-baseline justify-between gap-3">
                  <span className="font-mono text-micro uppercase text-text">Market Sizing</span>
                  <span>Sector-calibrated TAM / SAM / SOM</span>
                </li>
                <li className="flex items-baseline justify-between gap-3">
                  <span className="font-mono text-micro uppercase text-text">Unit Economics</span>
                  <span>CAC, LTV, burn &amp; payback</span>
                </li>
                <li className="flex items-baseline justify-between gap-3">
                  <span className="font-mono text-micro uppercase text-text">Risk Matrix</span>
                  <span>Regulatory &amp; dependency audit</span>
                </li>
                <li className="flex items-baseline justify-between gap-3">
                  <span className="font-mono text-micro uppercase text-text">Pitch Outline</span>
                  <span>10-slide investor narrative</span>
                </li>
              </ul>
            </div>

            <div className="rounded-lg border border-border bg-bgElevated p-6 space-y-2">
              <span className="font-mono text-micro uppercase tracking-widest text-textMuted block">
                Next Step
              </span>
              <p className="text-xs text-textMuted leading-relaxed m-0">
                Proceed to the Specialist Swarm node map to inspect and select which of the ten analysts execute on this brief, or run all ten immediately.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </WorkspaceLayout>
  );
}
