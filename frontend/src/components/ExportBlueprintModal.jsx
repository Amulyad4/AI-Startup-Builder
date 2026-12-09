import React, { useState, useEffect, useRef } from "react";
import { FileText, FileCode, FileJson, X, Download, CheckCircle2 } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import {
  downloadBlueprintPDF, downloadBlueprintMarkdown, downloadBlueprintJSON,
  getShortProjectName, getExportTimestamp,
} from "../services/exportService";
import { Button } from "./ui";
import { DUR, EASE } from "../lib/motion";

const FORMATS = [
  { id: "pdf", label: "PDF", ext: "pdf", icon: FileText, desc: "Formatted report to share or print." },
  { id: "md", label: "Markdown", ext: "md", icon: FileCode, desc: "Plain text with tables, easy to edit or version." },
  { id: "json", label: "JSON", ext: "json", icon: FileJson, desc: "Raw agent output plus normalised KPIs for tooling." },
];

export default function ExportBlueprintModal({ isOpen, onClose, intakeData, reports }) {
  const [format, setFormat] = useState("pdf");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const [error, setError] = useState(null);
  const closeRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    setDone(null); setError(null);
    closeRef.current?.focus();
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  const name = getShortProjectName(intakeData?.idea);
  const stamp = getExportTimestamp();
  const active = FORMATS.find((f) => f.id === format);

  const download = async () => {
    setBusy(true); setDone(null); setError(null);
    try {
      const fn = format === "pdf" ? downloadBlueprintPDF : format === "md" ? downloadBlueprintMarkdown : downloadBlueprintJSON;
      const res = await fn(intakeData, reports);
      setDone(res?.filename || `${name}_blueprint_${stamp}.${active.ext}`);
    } catch (err) {
      setError(err?.message || "Export failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: DUR.micro }}
          className="fixed inset-0 z-modal flex items-center justify-center p-4 bg-black/60" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
          <motion.div role="dialog" aria-modal="true" aria-labelledby="export-title"
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: DUR.panel, ease: EASE.out }}
            className="w-full max-w-md rounded-lg border border-borderContrast bg-surface shadow-studio-lg text-left">
            <div className="flex items-start justify-between gap-4 p-5 border-b border-border">
              <div>
                <h2 id="export-title" className="text-lg font-semibold text-text">Export blueprint</h2>
                <p className="text-xs text-textMuted mt-1 truncate max-w-[280px]">{intakeData?.idea}</p>
              </div>
              <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-textMuted hover:text-text hover:bg-surfaceAlt cursor-pointer border-none bg-transparent"><X size={16} /></button>
            </div>

            <div role="radiogroup" aria-label="Export format" className="p-5 space-y-2">
              {FORMATS.map((f) => (
                <button key={f.id} type="button" role="radio" aria-checked={format === f.id} onClick={() => setFormat(f.id)}
                  className={`w-full flex items-center gap-3 p-3.5 rounded-lg border text-left cursor-pointer transition-colors ${format === f.id ? "border-accent bg-accentSoft" : "border-border bg-surface hover:border-borderContrast"}`}>
                  <f.icon size={18} className={format === f.id ? "text-accentText" : "text-textMuted"} aria-hidden="true" />
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-semibold text-text">{f.label}</span>
                    <span className="block text-xs text-textMuted">{f.desc}</span>
                  </span>
                </button>
              ))}
            </div>

            <div className="px-5 pb-5 space-y-3">
              <p className="text-[11px] text-textMuted font-mono break-all">{name}_blueprint_{stamp}.{active.ext}</p>
              {done && <p role="status" className="flex items-center gap-2 text-sm text-statusOk"><CheckCircle2 size={15} aria-hidden="true" />Saved {done}</p>}
              {error && <p role="alert" className="text-sm text-statusErr">{error}</p>}
              <div className="flex justify-end gap-2">
                <Button onClick={onClose}>Close</Button>
                <Button variant="primary" icon={Download} loading={busy} onClick={download}>Download {active.label}</Button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
