import React from "react";
import PropTypes from "prop-types";

/**
 * Renders a single interactive action step row inside Checklist.
 *
 * @param {{ step: import("../../types.js").ActionStep, index: number, isChecked: boolean, onToggle: (index: number) => void }} props
 */
function ChecklistTaskItemBase({ step, index, isChecked, onToggle }) {
  return (
    <div
      className={`flex items-start gap-3.5 p-4 rounded-xl border transition-all group select-none ${
        isChecked
          ? "bg-white/[0.06] border-emerald-400/30 line-through opacity-80"
          : "bg-white/[0.03] hover:bg-white/[0.06] border-white/5 hover:border-sky-400/30"
      }`}
    >
      <input
        id={`task-step-${index}`}
        type="checkbox"
        checked={isChecked}
        onChange={() => onToggle(index)}
        className="task-checkbox mt-1.5 w-5 h-5 rounded text-sky-500 focus:ring-sky-400 accent-sky-500 cursor-pointer shrink-0"
      />
      <div className="flex-1 space-y-1.5">
        <label
          htmlFor={`task-step-${index}`}
          className={`font-label-md text-label-md font-semibold block leading-snug transition-colors cursor-pointer ${
            isChecked ? "text-slate-400" : "text-white group-hover:text-cyan-300"
          }`}
        >
          {index + 1}. {step.title}
        </label>
        <p className="font-body-md text-body-md text-slate-300 text-sm leading-relaxed">
          {step.detail}
        </p>
      </div>
    </div>
  );
}

ChecklistTaskItemBase.propTypes = {
  step: PropTypes.shape({
    title: PropTypes.string,
    detail: PropTypes.string,
  }).isRequired,
  index: PropTypes.number.isRequired,
  isChecked: PropTypes.bool.isRequired,
  onToggle: PropTypes.func.isRequired,
};

export default React.memo(ChecklistTaskItemBase);
