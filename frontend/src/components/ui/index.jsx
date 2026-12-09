import React, { useId, useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, Info, X, CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import { DUR, EASE } from "../../lib/motion";

/* ---------- Button ---------- */
const BTN = {
  primary: "btn-sheen bg-accent text-accentInk hover:bg-accentStrong border-transparent hover:shadow-[0_8px_24px_-10px_var(--accent)]",
  secondary: "bg-surface text-text border-border hover:border-borderContrast hover:bg-surfaceAlt",
  ghost: "bg-transparent text-textMuted border-transparent hover:text-text hover:bg-surfaceAlt",
  danger: "bg-statusErrSoft text-statusErr border-transparent hover:border-statusErr",
};
const BTN_SIZE = { sm: "h-8 px-3 text-xs", md: "h-10 px-4 text-sm" };

export function Button({ variant = "secondary", size = "md", loading = false, icon: Icon, children, className = "", disabled, ...rest }) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-2 rounded-lg border font-semibold cursor-pointer select-none transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed active:translate-y-px ${BTN[variant]} ${BTN_SIZE[size]} ${className}`}
      {...rest}
    >
      {loading ? <span className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin" aria-hidden="true" /> : Icon ? <Icon size={14} aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

/* ---------- Card ---------- */
export function Card({ as: Tag = "section", className = "", children, ...rest }) {
  return (
    <Tag className={`rounded-lg border border-border bg-surface ${className}`} {...rest}>
      {children}
    </Tag>
  );
}

export function CardHeader({ title, subtitle, action, className = "" }) {
  return (
    <div className={`flex items-start justify-between gap-4 px-5 pt-5 ${className}`}>
      <div className="min-w-0">
        <h3 className="text-base font-semibold text-text leading-tight">{title}</h3>
        {subtitle && <p className="text-xs text-textMuted mt-1 leading-relaxed">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

/* ---------- Badge ---------- */
const BADGE = {
  neutral: "bg-surfaceAlt text-textMuted border-border",
  accent: "bg-accentSoft text-accentText border-accent/30",
  ok: "bg-statusOkSoft text-statusOk border-statusOk/30",
  warn: "bg-statusWarnSoft text-statusWarn border-statusWarn/30",
  danger: "bg-statusErrSoft text-statusErr border-statusErr/30",
};
export function Badge({ tone = "neutral", icon: Icon, children, className = "" }) {
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 h-6 rounded border text-[11px] font-medium tracking-wide whitespace-nowrap ${BADGE[tone]} ${className}`}>
      {Icon && <Icon size={12} aria-hidden="true" />}
      {children}
    </span>
  );
}

/* ---------- Tooltip (hover + focus, no portal) ---------- */
export function Tooltip({ content, children, side = "top" }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <span className="relative inline-flex" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}>
      {React.cloneElement(children, { "aria-describedby": open ? id : undefined })}
      <AnimatePresence>
        {open && (
          <motion.span
            id={id}
            role="tooltip"
            initial={{ opacity: 0, y: side === "top" ? 4 : -4 }}
            animate={{ opacity: 1, y: 0, transition: { duration: DUR.micro, ease: EASE.out } }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            className={`absolute z-tooltip left-1/2 -translate-x-1/2 w-60 px-3 py-2 rounded-lg border border-borderContrast bg-bgElevated text-text text-xs leading-relaxed shadow-studio-md pointer-events-none text-left font-normal ${side === "top" ? "bottom-full mb-2" : "top-full mt-2"}`}
          >
            {content}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

export function InfoTip({ children, label = "How this is derived" }) {
  return (
    <Tooltip content={children}>
      <button type="button" aria-label={label} className="inline-flex items-center justify-center w-5 h-5 rounded-full text-textMuted hover:text-text cursor-pointer border-none bg-transparent">
        <Info size={13} aria-hidden="true" />
      </button>
    </Tooltip>
  );
}

/* ---------- Tabs ---------- */
export function Tabs({ tabs, value, onChange, idPrefix = "tab", className = "" }) {
  const refs = useRef([]);
  const onKey = (e, i) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    onChange(tabs[next].id);
    refs.current[next]?.focus();
  };
  return (
    <div role="tablist" aria-label="Dashboard sections" className={`flex gap-1 overflow-x-auto border-b border-border ${className}`}>
      {tabs.map((t, i) => {
        const active = t.id === value;
        return (
          <button
            key={t.id}
            ref={(el) => (refs.current[i] = el)}
            role="tab"
            id={`${idPrefix}-${t.id}`}
            aria-selected={active}
            aria-controls={`${idPrefix}-panel-${t.id}`}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(t.id)}
            onKeyDown={(e) => onKey(e, i)}
            className={`relative inline-flex items-center gap-2 px-4 h-11 text-sm font-medium whitespace-nowrap cursor-pointer border-none bg-transparent transition-colors duration-150 ${active ? "text-text" : "text-textMuted hover:text-text"}`}
          >
            {t.icon && <t.icon size={15} aria-hidden="true" />}
            {t.label}
            {t.badge != null && <span className="font-mono text-[11px] px-1.5 rounded bg-surfaceAlt text-textMuted">{t.badge}</span>}
            {active && <motion.span layoutId={`${idPrefix}-underline`} className="absolute left-2 right-2 -bottom-px h-0.5 bg-accent rounded-full" transition={{ duration: DUR.panel, ease: EASE.out }} />}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Disclosure (collapsible) ---------- */
export function Disclosure({ title, meta, defaultOpen = false, children, leading }) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <div className="border border-border rounded-lg bg-surface overflow-hidden">
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)} className="w-full flex items-center gap-3 px-4 py-3.5 text-left cursor-pointer border-none bg-transparent hover:bg-surfaceAlt/60 transition-colors">
        {leading}
        <span className="flex-1 min-w-0 text-sm font-semibold text-text truncate">{title}</span>
        {meta}
        <ChevronDown size={16} aria-hidden="true" className={`text-textMuted shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div id={id} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: DUR.panel, ease: EASE.inOut }} className="overflow-hidden">
            <div className="px-4 pb-4 pt-1 border-t border-border">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------- Skeleton / Empty / Toast ---------- */
export function Skeleton({ className = "" }) {
  return <div aria-hidden="true" className={`rounded-md bg-surfaceAlt motion-safe:animate-pulse ${className}`} />;
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center text-center gap-3 py-14 px-6">
      {Icon && (
        <span className="w-11 h-11 rounded-lg border border-border bg-surfaceAlt flex items-center justify-center text-textMuted">
          <Icon size={20} aria-hidden="true" />
        </span>
      )}
      <h3 className="text-base font-semibold text-text">{title}</h3>
      {description && <p className="text-sm text-textMuted max-w-md leading-relaxed">{description}</p>}
      {action}
    </div>
  );
}

const TOAST_ICON = { ok: CheckCircle2, warn: AlertTriangle, danger: XCircle };
export function Toast({ tone = "ok", message, onClose }) {
  useEffect(() => {
    if (!message) return undefined;
    const t = setTimeout(onClose, 4000);
    return () => clearTimeout(t);
  }, [message, onClose]);
  const Icon = TOAST_ICON[tone] || CheckCircle2;
  return (
    <AnimatePresence>
      {message && (
        <motion.div role="status" aria-live="polite" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: DUR.panel, ease: EASE.out }} className="fixed bottom-5 right-5 z-toast max-w-sm flex items-start gap-3 px-4 py-3 rounded-lg border border-borderContrast bg-bgElevated shadow-studio-lg">
          <Icon size={16} className={tone === "ok" ? "text-statusOk" : tone === "warn" ? "text-statusWarn" : "text-statusErr"} aria-hidden="true" />
          <p className="text-sm text-text flex-1">{message}</p>
          <button type="button" aria-label="Dismiss" onClick={onClose} className="text-textMuted hover:text-text cursor-pointer border-none bg-transparent"><X size={14} /></button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
