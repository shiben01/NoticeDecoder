import React from "react";
import { TRANSLATIONS } from "../translations";

export default function Hero({ lang }) {
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;

  return (
    <section
      className="max-w-4xl mx-auto text-center space-y-space-lg pt-8 pb-space-xl relative z-10"
      id="how-it-works-section"
    >
      {/* Reassuring Top Chip */}
      <div className="inline-flex items-center gap-3 px-5 py-2.5 rounded-full bg-gradient-to-r from-sky-500/10 via-blue-500/10 to-cyan-500/10 border border-sky-400/30 shadow-[0_0_20px_rgba(56,189,248,0.18)] backdrop-blur-md">
        <div className="w-5 h-5 rounded-full bg-gradient-to-br from-cyan-400 to-sky-500 flex items-center justify-center shadow-[0_0_8px_#38bdf8]">
          <span
            className="material-symbols-outlined text-[14px] text-slate-950 font-bold"
            aria-hidden="true"
          >
            verified_user
          </span>
        </div>
        <span className="font-label-md text-label-md text-sky-200 font-semibold tracking-wide">
          {t.tagline}
        </span>
      </div>

      {/* Hero Headline and Description */}
      <div className="space-y-space-md">
        <h1 className="font-display-lg text-display-lg text-white font-extrabold text-balance leading-normal drop-shadow-[0_2px_15px_rgba(56,189,248,0.25)]">
          {t.heroTitlePart1}
          <span className="bg-gradient-to-r from-sky-300 via-cyan-200 to-blue-300 bg-clip-text text-transparent">
            {t.heroTitlePart2}
          </span>
        </h1>
        <p className="font-body-xl text-body-xl text-slate-300 max-w-2xl mx-auto text-balance leading-relaxed tracking-wide">
          {t.heroSubtitle}
        </p>
      </div>

      {/* Trust Feature Badges */}
      <div className="flex flex-wrap items-center justify-center gap-x-space-lg gap-y-3 pt-space-sm font-label-md text-label-md text-slate-300">
        <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/[0.04] border border-white/10">
          <span
            className="material-symbols-outlined text-[18px] text-emerald-400"
            aria-hidden="true"
          >
            enhanced_encryption
          </span>
          <span className="text-slate-200 tracking-wide">{t.featureRam}</span>
        </div>
        <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/[0.04] border border-white/10">
          <span
            className="material-symbols-outlined text-[18px] text-sky-400"
            aria-hidden="true"
          >
            inventory_2
          </span>
          <span className="text-slate-200 tracking-wide">
            Tax, Court & Utility Notices
          </span>
        </div>
        <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/[0.04] border border-white/10">
          <span
            className="material-symbols-outlined text-[18px] text-cyan-400"
            aria-hidden="true"
          >
            record_voice_over
          </span>
          <span className="text-slate-200 tracking-wide">
            {t.featureLanguages}
          </span>
        </div>
        <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/[0.04] border border-white/10">
          <span
            className="material-symbols-outlined text-[18px] text-emerald-400"
            aria-hidden="true"
          >
            translate
          </span>
          <span className="text-slate-200 tracking-wide">
            {t.featureVernacular}
          </span>
        </div>
      </div>
    </section>
  );
}
