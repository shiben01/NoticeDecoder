import React from "react";
import PropTypes from "prop-types";
import { INPUT_MODES } from "../constants.js";

/** @typedef {import("../types.js").InputMode} InputMode */
/** @typedef {import("../types.js").TranslationDict} TranslationDict */

/** @type {Array<{ id: InputMode, icon: string, labelKey: 'tabUpload' | 'tabPaste' | 'tabCamera', iconClass: string }>} */
const TAB_ITEMS = [
  {
    id: /** @type {InputMode} */ (INPUT_MODES.UPLOAD),
    icon: "upload_file",
    labelKey: "tabUpload",
    iconClass: "",
  },
  {
    id: /** @type {InputMode} */ (INPUT_MODES.PASTE),
    icon: "edit_note",
    labelKey: "tabPaste",
    iconClass: "text-sky-400",
  },
  {
    id: /** @type {InputMode} */ (INPUT_MODES.CAMERA),
    icon: "photo_camera",
    labelKey: "tabCamera",
    iconClass: "text-cyan-400",
  },
];

/** @param {{ id: InputMode, icon: string, label: string, iconClass: string, isActive: boolean, onSelect: (id: InputMode) => void }} props */
function TabButton({ id, icon, label, iconClass, isActive, onSelect }) {
  const activeStyle = isActive
    ? "bg-gradient-to-r from-sky-500 to-blue-600 text-white font-semibold shadow-[0_0_15px_rgba(14,165,233,0.35)]"
    : "text-slate-300 hover:text-white hover:bg-white/[0.06]";
  return (
    <button
      type="button"
      role="tab"
      aria-selected={isActive}
      id={`tab-${id}`}
      onClick={() => onSelect(id)}
      className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-label-md text-label-md transition-all cursor-pointer ${activeStyle}`}
    >
      <span
        className={`material-symbols-outlined text-[18px] ${isActive ? "" : iconClass}`}
        aria-hidden="true"
      >
        {icon}
      </span>
      <span>{label}</span>
    </button>
  );
}

TabButton.propTypes = {
  id: PropTypes.string.isRequired,
  icon: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  iconClass: PropTypes.string.isRequired,
  isActive: PropTypes.bool.isRequired,
  onSelect: PropTypes.func.isRequired,
};

/**
 * Renders Upload / Paste / Camera mode tabs and target output language dropdown.
 *
 * @param {{ activeTab: string, onTabSwitch: (tab: InputMode) => void, targetLang: string, setTargetLang: (v: string) => void, t: TranslationDict }} props
 */
export default function InputTabBar({ activeTab, onTabSwitch, targetLang, setTargetLang, t }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-space-sm mb-space-md p-1.5 bg-[#070b1a]/80 border border-white/10 rounded-xl relative z-10">
      <div className="flex items-center gap-1.5 w-full sm:w-auto" role="tablist">
        {TAB_ITEMS.map((item) => (
          <TabButton
            key={item.id}
            id={item.id}
            icon={item.icon}
            label={t[item.labelKey]}
            iconClass={item.iconClass}
            isActive={activeTab === item.id}
            onSelect={onTabSwitch}
          />
        ))}
      </div>
      <div className="flex items-center gap-2 text-slate-300 font-label-sm text-label-sm pr-2">
        <span className="material-symbols-outlined text-[16px] text-sky-400" aria-hidden="true">
          language
        </span>
        <span>{t.noticeLangLabel}</span>
        <select
          value={targetLang}
          onChange={(e) => setTargetLang(e.target.value)}
          aria-label={t.noticeLangLabel || "Notice Language"}
          className="bg-[#070b1a] text-cyan-300 border border-sky-400/30 rounded-lg px-2.5 py-1 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-sky-400 cursor-pointer"
        >
          <option value="auto">Auto-Detect</option>
          <option value="en">English (Indian)</option>
          <option value="hi">हिन्दी (Hindi)</option>
          <option value="bn">বাংলা (Bengali)</option>
        </select>
      </div>
    </div>
  );
}

InputTabBar.propTypes = {
  activeTab: PropTypes.string.isRequired,
  onTabSwitch: PropTypes.func.isRequired,
  targetLang: PropTypes.string.isRequired,
  setTargetLang: PropTypes.func.isRequired,
  t: PropTypes.object.isRequired,
};
