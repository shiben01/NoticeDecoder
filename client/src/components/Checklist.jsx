import React, { useMemo, useState } from "react";
import PropTypes from "prop-types";
import { TRANSLATIONS } from "../translations";
import { calculateDeadlineInfo } from "../utils/calendarUtils.js";
import DeadlineBanner from "./checklist/DeadlineBanner.jsx";
import ChecklistTaskItem from "./checklist/ChecklistTaskItem.jsx";
import { ChecklistFooterActions, ChecklistHeader } from "./checklist/ChecklistChrome.jsx";

/** @typedef {import("../types.js").ActionStep} ActionStep */
/** @typedef {import("../types.js").NoticeLanguage} NoticeLanguage */
/** @typedef {import("../types.js").TranslationDict} TranslationDict */

/** @type {ActionStep[]} */
const EMPTY_STEPS = [];
/** @type {string[]} */
const EMPTY_DOCS = [];

/** @param {ActionStep[]} steps */
function useChecklistCompletion(steps) {
  const stepsSignature = useMemo(
    () => (steps || []).map((s) => `${s.title}:${s.detail}`).join("|"),
    [steps]
  );
  const [completion, setCompletion] = useState({
    signature: stepsSignature,
    indices: /** @type {Set<number>} */ (new Set()),
  });
  const completedIndices =
    completion.signature === stepsSignature
      ? completion.indices
      : /** @type {Set<number>} */ (new Set());
  const toggleTask = (/** @type {number} */ index) =>
    setCompletion((prev) => {
      const base = prev.signature === stepsSignature ? new Set(prev.indices) : new Set();
      if (base.has(index)) base.delete(index);
      else base.add(index);
      return { signature: stepsSignature, indices: base };
    });
  return { completedIndices, toggleTask };
}

/** @param {{ steps: ActionStep[], completedIndices: Set<number>, toggleTask: (index: number) => void, documentsNeeded: string[], t: TranslationDict }} props */
function ChecklistBody({ steps, completedIndices, toggleTask, documentsNeeded, t }) {
  return (
    <>
      {steps.length > 0 ? (
        <div className="space-y-space-md" id="tasks-list">
          {steps.map((step, idx) => (
            <ChecklistTaskItem
              key={idx}
              step={step}
              index={idx}
              isChecked={completedIndices.has(idx)}
              onToggle={toggleTask}
            />
          ))}
        </div>
      ) : (
        <div className="p-4 rounded-xl bg-white/[0.03] border border-white/5 space-y-2 text-slate-300">
          <div className="flex items-center gap-2 text-emerald-300 font-semibold text-sm">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              verified_user
            </span>
            <span>Document Cleared</span>
          </div>
          <p className="font-body-md text-sm text-slate-300 leading-relaxed">
            {t.noActionCardDesc ||
              "This is an official document or completed milestone record. No action, payment, or response is required from you. Keep it safely in your files or DigiLocker."}
          </p>
        </div>
      )}
      {documentsNeeded.length > 0 && (
        <div className="space-y-2 pt-space-xs">
          <span className="font-label-sm text-label-sm text-slate-400 uppercase tracking-wider font-semibold block">
            {t.docsNeeded}
          </span>
          <div className="flex flex-wrap gap-2">
            {documentsNeeded.map((doc, i) => (
              <span
                key={i}
                className="px-3 py-1.5 rounded-md bg-white/[0.05] border border-white/10 text-slate-200 font-label-sm text-label-sm font-medium tracking-wide"
              >
                {doc}
              </span>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
ChecklistBody.propTypes = {
  steps: PropTypes.array.isRequired,
  completedIndices: PropTypes.object.isRequired,
  toggleTask: PropTypes.func.isRequired,
  documentsNeeded: PropTypes.array.isRequired,
  t: PropTypes.object.isRequired,
};

/** @param {{ steps?: ActionStep[], deadline?: string | null, urgency?: string, isNoAction?: boolean, documentsNeeded?: string[], onOpenVerification?: () => void, lang: NoticeLanguage, noticeTitle?: string }} props */
export default function Checklist({
  steps = EMPTY_STEPS,
  deadline,
  urgency,
  isNoAction = false,
  documentsNeeded = EMPTY_DOCS,
  onOpenVerification,
  lang,
  noticeTitle,
}) {
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;
  const { completedIndices, toggleTask } = useChecklistCompletion(steps);
  const remainingInfo = calculateDeadlineInfo({ deadline, urgency, isNoAction, lang });
  const barTone = isNoAction
    ? "bg-gradient-to-r from-emerald-400 to-teal-500"
    : "bg-gradient-to-r from-cyan-400 to-indigo-500";

  return (
    <div className="lg:col-span-5 bg-[#0c142e]/85 backdrop-blur-2xl rounded-[22px] border border-sky-400/25 shadow-[0_12px_40px_rgba(0,0,0,0.45)] overflow-hidden flex flex-col">
      <div className={`h-1.5 w-full ${barTone}`} />
      <div className="p-space-md md:p-space-lg space-y-space-lg">
        <ChecklistHeader
          isNoAction={isNoAction}
          totalSteps={steps.length}
          completedCount={completedIndices.size}
          allCompleted={steps.length > 0 && completedIndices.size === steps.length}
          t={t}
        />
        <DeadlineBanner remainingInfo={remainingInfo} t={t} />
        <ChecklistBody
          steps={steps}
          completedIndices={completedIndices}
          toggleTask={toggleTask}
          documentsNeeded={documentsNeeded}
          t={t}
        />
        <ChecklistFooterActions
          hasRealDeadline={Boolean(remainingInfo)}
          deadline={deadline}
          noticeTitle={noticeTitle}
          onOpenVerification={onOpenVerification}
          t={t}
        />
      </div>
    </div>
  );
}
Checklist.propTypes = {
  steps: PropTypes.array,
  deadline: PropTypes.string,
  urgency: PropTypes.string,
  isNoAction: PropTypes.bool,
  documentsNeeded: PropTypes.arrayOf(PropTypes.string),
  onOpenVerification: PropTypes.func,
  lang: PropTypes.string.isRequired,
  noticeTitle: PropTypes.string,
};
