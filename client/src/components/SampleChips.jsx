import React from "react";
import PropTypes from "prop-types";

/** @type {Array<{ id: string, label?: string, labelKey?: 'sampleCertificate' | 'sampleHospital', fallbackLabel?: string, activeClass: string, dotClass: string }>} */
const SAMPLE_DEFINITIONS = [
  {
    id: "tax",
    label: "Tax Notice (Sec 143/1)",
    activeClass:
      "bg-sky-500/30 border border-sky-400/60 text-cyan-200 shadow-[0_0_12px_rgba(56,189,248,0.3)] font-semibold",
    dotClass: "bg-cyan-400 shadow-[0_0_6px_#38bdf8]",
  },
  {
    id: "bank",
    label: "Bank Freeze Intimation",
    activeClass:
      "bg-rose-500/30 border border-rose-400/60 text-rose-200 shadow-[0_0_12px_rgba(244,63,94,0.3)] font-semibold",
    dotClass: "bg-rose-400 shadow-[0_0_6px_#f43f5e]",
  },
  {
    id: "court",
    label: "Civil Court Summons",
    activeClass:
      "bg-sky-500/30 border border-sky-400/60 text-cyan-200 shadow-[0_0_12px_rgba(56,189,248,0.3)] font-semibold",
    dotClass: "bg-sky-400",
  },
  {
    id: "utility",
    label: "Utility Disconnection",
    activeClass:
      "bg-amber-500/30 border border-amber-400/60 text-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.3)] font-semibold",
    dotClass: "bg-amber-400",
  },
  {
    id: "certificate",
    labelKey: "sampleCertificate",
    fallbackLabel: "Internship Certificate",
    activeClass:
      "bg-emerald-500/30 border border-emerald-400/60 text-emerald-200 shadow-[0_0_12px_rgba(16,185,129,0.3)] font-semibold",
    dotClass: "bg-emerald-400",
  },
  {
    id: "hospital",
    labelKey: "sampleHospital",
    fallbackLabel: "Hospital Discharge Bill",
    activeClass:
      "bg-teal-500/30 border border-teal-400/60 text-teal-200 shadow-[0_0_12px_rgba(20,184,166,0.3)] font-semibold",
    dotClass: "bg-teal-400 shadow-[0_0_6px_#2dd4bf]",
  },
];

/**
 * Renders quick-select example Indian notice buttons for instant testing.
 *
 * @param {{ onSelectSample: (id: string) => void, activeSampleId?: string | null, t: import("../types.js").TranslationDict }} props
 */
export default function SampleChips({ onSelectSample, activeSampleId, t }) {
  return (
    <div
      className="mt-space-md pt-space-md border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-space-sm"
      id="samples-section"
    >
      <div className="flex items-center gap-2 shrink-0">
        <span
          className="material-symbols-outlined text-[18px] text-amber-300 drop-shadow-[0_0_8px_rgba(252,211,77,0.5)]"
          aria-hidden="true"
        >
          lightbulb
        </span>
        <span className="font-label-sm text-label-sm text-sky-200 uppercase tracking-wider font-semibold">
          {t.tryRealSample}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {SAMPLE_DEFINITIONS.map((sample) => {
          const isActive = activeSampleId === sample.id;
          const text = sample.labelKey ? t[sample.labelKey] || sample.fallbackLabel : sample.label;
          const chipClass = isActive
            ? sample.activeClass
            : "bg-white/[0.05] border border-white/10 text-slate-300 hover:bg-white/10 hover:text-white";
          return (
            <button
              key={sample.id}
              type="button"
              onClick={() => onSelectSample(sample.id)}
              className={`px-3.5 py-1.5 rounded-full font-label-sm text-label-sm transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer ${chipClass}`}
            >
              <span className={`w-2 h-2 rounded-full ${sample.dotClass}`} aria-hidden="true" />
              <span>{text}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

SampleChips.propTypes = {
  onSelectSample: PropTypes.func.isRequired,
  activeSampleId: PropTypes.string,
  t: PropTypes.object.isRequired,
};
