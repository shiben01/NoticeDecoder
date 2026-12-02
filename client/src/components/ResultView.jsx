import React, { useState } from "react";
import PropTypes from "prop-types";
import { TRANSLATIONS } from "../translations";
import { TOAST_DURATION_MS, URGENCY, VERDICT } from "../constants.js";
import Checklist from "./Checklist";
import RequiredDocumentsCard from "./RequiredDocumentsCard";
import ScamReportingCard from "./ScamReportingCard";
import ScamAlertBanner from "./result/ScamAlertBanner.jsx";
import ResultHeaderCard from "./result/ResultHeaderCard.jsx";
import ExplanationCard from "./result/ExplanationCard.jsx";
import { ResultMetadataFooter, ResultTopBar } from "./result/ResultChrome.jsx";

/** @typedef {import("../types.js").NoticeDecodeResponse} NoticeDecodeResponse */
/** @typedef {import("../types.js").NoticeLanguage} NoticeLanguage */
/** @typedef {import("../types.js").TranslationDict} TranslationDict */

/** @type {import("../types.js").ScamReporting} */
const FALLBACK_SCAM_REPORTING = {
  isScam: true,
  scamCategory: "Cybercrime / Online Financial Fraud",
  helplineName: "National Cyber Crime Helpline (Govt. of India)",
  helplineNumber: "1930",
  portalName: "National Cyber Crime Reporting Portal",
  portalUrl: "https://cybercrime.gov.in",
  reportingSteps: [
    "Take clear screenshots of the message, SMS, or notice and transaction details.",
    "Note down the sender phone number, email address, or UPI handle.",
    "Do not delete any messages or communication threads.",
  ],
};

/** @param {NoticeDecodeResponse} data */
function deriveResultFlags(data) {
  const isScam = data.verdict === VERDICT.SCAM;
  const isNoAction =
    data.urgency === URGENCY.NO_ACTION ||
    data.urgency === URGENCY.INFORMATIONAL ||
    (!data.deadline && data.verdict === VERDICT.GENUINE);
  const isActionRecommended = !isScam && !isNoAction && data.urgency === URGENCY.ACTION_RECOMMENDED;
  const isUrgentAction =
    !isScam && !isNoAction && (data.urgency === URGENCY.URGENT || data.verdict === VERDICT.ACTION);
  return { isScam, isNoAction, isActionRecommended, isUrgentAction };
}

/**
 * @param {NoticeDecodeResponse} data
 * @param {TranslationDict} t
 * @param {import("react").Dispatch<import("react").SetStateAction<string | null>>} setToastMessage
 */
async function shareNoticeSummary(data, t, setToastMessage) {
  const summaryText = `NoticeDecoder Summary:\nNotice: ${data.noticeTitle || "Official Notice"}\nIssuer: ${data.issuer}\nVerdict: ${(data.verdict || "action").toUpperCase()}\nDeadline: ${data.deadline || "N/A"}\n\nSummary:\n${data.simpleSummary}`;
  if (navigator.share) {
    try {
      await navigator.share({ title: data.noticeTitle || "Notice Summary", text: summaryText });
      return;
    } catch {
      /* fallback */
    }
  }
  navigator.clipboard.writeText(summaryText).then(() => {
    setToastMessage(t.copiedToast);
    setTimeout(() => setToastMessage(null), TOAST_DURATION_MS);
  });
}

/** @param {{ toastMessage: string | null }} props */
function CopyToastBanner({ toastMessage }) {
  if (!toastMessage) return null;
  return (
    <div
      className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-xl bg-cyan-500 text-slate-950 font-label-md font-bold shadow-[0_0_20px_rgba(34,211,238,0.5)] flex items-center gap-2"
      role="status"
    >
      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
        check
      </span>
      <span>{toastMessage}</span>
    </div>
  );
}
CopyToastBanner.propTypes = { toastMessage: PropTypes.string };

/** @param {{ data: NoticeDecodeResponse, lang: NoticeLanguage, flags: ReturnType<typeof deriveResultFlags>, isSampleResult: boolean, modelName: string, onOpenVerification?: () => void, t: TranslationDict }} props */
function ResultMainContent({
  data,
  lang,
  flags,
  isSampleResult,
  modelName,
  onOpenVerification,
  t,
}) {
  const scamInfo = data.scamReporting || FALLBACK_SCAM_REPORTING;
  return (
    <div className="max-w-6xl mx-auto space-y-space-md relative z-10 print-clean">
      {flags.isScam && <ScamAlertBanner redFlags={data.redFlags} t={t} />}
      {flags.isScam && <ScamReportingCard scamReporting={scamInfo} lang={lang} />}
      <ResultHeaderCard data={data} lang={lang} t={t} isSampleResult={isSampleResult} {...flags} />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-md items-start">
        <ExplanationCard data={data} lang={lang} t={t} />
        <Checklist
          steps={data.steps}
          deadline={data.deadline}
          urgency={data.urgency}
          isNoAction={flags.isNoAction}
          documentsNeeded={data.documentsNeeded}
          onOpenVerification={onOpenVerification}
          lang={lang}
          noticeTitle={data.noticeTitle}
        />
      </div>
      <RequiredDocumentsCard
        documents={data.requiredDocuments}
        documentsNeeded={data.documentsNeeded}
        lang={lang}
      />
      <ResultMetadataFooter t={t} modelName={modelName} referenceNumber={data.referenceNumber} />
    </div>
  );
}
ResultMainContent.propTypes = {
  data: PropTypes.object.isRequired,
  lang: PropTypes.string.isRequired,
  flags: PropTypes.object.isRequired,
  isSampleResult: PropTypes.bool.isRequired,
  modelName: PropTypes.string.isRequired,
  onOpenVerification: PropTypes.func,
  t: PropTypes.object.isRequired,
};

/** @param {{ data: NoticeDecodeResponse | null, lang: NoticeLanguage, onOpenVerification?: () => void, isSampleResult?: boolean }} props */
export default function ResultView({ data, lang, onOpenVerification, isSampleResult = false }) {
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;
  /** @type {[string | null, import("react").Dispatch<import("react").SetStateAction<string | null>>]} */
  const [toastMessage, setToastMessage] = useState(/** @type {string | null} */ (null));
  if (!data) return null;

  const flags = deriveResultFlags(data);
  const modelName = data._model || "Gemini 3.5 Flash Lite";
  return (
    <div className="space-y-space-md">
      <CopyToastBanner toastMessage={toastMessage} />
      <ResultTopBar
        isScam={flags.isScam}
        isSampleResult={isSampleResult}
        modelName={modelName}
        onShare={() => shareNoticeSummary(data, t, setToastMessage)}
        t={t}
      />
      <ResultMainContent
        data={data}
        lang={lang}
        flags={flags}
        isSampleResult={isSampleResult}
        modelName={modelName}
        onOpenVerification={onOpenVerification}
        t={t}
      />
    </div>
  );
}
ResultView.propTypes = {
  data: PropTypes.object,
  lang: PropTypes.string.isRequired,
  onOpenVerification: PropTypes.func,
  isSampleResult: PropTypes.bool,
};
