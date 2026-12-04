import React from "react";
import PropTypes from "prop-types";
import { LIMITS } from "../constants.js";
import { enExtended } from "../translations/enExtended.js";

/** @param {{ length: number, maxLength: number, isOver: boolean, clearLabel: string, onClear: () => void }} props */
function PasteCharacterCounter({ length, maxLength, isOver, clearLabel, onClear }) {
  return (
    <div className="flex justify-between items-center text-xs text-slate-400 pt-1">
      <span className={isOver ? "text-rose-400 font-semibold" : ""}>
        {length.toLocaleString()} / {maxLength.toLocaleString()} characters
        {isOver && " (exceeds 20,000 limit)"}
      </span>
      <button
        type="button"
        onClick={onClear}
        className="text-rose-400 hover:text-rose-300 underline cursor-pointer"
      >
        {clearLabel}
      </button>
    </div>
  );
}

PasteCharacterCounter.propTypes = {
  length: PropTypes.number.isRequired,
  maxLength: PropTypes.number.isRequired,
  isOver: PropTypes.bool.isRequired,
  clearLabel: PropTypes.string.isRequired,
  onClear: PropTypes.func.isRequired,
};

/**
 * Renders the notice paste textarea with 20,000-character live counter and Clear Text button.
 *
 * @param {{ noticeInput?: import("../types.js").NoticeInputController, noticeText?: string, setNoticeText?: (v: string) => void, t: import("../types.js").TranslationDict }} props
 */
export default function PastePanel({
  noticeInput,
  noticeText: legacyNoticeText,
  setNoticeText: legacySetNoticeText,
  t: propT,
}) {
  const t = /** @type {import("../types.js").TranslationDict} */ (
    propT.pasteLabel ? propT : { ...enExtended, ...propT }
  );
  const maxLength = LIMITS.MAX_TEXT_LENGTH;
  const currentText = noticeInput ? noticeInput.text : legacyNoticeText || "";
  const isOver = currentText.length > maxLength;
  const updateText = (/** @type {string} */ val) => {
    if (noticeInput) noticeInput.setText(val);
    else if (typeof legacySetNoticeText === "function") legacySetNoticeText(val);
  };

  return (
    <div className="space-y-space-sm" id="panel-paste">
      <label
        htmlFor="notice-paste-input"
        className="block font-label-md text-label-md text-slate-200 font-semibold"
      >
        {t.pasteLabel}
      </label>
      <textarea
        id="notice-paste-input"
        rows={8}
        value={currentText}
        onChange={(e) => updateText(e.target.value)}
        placeholder={t.pastePlaceholder}
        className={`w-full p-4 rounded-xl bg-[#080d21] border text-slate-100 placeholder-slate-500 font-body-md text-body-md focus:outline-none focus:ring-2 resize-y transition-colors ${isOver ? "border-rose-500 focus:ring-rose-400" : "border-sky-400/20 focus:ring-sky-400"}`}
      />
      {currentText && (
        <PasteCharacterCounter
          length={currentText.length}
          maxLength={maxLength}
          isOver={isOver}
          clearLabel={t.clearText || "Clear Text"}
          onClear={() => updateText("")}
        />
      )}
    </div>
  );
}

PastePanel.propTypes = {
  noticeInput: PropTypes.shape({
    text: PropTypes.string,
    setText: PropTypes.func,
  }),
  noticeText: PropTypes.string,
  setNoticeText: PropTypes.func,
  t: PropTypes.object.isRequired,
};
