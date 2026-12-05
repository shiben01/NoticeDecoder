import React, { lazy, Suspense } from "react";
import PropTypes from "prop-types";
import Header from "./components/Header";
import Hero from "./components/Hero";
import InputCard from "./components/InputCard";
import { useNoticeAppController } from "./hooks/useNoticeAppController.js";

const BackgroundDecor = lazy(() => import("./components/BackgroundDecor"));
const ResultView = lazy(() => import("./components/ResultView"));
const VerificationModal = lazy(() => import("./components/VerificationModal"));
const Footer = lazy(() => import("./components/Footer"));

const RESULT_LOADING_FALLBACK = (
  <div
    className="mt-6 p-6 rounded-[24px] bg-[#0c142e]/85 border border-sky-400/20 text-center text-slate-300 flex items-center justify-center gap-3"
    role="status"
    aria-live="polite"
  >
    <div className="w-5 h-5 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
    <span>Preparing decoded notice summary...</span>
  </div>
);

const MODAL_LOADING_FALLBACK = (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm"
    role="status"
    aria-live="polite"
  >
    <div className="px-4 py-2.5 rounded-xl bg-[#0c142e] border border-sky-400/30 text-sm text-slate-200 flex items-center gap-2.5">
      <div className="w-4 h-4 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
      <span>Loading verification guide...</span>
    </div>
  </div>
);

/** @typedef {import("./types.js").NoticeDecodeResponse} NoticeDecodeResponse */

/** @param {boolean} loading @param {NoticeDecodeResponse | null} resultData */
function getLiveStatusAnnouncement(loading, resultData) {
  if (loading) return "Decoding notice, please wait...";
  if (resultData) return `Analysis complete for ${resultData.noticeTitle || "notice"}`;
  return "";
}

/** @param {{ app: ReturnType<typeof useNoticeAppController> }} props */
function AppMainContent({ app }) {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="w-full pt-20 bg-[#070b19] min-h-[calc(100vh-80px)] relative overflow-hidden flex-1 focus:outline-none"
    >
      <div className="relative w-full overflow-hidden bg-gradient-to-b from-[#090f26] via-[#070b19] to-[#050813] pb-space-xl">
        <Suspense fallback={null}>
          <BackgroundDecor />
        </Suspense>
        <div className="relative z-10 max-w-[80rem] mx-auto px-margin-mobile md:px-margin-tablet lg:px-margin pt-space-lg">
          <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
            {getLiveStatusAnnouncement(app.decode.loading, app.decode.resultData)}
          </div>
          <Hero lang={app.lang} t={app.t} />
          <div id="input-section" className="no-print scroll-mt-24">
            <InputCard
              lang={app.lang}
              t={app.t}
              targetLang={app.targetLang}
              setTargetLang={app.setTargetLang}
              noticeInput={app.noticeInput}
              onDecode={app.decode.handleDecode}
              loading={app.decode.loading}
              onSelectSample={app.decode.handleSelectSample}
              activeSampleId={app.decode.activeSampleId}
            />
          </div>
          {app.decode.resultData && (
            <div id="result-section" className="scroll-mt-28">
              <Suspense fallback={RESULT_LOADING_FALLBACK}>
                <ResultView
                  data={app.decode.resultData}
                  lang={app.lang}
                  isSampleResult={app.decode.isSampleResult}
                  onOpenVerification={() => app.setVerificationModalOpen(true)}
                />
              </Suspense>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
AppMainContent.propTypes = { app: PropTypes.object.isRequired };

/** Root NoticeDecoder application shell coordinating language, input tabs, decoding, and audio. */
export default function App() {
  const app = useNoticeAppController();
  const rootCls = `min-h-screen bg-[#070b19] text-slate-100 flex flex-col ${app.largeFont ? "text-[1.125rem]" : ""}`;

  return (
    <div className={rootCls}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-sky-700 focus:text-white focus:font-semibold focus:shadow-lg"
      >
        Skip to main content
      </a>
      <Header
        lang={app.lang}
        t={app.t}
        setLang={app.handleSetLang}
        largeFont={app.largeFont}
        setLargeFont={app.setLargeFont}
        onListenPage={app.handleListenPage}
      />
      <AppMainContent app={app} />
      {app.verificationModalOpen && (
        <Suspense fallback={MODAL_LOADING_FALLBACK}>
          <VerificationModal
            isOpen={app.verificationModalOpen}
            onClose={() => app.setVerificationModalOpen(false)}
          />
        </Suspense>
      )}
      <Suspense fallback={<footer className="py-space-xl" />}>
        <Footer lang={app.lang} t={app.t} />
      </Suspense>
    </div>
  );
}
