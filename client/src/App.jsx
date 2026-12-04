import React from "react";
import PropTypes from "prop-types";
import Header from "./components/Header";
import Hero from "./components/Hero";
import InputCard from "./components/InputCard";
import ResultView from "./components/ResultView";
import VerificationModal from "./components/VerificationModal";
import Footer from "./components/Footer";
import BackgroundDecor from "./components/BackgroundDecor";
import { useNoticeAppController } from "./hooks/useNoticeAppController.js";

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
        <BackgroundDecor />
        <div className="relative z-10 max-w-[80rem] mx-auto px-margin-mobile md:px-margin-tablet lg:px-margin pt-space-lg">
          <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
            {getLiveStatusAnnouncement(app.decode.loading, app.decode.resultData)}
          </div>
          <Hero lang={app.lang} />
          <div id="input-section" className="no-print scroll-mt-24">
            <InputCard
              lang={app.lang}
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
              <ResultView
                data={app.decode.resultData}
                lang={app.lang}
                isSampleResult={app.decode.isSampleResult}
                onOpenVerification={() => app.setVerificationModalOpen(true)}
              />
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
        setLang={app.handleSetLang}
        largeFont={app.largeFont}
        setLargeFont={app.setLargeFont}
        onListenPage={app.handleListenPage}
      />
      <AppMainContent app={app} />
      <VerificationModal
        isOpen={app.verificationModalOpen}
        onClose={() => app.setVerificationModalOpen(false)}
      />
      <Footer lang={app.lang} />
    </div>
  );
}
