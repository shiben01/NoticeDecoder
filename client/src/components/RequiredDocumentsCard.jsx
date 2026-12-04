import React, { useCallback, useMemo, useState } from "react";
import PropTypes from "prop-types";
import { TRANSLATIONS } from "../translations";

/** @typedef {import("../types.js").NoticeLanguage} NoticeLanguage */
/** @typedef {import("../types.js").RequiredDocument} RequiredDocument */
/** @typedef {import("../types.js").TranslationDict} TranslationDict */

/**
 * @param {Array<RequiredDocument | string | Record<string, any>> | undefined} documents
 * @param {string[] | undefined} documentsNeeded
 * @param {TranslationDict} t
 * @returns {RequiredDocument[]}
 */
function normalizeDocItems(documents, documentsNeeded, t) {
  if (Array.isArray(documents) && documents.length > 0) {
    return documents.map((doc) =>
      typeof doc === "string"
        ? {
            documentName: doc,
            reason: t.docsRequiredSubtitle || "Required for verification and processing.",
            priority: /** @type {const} */ ("Mandatory"),
          }
        : {
            documentName: String(
              doc.documentName ||
                /** @type {Record<string, any>} */ (doc).name ||
                "Required Document"
            ),
            reason: String(doc.reason || /** @type {Record<string, any>} */ (doc).detail || ""),
            priority: /** @type {RequiredDocument["priority"]} */ (doc.priority || "Mandatory"),
          }
    );
  }
  if (Array.isArray(documentsNeeded) && documentsNeeded.length > 0) {
    return documentsNeeded.map((doc, idx) => ({
      documentName: doc,
      reason: t.docsRequiredSubtitle || "Required for verification and processing.",
      priority: idx === 0 ? "Mandatory" : "If Applicable",
    }));
  }
  return [];
}

/** @param {string} priorityStr */
function isMandatoryPriority(priorityStr) {
  const p = String(priorityStr || "").toLowerCase();
  return p.includes("mandatory") || p.includes("বাধ্যতামূলক") || p.includes("अनिवार्य");
}

/** @param {Set<number>} prev @param {number} idx */
function toggleDocIndex(prev, idx) {
  const next = new Set(prev);
  if (next.has(idx)) next.delete(idx);
  else next.add(idx);
  return next;
}

/** @param {{ t: TranslationDict, checkedCount: number, totalCount: number }} props */
function RequiredDocHeader({ t, checkedCount, totalCount }) {
  const allDone = totalCount > 0 && checkedCount === totalCount;
  const pillStyle = allDone
    ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.25)]"
    : "bg-teal-500/10 border-teal-400/20 text-teal-300";
  return (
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
      <span
        className={`self-start sm:self-auto font-label-sm text-label-sm font-bold px-3 py-1.5 rounded-md border transition-all inline-flex items-center gap-1.5 ${pillStyle}`}
      >
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
          {allDone ? "task_alt" : "inventory_2"}
        </span>
        <span>
          {checkedCount} / {totalCount} {t.docsGathered || "documents ready"}
        </span>
      </span>
    </div>
  );
}
RequiredDocHeader.propTypes = {
  t: PropTypes.object.isRequired,
  checkedCount: PropTypes.number.isRequired,
  totalCount: PropTypes.number.isRequired,
};

/** @param {{ doc: RequiredDocument, idx: number, isChecked: boolean, onToggle: (idx: number) => void, t: TranslationDict }} props */
function RequiredDocItemBase({ doc, idx, isChecked, onToggle, t }) {
  const mandatory = isMandatoryPriority(doc.priority);
  const badgeStyle = mandatory
    ? "bg-rose-500/20 text-rose-300 border-rose-400/40"
    : "bg-sky-500/20 text-sky-300 border-sky-400/40";
  const boxCls = isChecked
    ? "bg-white/[0.06] border-emerald-400/30 opacity-80"
    : "bg-white/[0.03] hover:bg-white/[0.06] border-white/5 hover:border-sky-400/30";
  return (
    <div
      className={`p-4 rounded-xl border transition-all flex items-start gap-3.5 group select-none ${boxCls}`}
    >
      <input
        id={`required-doc-${idx}`}
        type="checkbox"
        checked={isChecked}
        onChange={() => onToggle(idx)}
        className="mt-1 w-5 h-5 rounded text-teal-500 focus:ring-teal-400 accent-teal-500 cursor-pointer shrink-0"
      />
      <div className="flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor={`required-doc-${idx}`}
            className={`font-label-md text-label-md font-bold block leading-snug cursor-pointer transition-colors ${isChecked ? "text-slate-400 line-through" : "text-white group-hover:text-cyan-200"}`}
          >
            {doc.documentName}
          </label>
          <span
            className={`px-2.5 py-0.5 rounded text-xs font-semibold uppercase tracking-wider border ${badgeStyle}`}
          >
            {mandatory ? t.mandatoryBadge || "Mandatory" : t.ifApplicableBadge || "If Applicable"}
          </span>
        </div>
        {doc.reason && (
          <p
            className={`font-body-md text-sm leading-relaxed ${isChecked ? "text-slate-500" : "text-slate-300"}`}
          >
            {doc.reason}
          </p>
        )}
      </div>
    </div>
  );
}
RequiredDocItemBase.propTypes = {
  doc: PropTypes.object.isRequired,
  idx: PropTypes.number.isRequired,
  isChecked: PropTypes.bool.isRequired,
  onToggle: PropTypes.func.isRequired,
  t: PropTypes.object.isRequired,
};
const RequiredDocItem = React.memo(RequiredDocItemBase);

/** @param {{ documents?: Array<RequiredDocument | string>, documentsNeeded?: string[], lang?: NoticeLanguage }} props */
export default function RequiredDocumentsCard({
  documents = [],
  documentsNeeded = [],
  lang = "en",
}) {
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;
  const [checkedIndices, setCheckedIndices] = useState(/** @type {Set<number>} */ (new Set()));
  const handleToggle = useCallback(
    (/** @type {number} */ idx) => setCheckedIndices((p) => toggleDocIndex(p, idx)),
    []
  );
  const items = useMemo(
    () => normalizeDocItems(documents, documentsNeeded, t),
    [documents, documentsNeeded, t]
  );
  if (items.length === 0) return null;

  return (
    <section
      id="required-documents-card"
      className="bg-[#0c142e]/85 backdrop-blur-2xl rounded-[22px] border border-sky-400/25 shadow-[0_12px_40px_rgba(0,0,0,0.45)] overflow-hidden"
    >
      <div className="h-1.5 w-full bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-500" />
      <div className="p-space-md md:p-space-lg space-y-space-md">
        <RequiredDocHeader t={t} checkedCount={checkedIndices.size} totalCount={items.length} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {items.map((doc, idx) => (
            <RequiredDocItem
              key={idx}
              doc={doc}
              idx={idx}
              isChecked={checkedIndices.has(idx)}
              onToggle={handleToggle}
              t={t}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
RequiredDocumentsCard.propTypes = {
  documents: PropTypes.array,
  documentsNeeded: PropTypes.arrayOf(PropTypes.string),
  lang: PropTypes.string,
};
