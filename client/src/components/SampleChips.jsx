import React from "react";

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
        <button
          type="button"
          onClick={() => onSelectSample("tax")}
          className={`px-3.5 py-1.5 rounded-full font-label-sm text-label-sm transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer ${
            activeSampleId === "tax"
              ? "bg-sky-500/30 border border-sky-400/60 text-cyan-200 shadow-[0_0_12px_rgba(56,189,248,0.3)] font-semibold"
              : "bg-white/[0.05] border border-white/10 text-slate-300 hover:bg-white/10 hover:text-white"
          }`}
        >
          <span
            className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_6px_#38bdf8]"
            aria-hidden="true"
          ></span>
          <span>Tax Notice (Sec 143/1)</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectSample("bank")}
          className={`px-3.5 py-1.5 rounded-full font-label-sm text-label-sm transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer ${
            activeSampleId === "bank"
              ? "bg-rose-500/30 border border-rose-400/60 text-rose-200 shadow-[0_0_12px_rgba(244,63,94,0.3)] font-semibold"
              : "bg-white/[0.05] border border-white/10 text-slate-300 hover:bg-white/10 hover:text-white"
          }`}
        >
          <span
            className="w-2 h-2 rounded-full bg-rose-400 shadow-[0_0_6px_#f43f5e]"
            aria-hidden="true"
          ></span>
          <span>Bank Freeze Intimation</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectSample("court")}
          className={`px-3.5 py-1.5 rounded-full font-label-sm text-label-sm transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer ${
            activeSampleId === "court"
              ? "bg-sky-500/30 border border-sky-400/60 text-cyan-200 shadow-[0_0_12px_rgba(56,189,248,0.3)] font-semibold"
              : "bg-white/[0.05] border border-white/10 text-slate-300 hover:bg-white/10 hover:text-white"
          }`}
        >
          <span
            className="w-2 h-2 rounded-full bg-sky-400"
            aria-hidden="true"
          ></span>
          <span>Civil Court Summons</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectSample("utility")}
          className={`px-3.5 py-1.5 rounded-full font-label-sm text-label-sm transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer ${
            activeSampleId === "utility"
              ? "bg-amber-500/30 border border-amber-400/60 text-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.3)] font-semibold"
              : "bg-white/[0.05] border border-white/10 text-slate-300 hover:bg-white/10 hover:text-white"
          }`}
        >
          <span
            className="w-2 h-2 rounded-full bg-amber-400"
            aria-hidden="true"
          ></span>
          <span>Utility Disconnection</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectSample("certificate")}
          className={`px-3.5 py-1.5 rounded-full font-label-sm text-label-sm transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer ${
            activeSampleId === "certificate"
              ? "bg-emerald-500/30 border border-emerald-400/60 text-emerald-200 shadow-[0_0_12px_rgba(16,185,129,0.3)] font-semibold"
              : "bg-white/[0.05] border border-white/10 text-slate-300 hover:bg-white/10 hover:text-white"
          }`}
        >
          <span
            className="w-2 h-2 rounded-full bg-emerald-400"
            aria-hidden="true"
          ></span>
          <span>{t.sampleCertificate || "Internship Certificate"}</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectSample("hospital")}
          className={`px-3.5 py-1.5 rounded-full font-label-sm text-label-sm transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer ${
            activeSampleId === "hospital"
              ? "bg-teal-500/30 border border-teal-400/60 text-teal-200 shadow-[0_0_12px_rgba(20,184,166,0.3)] font-semibold"
              : "bg-white/[0.05] border border-white/10 text-slate-300 hover:bg-white/10 hover:text-white"
          }`}
        >
          <span
            className="w-2 h-2 rounded-full bg-teal-400 shadow-[0_0_6px_#2dd4bf]"
            aria-hidden="true"
          ></span>
          <span>{t.sampleHospital || "Hospital Discharge Bill"}</span>
        </button>
      </div>
    </div>
  );
}
