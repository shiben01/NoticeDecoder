import React, { useState } from "react";
import { TRANSLATIONS } from "../translations";

export default function RequiredDocumentsCard({
  documents = [],
  documentsNeeded = [],
  lang = "en",
}) {
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;
  const [checkedIndices, setCheckedIndices] = useState(new Set());

  // Normalize input documents
  const items = React.useMemo(() => {
    if (Array.isArray(documents) && documents.length > 0) {
      return documents.map((doc) => {
        if (typeof doc === "string") {
          return {
            documentName: doc,
            reason: t.docsRequiredSubtitle || "Required for verification and processing.",
            priority: "Mandatory",
          };
        }
        return {
          documentName: doc.documentName || doc.name || "Required Document",
          reason: doc.reason || doc.detail || "",
          priority: doc.priority || "Mandatory",
        };
      });
    }

    if (Array.isArray(documentsNeeded) && documentsNeeded.length > 0) {
      return documentsNeeded.map((doc, idx) => ({
        documentName: doc,
        reason: t.docsRequiredSubtitle || "Required for verification and processing.",
        priority: idx === 0 ? "Mandatory" : "If Applicable",
      }));
    }

    return [];
  }, [documents, documentsNeeded, t]);

  if (items.length === 0) return null;

  const toggleDoc = (index) => {
    setCheckedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

  const isMandatory = (priorityStr) => {
    const p = String(priorityStr || "").toLowerCase();
    return (
      p.includes("mandatory") ||
      p.includes("বাধ্যতামূলক") ||
      p.includes("अनिवार्य")
    );
  };

  const allCompleted = items.length > 0 && checkedIndices.size === items.length;

  return (
    <div
      className="bg-[#0c142e]/85 backdrop-blur-2xl rounded-[22px] border border-sky-400/25 shadow-[0_12px_40px_rgba(0,0,0,0.45)] overflow-hidden"
      id="required-documents-card"
    >
      {/* Accent Header Bar */}
      <div className="h-1.5 w-full bg-gradient-to-r from-teal-400 via-sky-400 to-indigo-500"></div>

      <div className="p-space-md md:p-space-lg space-y-space-md">
        {/* Title and Counter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-space-xs border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-400/30 text-teal-300 flex items-center justify-center shadow-[0_0_12px_rgba(45,212,191,0.2)]">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                folder_shared
              </span>
            </div>
            <div>
              <h2 className="font-headline-sm text-headline-sm text-white font-bold leading-snug">
                {t.docsRequiredTitle || "Required Documents Checklist"}
              </h2>
              <p className="font-label-sm text-label-sm text-slate-300 tracking-wide">
                {t.docsRequiredSubtitle || "Gather and verify these documents to resolve this notice"}
              </p>
            </div>
          </div>

          <div className="self-start sm:self-auto">
            <span
              className={`font-label-sm text-label-sm font-bold px-3 py-1.5 rounded-md border transition-all inline-flex items-center gap-1.5 ${
                allCompleted
                  ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.25)]"
                  : "bg-teal-500/10 border-teal-400/20 text-teal-300"
              }`}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {allCompleted ? "task_alt" : "inventory_2"}
              </span>
              <span>
                {checkedIndices.size} / {items.length} {t.docsGathered || "documents ready"}
              </span>
            </span>
          </div>
        </div>

        {/* Checkbox List */}
        <div className="space-y-3">
          {items.map((doc, idx) => {
            const isChecked = checkedIndices.has(idx);
            const mandatory = isMandatory(doc.priority);

            return (
              <div
                key={idx}
                className={`p-4 rounded-xl border transition-all flex items-start gap-3.5 group select-none ${
                  isChecked
                    ? "bg-white/[0.06] border-emerald-400/30 opacity-80"
                    : "bg-white/[0.03] hover:bg-white/[0.06] border-white/5 hover:border-sky-400/30"
                }`}
              >
                <input
                  id={`required-doc-${idx}`}
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => toggleDoc(idx)}
                  className="mt-1 w-5 h-5 rounded text-teal-500 focus:ring-teal-400 accent-teal-500 cursor-pointer shrink-0"
                />

                <div className="flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <label
                      htmlFor={`required-doc-${idx}`}
                      className={`font-label-md text-label-md font-bold block leading-snug cursor-pointer transition-colors ${
                        isChecked
                          ? "text-slate-400 line-through"
                          : "text-white group-hover:text-cyan-200"
                      }`}
                    >
                      {doc.documentName}
                    </label>

                    {/* Priority Badge */}
                    <span
                      className={`px-2.5 py-0.5 rounded text-xs font-semibold uppercase tracking-wider border ${
                        mandatory
                          ? "bg-rose-500/20 text-rose-300 border-rose-400/40"
                          : "bg-sky-500/20 text-sky-300 border-sky-400/40"
                      }`}
                    >
                      {mandatory
                        ? t.mandatoryBadge || "Mandatory"
                        : t.ifApplicableBadge || "If Applicable"}
                    </span>
                  </div>

                  {doc.reason && (
                    <p
                      className={`font-body-md text-sm leading-relaxed ${
                        isChecked ? "text-slate-500" : "text-slate-300"
                      }`}
                    >
                      {doc.reason}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
