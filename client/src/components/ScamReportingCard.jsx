import React from "react";
import PropTypes from "prop-types";
import { TRANSLATIONS } from "../translations";

/** @typedef {import("../types.js").NoticeLanguage} NoticeLanguage */
/** @typedef {import("../types.js").ScamReporting} ScamReporting */
/** @typedef {import("../types.js").TranslationDict} TranslationDict */

/** @param {{ scamCategory?: string, t: TranslationDict }} props */
function ScamHeader({ scamCategory, t }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-rose-500/30 pb-4">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-rose-500/20 border border-rose-400/50 flex items-center justify-center text-rose-300 shadow-[0_0_15px_rgba(244,63,94,0.35)] shrink-0">
          <span className="material-symbols-outlined text-[26px] animate-pulse" aria-hidden="true">
            policy
          </span>
        </div>
        <div>
          <span className="font-mono text-xs uppercase tracking-wider px-2 py-0.5 rounded bg-rose-500/30 border border-rose-400/40 text-rose-200 font-bold">
            Govt. of India Official
          </span>
          <h3 className="font-headline-sm text-headline-sm text-white font-bold leading-snug mt-1">
            {t.scamReportTitle || "Government of India Scam Reporting & Helpline"}
          </h3>
          <p className="font-label-sm text-label-sm text-rose-200/90">
            {t.scamReportSubtitle ||
              "Official authorities to report and block this fraudulent notice immediately"}
          </p>
        </div>
      </div>
      {scamCategory && (
        <span className="self-start sm:self-auto px-3 py-1.5 rounded-lg bg-rose-500/20 border border-rose-400/40 text-rose-200 font-label-sm text-label-sm font-semibold tracking-wide shadow-sm">
          {scamCategory}
        </span>
      )}
    </div>
  );
}
ScamHeader.propTypes = { scamCategory: PropTypes.string, t: PropTypes.object.isRequired };

/** @param {{ helplineName: string, helplineNumber: string, t: TranslationDict }} props */
function HelplineChannelBox({ helplineName, helplineNumber, t }) {
  return (
    <div className="p-4 rounded-xl bg-white/[0.04] border border-rose-500/30 flex flex-col justify-between gap-3">
      <div>
        <div className="flex items-center justify-between">
          <span className="font-label-sm text-xs uppercase tracking-wider text-rose-300 font-bold">
            {helplineName}
          </span>
          <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 font-bold">
            {t.tollFree || "Toll-Free"}
          </span>
        </div>
        <div className="mt-2 text-2xl md:text-3xl font-mono font-bold text-white tracking-wider flex items-center gap-2">
          <span className="material-symbols-outlined text-rose-400 text-[26px]" aria-hidden="true">
            call
          </span>
          <span>{helplineNumber}</span>
        </div>
      </div>
      <a
        href={`tel:${helplineNumber}`}
        className="w-full py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-label-md text-label-md font-bold flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(244,63,94,0.35)] transition-all active:scale-95 border border-rose-400/50 cursor-pointer"
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          phone_in_talk
        </span>
        <span>
          {t.callHelplineBtn || "Call Helpline"} ({helplineNumber})
        </span>
      </a>
    </div>
  );
}
HelplineChannelBox.propTypes = {
  helplineName: PropTypes.string.isRequired,
  helplineNumber: PropTypes.string.isRequired,
  t: PropTypes.object.isRequired,
};

/** @param {{ portalName: string, portalUrl: string, t: TranslationDict }} props */
function PortalChannelBox({ portalName, portalUrl, t }) {
  return (
    <div className="p-4 rounded-xl bg-white/[0.04] border border-rose-500/30 flex flex-col justify-between gap-3">
      <div>
        <div className="flex items-center justify-between">
          <span className="font-label-sm text-xs uppercase tracking-wider text-cyan-300 font-bold">
            {portalName}
          </span>
          <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-sky-500/20 text-cyan-300 border border-sky-400/30 font-bold">
            Verified .gov.in
          </span>
        </div>
        <div className="mt-2 text-sm font-mono text-slate-300 truncate">
          {portalUrl.replace(/^https?:\/\//, "")}
        </div>
      </div>
      <a
        href={portalUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="w-full py-3 px-4 rounded-xl bg-sky-700 hover:bg-sky-600 text-white font-label-md text-label-md font-bold flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(3,105,161,0.35)] transition-all active:scale-95 border border-sky-400/50 cursor-pointer"
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          open_in_new
        </span>
        <span>{t.registerPortalBtn || "Register Official Complaint"}</span>
      </a>
    </div>
  );
}
PortalChannelBox.propTypes = {
  portalName: PropTypes.string.isRequired,
  portalUrl: PropTypes.string.isRequired,
  t: PropTypes.object.isRequired,
};

/** @param {{ scamReporting?: ScamReporting | null, lang?: NoticeLanguage }} props */
export default function ScamReportingCard({ scamReporting, lang = "en" }) {
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;
  if (!scamReporting || typeof scamReporting !== "object") return null;

  const {
    scamCategory,
    helplineName = "National Cyber Crime Helpline",
    helplineNumber = "1930",
    portalName = "National Cyber Crime Portal",
    portalUrl = "https://cybercrime.gov.in",
    reportingSteps = [],
  } = scamReporting;

  return (
    <div
      className="p-5 md:p-6 rounded-[22px] bg-gradient-to-br from-rose-950/90 via-[#180a14]/95 to-[#0c142e]/95 border-2 border-rose-500/60 shadow-[0_12px_45px_rgba(244,63,94,0.3)] text-rose-100 space-y-5"
      id="scam-reporting-card"
    >
      <ScamHeader scamCategory={scamCategory} t={t} />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <HelplineChannelBox helplineName={helplineName} helplineNumber={helplineNumber} t={t} />
        <PortalChannelBox portalName={portalName} portalUrl={portalUrl} t={t} />
      </div>
      {reportingSteps.length > 0 && (
        <div className="p-4 rounded-xl bg-black/30 border border-rose-500/20 space-y-2">
          <div className="flex items-center gap-2 text-rose-300 font-label-sm text-label-sm font-bold uppercase tracking-wider">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              fact_check
            </span>
            <span>{t.evidenceChecklistTitle || "Preserve This Evidence Before Reporting:"}</span>
          </div>
          <ul className="list-disc list-inside space-y-1 text-sm text-rose-200/90">
            {reportingSteps.map((step, idx) => (
              <li key={idx} className="leading-relaxed">
                {step}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
ScamReportingCard.propTypes = { scamReporting: PropTypes.object, lang: PropTypes.string };
