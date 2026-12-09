import React, { useRef, useState } from "react";
import { motion, useScroll, useTransform, useMotionValueEvent } from "framer-motion";
import { ArrowRight, FileText, Lightbulb, Globe, Crosshair, Box, Coins, FileCheck2, Download } from "lucide-react";
import Footer from "../components/Footer";
import SwarmViewport from "../components/swarm3d/SwarmViewport";
import AgentConstellation from "../components/landing/AgentConstellation";
import { MarketPreview, FinancePreview, CompetitorPreview, StrategyPreview, GtmPreview, PitchPreview } from "../components/landing/OutputPreviews";
import { Button } from "../components/ui";
import { AGENTS, AGENT_META } from "../constants";
import { fadeUp, staggerParent, EASE } from "../lib/motion";
import useSmoothScroll from "../hooks/useSmoothScroll";

/* ------------------------------------------------------------------ */
/* Content                                                             */
/* ------------------------------------------------------------------ */
const STEPS = [
  { icon: FileText, title: "Submit your startup idea", body: "One short brief: the idea, the problem, the buyer and the sector." },
  { icon: Lightbulb, title: "Validate the opportunity", body: "Problem severity, feasibility and the buyer who feels it most." },
  { icon: Globe, title: "Research the market", body: "TAM, SAM and SOM sizing, growth rate and structural tailwinds." },
  { icon: Crosshair, title: "Analyze competitors", body: "Incumbent pricing, unserved gaps and where a moat can form." },
  { icon: Box, title: "Develop the business model", body: "Pricing, channels, MVP scope and the go-to-market plan." },
  { icon: Coins, title: "Model financial projections", body: "Capital needs, burn, payback and three-year revenue, with risks." },
  { icon: FileCheck2, title: "Generate the final blueprint", body: "The investor narrative, ready to export as PDF, Markdown or JSON." },
];

/* ------------------------------------------------------------------ */
/* Small building blocks                                               */
/* ------------------------------------------------------------------ */
const reveal = {
  hidden: { opacity: 0, y: 22, scale: 0.985 },
  show: (d = 0) => ({ opacity: 1, y: 0, scale: 1, transition: { duration: 0.7, ease: EASE.out, delay: d } }),
};

function Reveal({ children, className = "", delay = 0, as = "div" }) {
  const Tag = motion[as];
  return (
    <Tag variants={reveal} custom={delay} initial="hidden" whileInView="show" viewport={{ once: true, margin: "-80px" }} className={className}>
      {children}
    </Tag>
  );
}

/** Headline that rises word by word out of a mask. Text stays one heading for screen readers. */
function SplitWords({ text, className = "", delay = 0, accentFrom = Infinity }) {
  const words = text.split(" ");
  return (
    <>
      {words.map((w, i) => (
        <span key={i} className="inline-block overflow-hidden align-bottom pb-[0.14em] -mb-[0.14em] mr-[0.24em]">
          <motion.span
            className={`inline-block ${i >= accentFrom ? "italic text-accentText" : ""} ${className}`}
            initial={{ y: "110%" }}
            animate={{ y: 0 }}
            transition={{ duration: 0.9, ease: EASE.out, delay: delay + i * 0.06 }}
          >
            {w}
          </motion.span>
        </span>
      ))}
    </>
  );
}

function SectionHead({ eyebrow, title, children, className = "" }) {
  return (
    <Reveal className={`space-y-5 text-left ${className}`}>
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="font-display text-h1 text-text max-w-3xl">{title}</h2>
      {children && <p className="text-lead text-textMuted measure">{children}</p>}
    </Reveal>
  );
}

function AgentGlyph({ icon: Icon, active }) {
  return (
    <span className="relative w-10 h-10 grid place-items-center shrink-0">
      <svg viewBox="0 0 40 40" className="absolute inset-0 ring-spin" style={{ animationDuration: active ? "5s" : "16s" }} aria-hidden="true">
        <circle cx="20" cy="20" r="18" fill="none" strokeDasharray="2 5" stroke={active ? "var(--accent)" : "var(--border-contrast)"} style={{ transition: "stroke .25s" }} />
        <circle cx="20" cy="2" r="2" fill="var(--accent)" />
      </svg>
      <Icon size={16} aria-hidden="true" className={active ? "text-accentText" : "text-textMuted"} style={{ transition: "color .25s" }} />
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Section 2 — the agents                                              */
/* ------------------------------------------------------------------ */
function AgentsSection() {
  const [hovered, setHovered] = useState(null);
  const [pinned, setPinned] = useState(null);
  const focus = hovered ?? pinned;
  return (
    <section id="agents" className="relative scroll-mt-20">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-24 lg:py-36">
        <SectionHead eyebrow="The intelligence behind the blueprint" title="One supervisor. Ten specialists. One connected answer.">
          {AGENT_META.supervisor.desc} Each specialist reads the same brief and everything the agents before it produced, so the final blueprint holds together.
        </SectionHead>

        <div className="mt-14 lg:mt-20 grid lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          <Reveal className="lg:col-span-5 lg:sticky lg:top-28 max-w-md mx-auto w-full order-first">
            <AgentConstellation hovered={focus} onHover={setHovered} onSelect={(k) => setPinned((p) => (p === k ? null : k))} />
          </Reveal>

          <motion.ul variants={staggerParent(0.045)} initial="hidden" whileInView="show" viewport={{ once: true, margin: "-60px" }} className="lg:col-span-7 list-none m-0 p-0 border-t border-border" aria-label="Specialist agents">
            {AGENTS.map((a, i) => {
              const on = focus === a.key;
              return (
                <motion.li key={a.key} variants={fadeUp} className="border-b border-border">
                  <button
                    type="button"
                    aria-pressed={pinned === a.key}
                    onMouseEnter={() => setHovered(a.key)}
                    onMouseLeave={() => setHovered(null)}
                    onFocus={() => setHovered(a.key)}
                    onBlur={() => setHovered(null)}
                    onClick={() => setPinned((p) => (p === a.key ? null : a.key))}
                    className={`group relative w-full text-left grid grid-cols-[auto_1fr_auto] items-center gap-4 sm:gap-5 py-4 pl-4 pr-3 cursor-pointer border-none transition-colors duration-300 ${on ? "bg-accentSoft" : "bg-transparent hover:bg-surfaceAlt/40"}`}
                  >
                    <span aria-hidden="true" className={`absolute left-0 top-0 bottom-0 w-px bg-accent origin-top transition-transform duration-500 ${on ? "scale-y-100" : "scale-y-0"}`} />
                    <AgentGlyph icon={a.icon} active={on} />
                    <span className="min-w-0">
                      <span className="flex items-baseline gap-3">
                        <span className="font-display text-xl sm:text-2xl text-text leading-tight">{a.name}</span>
                        <span className="hidden sm:inline eyebrow before:hidden !text-[10px] !text-textMuted">{a.category}</span>
                      </span>
                      <span className="block text-sm text-textMuted mt-0.5">{a.catchphrase}</span>
                      <span className={`grid transition-[grid-template-rows,opacity] duration-500 ease-out ${on ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                        <span className="overflow-hidden"><span className="block text-xs text-textMuted leading-relaxed pt-2 max-w-lg">{a.desc}</span></span>
                      </span>
                    </span>
                    <span className="num text-xs text-textMuted">{String(i + 1).padStart(2, "0")}</span>
                  </button>
                </motion.li>
              );
            })}
          </motion.ul>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Section 3 — how it works                                            */
/* ------------------------------------------------------------------ */
function ProcessSection() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 78%", "end 62%"] });
  const [idx, setIdx] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (v) => setIdx(Math.min(STEPS.length - 1, Math.max(0, Math.floor(v * STEPS.length * 0.999)))));

  return (
    <section id="process" className="relative scroll-mt-20">
      <div className="hairline" />
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-24 lg:py-36">
        <SectionHead eyebrow="How it works" title="From a sentence to a structured venture, in seven connected steps." />

        <div ref={ref} className="relative mt-16 lg:mt-24">
          {/* progress line: horizontal on desktop, vertical on small screens */}
          <div aria-hidden="true" className="hidden lg:block absolute left-5 top-5 h-px bg-border" style={{ right: "calc(100% / 7 - 41px)" }}>
            <motion.div className="h-full bg-accent origin-left" style={{ scaleX: scrollYProgress }} />
          </div>
          <div aria-hidden="true" className="lg:hidden absolute left-5 top-2 bottom-2 w-px bg-border">
            <motion.div className="w-full h-full bg-accent origin-top" style={{ scaleY: scrollYProgress }} />
          </div>

          <ol className="list-none m-0 p-0 grid lg:grid-cols-7 gap-9 lg:gap-6">
            {STEPS.map((s, i) => {
              const done = i <= idx;
              return (
                <li key={s.title} className="relative pl-16 lg:pl-0 text-left" aria-current={i === idx ? "step" : undefined}>
                  <span className={`absolute left-0 top-0 lg:static w-10 h-10 rounded-full border grid place-items-center transition-all duration-500 ${done ? "border-accent bg-accent text-accentInk shadow-[0_0_0_6px_var(--accent-soft)]" : "border-borderContrast bg-bg text-textMuted"}`}>
                    <s.icon size={16} aria-hidden="true" />
                  </span>
                  <p className="num text-[11px] text-textMuted mt-0 lg:mt-5">{String(i + 1).padStart(2, "0")}</p>
                  <h3 className="font-display text-xl lg:text-[1.35rem] leading-snug text-text mt-1">{s.title}</h3>
                  <p className="text-sm text-textMuted leading-relaxed mt-2">{s.body}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Section 4 — what you receive                                        */
/* ------------------------------------------------------------------ */
function Deliverable({ n, title, body, className = "", children, delay = 0 }) {
  return (
    <Reveal delay={delay} className={`group relative flex flex-col rounded-lg border border-border bg-surface/70 backdrop-blur-sm p-6 sm:p-7 transition-[border-color,transform] duration-500 hover:border-accent/50 hover:-translate-y-0.5 ${className}`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="num text-[11px] text-accentText">{n}</p>
          <h3 className="font-display text-2xl text-text mt-1 leading-tight">{title}</h3>
        </div>
        <span className="text-[10px] uppercase tracking-[0.16em] text-textMuted border border-border rounded px-1.5 py-0.5 shrink-0">Sample</span>
      </div>
      <p className="text-sm text-textMuted leading-relaxed mt-3 max-w-md">{body}</p>
      <div className="mt-6 pt-6 border-t border-border flex-1">{children}</div>
    </Reveal>
  );
}

function DeliverablesSection() {
  return (
    <section id="deliverables" className="relative scroll-mt-20">
      <div className="hairline" />
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-24 lg:py-36">
        <div className="grid lg:grid-cols-12 gap-8 items-end">
          <SectionHead className="lg:col-span-8" eyebrow="What you receive" title="A blueprint an investor can read, and a founder can act on.">
            Six sections, each laid out the same way: a summary, key findings, risks and recommendations, with the numbers drawn as charts and tables.
          </SectionHead>
          <Reveal className="lg:col-span-4 lg:justify-self-end">
            <ul className="list-none m-0 p-0 flex flex-wrap gap-2" aria-label="Export formats">
              {["PDF", "Markdown", "JSON"].map((f) => (
                <li key={f} className="inline-flex items-center gap-2 h-9 px-3.5 rounded border border-borderContrast text-xs font-medium text-text"><Download size={13} className="text-accentText" aria-hidden="true" />{f}</li>
              ))}
            </ul>
          </Reveal>
        </div>

        <div className="mt-14 grid md:grid-cols-12 gap-5">
          <Deliverable n="01" title="Market research" className="md:col-span-7" body="TAM, SAM and SOM sizing with the growth rate behind it.">
            <MarketPreview />
          </Deliverable>
          <Deliverable n="02" title="Competitor analysis" className="md:col-span-5" delay={0.08} body="Who you are up against, what they charge and where they fall short.">
            <CompetitorPreview />
          </Deliverable>
          <Deliverable n="03" title="Business strategy" className="md:col-span-5" body="Pricing tiers, channels and the scope of a first release.">
            <StrategyPreview />
          </Deliverable>
          <Deliverable n="04" title="Financial projections" className="md:col-span-7" delay={0.08} body="Three-year revenue, burn and payback, on a labelled axis.">
            <FinancePreview />
          </Deliverable>
          <Deliverable n="05" title="Go-to-market strategy" className="md:col-span-5" body="The acquisition channels worth testing first, ranked.">
            <GtmPreview />
          </Deliverable>
          <Deliverable n="06" title="Investor pitch" className="md:col-span-7" delay={0.08} body="A ten-slide narrative: thesis, market, traction model and the ask.">
            <PitchPreview />
          </Deliverable>
        </div>
        <Reveal className="mt-6">
          <p className="text-xs text-textMuted max-w-3xl leading-relaxed">
            Figures above are made-up samples that show the layout. Your blueprint contains only what the agents report, and says "Not reported" when a figure is missing. The agents produce model estimates, not audited market data, so check key numbers before they reach an investor.
          </p>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Section 5 — closing                                                 */
/* ------------------------------------------------------------------ */
const RINGS = [150, 230, 320, 420, 540];
function ClosingSection({ onStart, user }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 0.5, 1], [0.8, 1, 1.12]);
  return (
    <section id="start" ref={ref} className="relative overflow-hidden scroll-mt-20">
      <div className="hairline" />
      <div className="relative max-w-6xl mx-auto px-5 sm:px-8 py-32 sm:py-48 text-center">
        <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[1200px] h-[1200px] max-w-none">
        <motion.div style={{ scale }} className="w-full h-full">
          <svg viewBox="-600 -600 1200 1200" className="w-full h-full">
            <defs>
              <radialGradient id="cta-core" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.28" />
                <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle r="360" fill="url(#cta-core)" />
            {RINGS.map((r, i) => (
              <g key={r} className="ring-spin" style={{ animationDuration: `${60 + i * 24}s`, animationDirection: i % 2 ? "reverse" : "normal" }}>
                <circle r={r} fill="none" stroke="var(--border-contrast)" strokeOpacity={0.55 - i * 0.07} strokeDasharray={i % 2 ? "1 9" : undefined} />
                <circle cx={r} cy="0" r="3.5" fill="var(--accent)" className="soft-pulse" style={{ animationDelay: `${i * 0.7}s` }} />
                {i % 2 === 0 && <circle cx={-r * 0.71} cy={r * 0.71} r="2.5" fill="var(--accent)" fillOpacity="0.7" />}
              </g>
            ))}
          </svg>
        </motion.div>
        </div>

        <Reveal className="relative space-y-9">
          <p className="eyebrow before:hidden">Begin</p>
          <h2 className="font-display text-hero text-text">Your next venture starts with <span className="italic text-accentText">one idea.</span></h2>
          <p className="text-lead text-textMuted measure mx-auto">Describe it in a few sentences. Ten specialists will do the groundwork while you watch.</p>
          <div className="flex justify-center pt-2">
            <Button variant="primary" onClick={onStart} className="!h-14 !px-9 !text-base">{user ? "Open your dashboard" : "Build your blueprint"}<ArrowRight size={18} aria-hidden="true" className="transition-transform duration-300 group-hover/btn:translate-x-1" /></Button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
export default function LandingPage({ go, user }) {
  useSmoothScroll();
  const [hovered, setHovered] = useState(null);
  const scrollProgressRef = useRef(0);
  const heroRef = useRef(null);
  const primary = () => go(user ? "dashboard" : "questions");

  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (y) => {
    const h = heroRef.current?.offsetHeight || 1;
    scrollProgressRef.current = Math.min(1, Math.max(0, y / h));
  });
  const textY = useTransform(scrollY, [0, 700], [0, -70]);
  const textOpacity = useTransform(scrollY, [0, 520], [1, 0.15]);
  const netY = useTransform(scrollY, [0, 700], [0, 70]);

  return (
    <div className="font-body text-text flex flex-col min-h-screen">
      {/* ---------------- Hero ---------------- */}
      <section ref={heroRef} aria-labelledby="hero-title" className="relative overflow-x-clip lg:min-h-[calc(100svh-4rem)] flex flex-col lg:justify-center">
        {/* The network is part of the hero, not a card inside it */}
        <motion.div
          style={{ y: netY }}
          className="order-2 lg:order-none relative lg:absolute lg:inset-y-0 lg:right-0 lg:w-[64%] h-[400px] sm:h-[480px] lg:h-auto mask-soft"
        >
          <SwarmViewport mode="hero" focusedKey={hovered} onHoverAgent={setHovered} scrollProgressRef={scrollProgressRef} heightClass="h-full" className="h-full" />
          <p className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-3 lg:bottom-10 flex items-center gap-5 text-[11px] text-textMuted whitespace-nowrap">
            <span className="inline-flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-accent shrink-0" aria-hidden="true" />Supervisor dispatches</span>
            <span className="inline-flex items-center gap-2"><span className="w-5 h-px bg-accent shrink-0" aria-hidden="true" />Agents hand off</span>
            <span className="hidden sm:inline">Hover a node</span>
          </p>
        </motion.div>

        <motion.div style={{ y: textY, opacity: textOpacity }} className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-8 pt-14 pb-6 lg:py-24">
          <motion.div variants={staggerParent(0.09)} initial="hidden" animate="show" className="lg:w-[47%] space-y-8 text-left">
            <motion.p variants={fadeUp} className="eyebrow">Venture Strategy Studio</motion.p>
            <h1 id="hero-title" className="font-display text-hero lg:!text-[3.5rem] xl:!text-[4.1rem] text-text">
              <SplitWords text="From one startup idea to an investor-ready blueprint." accentFrom={6} delay={0.15} />
            </h1>
            <motion.p variants={fadeUp} className="text-lead text-textMuted measure">
              Validate the idea, size the market, map competitors, model the economics and draft the pitch. Every result is structured, connected and ready to act on.
            </motion.p>
            <motion.div variants={fadeUp} className="flex flex-wrap gap-3">
              <Button variant="primary" onClick={primary} className="!h-12 !px-7">{user ? "Open dashboard" : "Start with your idea"}<ArrowRight size={16} aria-hidden="true" className="transition-transform duration-300 group-hover/btn:translate-x-1" /></Button>
              <Button onClick={() => go(user ? "history" : "auth")} className="!h-12 !px-7 !bg-transparent">{user ? "View history" : "Sign in"}</Button>
            </motion.div>
            <motion.dl variants={fadeUp} className="grid grid-cols-3 max-w-md pt-8 m-0 border-t border-border">
              {[["10", "specialist agents"], ["5", "headline KPIs"], ["3", "export formats"]].map(([n, l], i) => (
                <div key={l} className={`${i ? "pl-5 border-l border-border" : ""}`}>
                  <dd className="font-display text-4xl text-text m-0 leading-none">{n}</dd>
                  <dt className="text-xs text-textMuted mt-2">{l}</dt>
                </div>
              ))}
            </motion.dl>
          </motion.div>
        </motion.div>

      </section>

      <AgentsSection />
      <ProcessSection />
      <DeliverablesSection />
      <ClosingSection onStart={primary} user={user} />

      <Footer go={go} />
    </div>
  );
}
