import React from "react";

export default function PastePanel({
  noticeInput,
  noticeText: legacyNoticeText,
  setNoticeText: legacySetNoticeText,
  t,
}) {
  const maxLength = 20000;
  const currentText = noticeInput ? noticeInput.text : legacyNoticeText || "";
  const length = currentText.length;
  const isOver = length > maxLength;

  const handleChange = (e) => {
    if (noticeInput) {
      noticeInput.setText(e.target.value);
    } else if (typeof legacySetNoticeText === "function") {
      legacySetNoticeText(e.target.value);
    }
  };

  const handleClear = () => {
    if (noticeInput) {
      noticeInput.setText("");
    } else if (typeof legacySetNoticeText === "function") {
      legacySetNoticeText("");
    }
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
        onChange={handleChange}
        placeholder={t.pastePlaceholder}
        className={`w-full p-4 rounded-xl bg-[#080d21] border text-slate-100 placeholder-slate-500 font-body-md text-body-md focus:outline-none focus:ring-2 resize-y transition-colors ${
          isOver
            ? "border-rose-500 focus:ring-rose-400"
            : "border-sky-400/20 focus:ring-sky-400"
        }`}
      ></textarea>
      {currentText && (
        <div className="flex justify-between items-center text-xs text-slate-400 pt-1">
          <span className={isOver ? "text-rose-400 font-semibold" : ""}>
            {length.toLocaleString()} / {maxLength.toLocaleString()} characters
            {isOver && " (exceeds 20,000 limit)"}
          </span>
          <button
            type="button"
            onClick={handleClear}
            aria-label={t.clearText || "Clear Text"}
            className="text-rose-400 hover:text-rose-300 underline cursor-pointer"
          >
            {t.clearText || "Clear Text"}
          </button>
        </div>
      )}
    </div>
  );
}
