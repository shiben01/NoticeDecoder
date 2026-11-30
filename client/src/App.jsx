import React, { useState, useEffect, useRef } from "react";
import Header from "./components/Header";
import Hero from "./components/Hero";
import InputCard from "./components/InputCard";
import ResultView from "./components/ResultView";
import VerificationModal from "./components/VerificationModal";
import Footer from "./components/Footer";
import { TRANSLATIONS } from "./translations";
import { MultilingualTTSPlayer } from "./utils/tts";
import { useNoticeInput } from "./hooks/useNoticeInput";

export default function App() {
  const [lang, setLang] = useState("en"); // 'en' | 'bn' | 'hi'
  const [targetLang, setTargetLang] = useState("auto");
  const [largeFont, setLargeFont] = useState(false);

  const [activeSampleId, setActiveSampleId] = useState(null);

  const [loading, setLoading] = useState(false);
  const [resultData, setResultData] = useState(null);
  const [isSampleResult, setIsSampleResult] = useState(false);
  const [verificationModalOpen, setVerificationModalOpen] = useState(false);

  const samplesCacheRef = useRef({});
  const translationsCacheRef = useRef({}); // Cache translations keyed by: `${targetLang}:${sourceIdentifier}`
  const headerPlayerRef = useRef(null);

  // Single source of truth for all input states
  const noticeInput = useNoticeInput({
    initialMode: "upload",
    onReset: () => {
      setResultData(null);
      setIsSampleResult(false);
      setActiveSampleId(null);
      setLoading(false);
      headerPlayerRef.current?.stop();
    },
  });

  const noticeInputRef = useRef(noticeInput);
  noticeInputRef.current = noticeInput;

  useEffect(() => {
    headerPlayerRef.current = new MultilingualTTSPlayer();
    return () => {
      headerPlayerRef.current?.stop();
    };
  }, []);

  // Cached samples loader
  const fetchSamplesList = async (language) => {
    if (samplesCacheRef.current[language]) {
      return samplesCacheRef.current[language];
    }
    try {
      const res = await fetch(`/api/samples?lang=${language}`);
      if (res.ok) {
        const json = await res.json();
        const list = json.samples || [];
        samplesCacheRef.current[language] = list;
        return list;
      }
    } catch (e) {
      console.warn("Could not load samples:", e);
    }
    return [];
  };

  // Language change must stay silent: audio only starts from a user click.
  useEffect(() => {
    // If audio is playing when the language is switched, stop it immediately
    headerPlayerRef.current?.stop();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        /* ignore */
      }
    }

    // If viewing a sample notice, load the pre-translated sample data
    if (isSampleResult && activeSampleId) {
      fetchSamplesList(lang).then((list) => {
        const found = list.find((s) => s.id === activeSampleId);
        if (found) {
          noticeInputRef.current?.setText(found.sampleText || "");
          setResultData(found.data);
        }
      });
      return;
    }

    // If viewing custom decoded resultData, translate it into the selected language
    if (resultData && !isSampleResult) {
      const sourceId = resultData.referenceNumber || resultData.noticeTitle || "custom";
      const cacheKey = `${lang}:${sourceId}`;

      // Check client-side translation cache first for instant switching
      if (translationsCacheRef.current[cacheKey]) {
        setResultData(translationsCacheRef.current[cacheKey]);
        return;
      }

      // Fetch translation from backend
      let cancelled = false;
      fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          noticeData: resultData,
          targetLang: lang,
        }),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((translated) => {
          if (!cancelled && translated) {
            translationsCacheRef.current[cacheKey] = translated;
            setResultData(translated);
          }
        })
        .catch((e) => {
          console.warn("Notice translation error:", e);
        });

      return () => {
        cancelled = true;
      };
    }
  }, [lang, isSampleResult, activeSampleId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSelectSample = async (sampleKey) => {
    setActiveSampleId(sampleKey);
    setIsSampleResult(true);

    const list = await fetchSamplesList(lang);
    const found = list.find((s) => s.id === sampleKey);
    if (found) {
      noticeInput.selectSample(found.sampleText || "");
      setResultData(found.data);
      setTimeout(() => {
        const el = document.getElementById("result-section");
        if (el) {
          el.scrollIntoView({ behavior: "smooth" });
        }
      }, 100);
    }
  };

  const handleDecode = async () => {
    if (!noticeInput.hasInput) {
      noticeInput.setError(
        noticeInput.mode === "paste"
          ? "Please enter notice text to decode."
          : "Please select a file or scan a document to decode."
      );
      return;
    }

    const { signal, isCurrent } = noticeInput.createRequest();

    setLoading(true);
    noticeInput.setError(null);
    setIsSampleResult(false);

    const effectiveLang = targetLang === "auto" ? lang : targetLang;

    try {
      let res;
      if (noticeInput.mode === "upload" || noticeInput.mode === "camera") {
        if (!noticeInput.file) return;
        const formData = new FormData();
        formData.append("file", noticeInput.file);
        formData.append("lang", effectiveLang);
        res = await fetch("/api/decode", {
          method: "POST",
          body: formData,
          signal,
        });
      } else if (noticeInput.mode === "paste") {
        if (!noticeInput.text.trim()) return;
        res = await fetch("/api/decode", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: noticeInput.text,
            lang: effectiveLang,
          }),
          signal,
        });
      } else {
        return;
      }

      let data = null;
      const contentType = res.headers?.get
        ? res.headers.get("content-type") || ""
        : "application/json";
      if (contentType.includes("application/json")) {
        try {
          data = await res.json();
        } catch {
          data = null;
        }
      } else {
        try {
          const rawText = await res.text();
          data = JSON.parse(rawText);
        } catch {
          data = null;
        }
      }

      if (!isCurrent()) return;

      if (!res.ok) {
        const errorMsg =
          data?.error ||
          (res.status === 504 || res.status === 408
            ? "The analysis timed out. The document might be dense or the network is slow. Please try again."
            : res.status === 413
            ? "File is too large for processing. Please select a document under 8 MB."
            : res.status === 503
            ? data?.error || "Notice analysis is temporarily unavailable. Please try again."
            : "Decoding failed. Please verify your file or try again.");
        throw new Error(errorMsg);
      }

      if (!data) {
        throw new Error(
          "Unable to read server response. Please verify your document or try again."
        );
      }

      setResultData(data);
      // Cache the initial decoded result under its language
      const sourceId = data.referenceNumber || data.noticeTitle || "custom";
      translationsCacheRef.current[`${effectiveLang}:${sourceId}`] = data;
      // Smooth scroll to results
      setTimeout(() => {
        const el = document.getElementById("result-section");
        if (el) {
          el.scrollIntoView({ behavior: "smooth" });
        }
      }, 150);
    } catch (err) {
      if (err.name === "AbortError" || !isCurrent()) {
        return;
      }
      console.error("Decode error:", err);
      let userMsg =
        err.message ||
        "An unexpected error occurred while analyzing the notice.";
      if (
        err.name === "NotReadableError" ||
        /notreadable|file changed|ERR_UPLOAD_FILE_CHANGED/i.test(err.message)
      ) {
        userMsg =
          "Google Drive blocked direct file access on mobile. Please open the left menu (☰) in the picker and select your file from File Manager / Downloads or Album, or download the file in Drive first.";
      } else if (err.name === "TypeError" && /fetch/i.test(err.message)) {
        userMsg =
          "Could not connect to the analysis server. Please check your internet connection or verify the server is running.";
      }
      noticeInput.setError(userMsg);
    } finally {
      if (isCurrent()) {
        setLoading(false);
      }
    }
  };

  const handleDecodeRef = useRef(handleDecode);
  useEffect(() => {
    handleDecodeRef.current = handleDecode;
  });

  // Keyboard shortcut: Ctrl + Enter
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        handleDecodeRef.current?.();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Page Audio Readout with Multilingual TTS fallback
  const handleListenPage = () => {
    const t = TRANSLATIONS[lang] || TRANSLATIONS.en;
    const pageIntro = `${t.brandName}. ${t.heroSubtitle} ${resultData ? resultData.spokenSummary || resultData.simpleSummary : ""}`;

    if (headerPlayerRef.current) {
      headerPlayerRef.current.play({
        text: pageIntro,
        lang,
        speed: 1.0,
        onError: (e) => {
          console.warn("Header listen error:", e);
        },
      });
    }
  };

  // Language change must stay silent: audio only starts from a user click.
  const handleSetLang = (newLang) => {
    headerPlayerRef.current?.stop();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        /* ignore */
      }
    }
    setLang(newLang);
  };

  return (
    <div
      className={`min-h-screen bg-[#070b19] text-slate-100 flex flex-col ${largeFont ? "text-[1.125rem]" : ""}`}
    >
      {/* Top Header */}
      <Header
        lang={lang}
        setLang={handleSetLang}
        largeFont={largeFont}
        setLargeFont={setLargeFont}
        onListenPage={handleListenPage}
      />

      {/* Main Content Area */}
      <main className="w-full pt-20 bg-[#070b19] min-h-[calc(100vh-80px)] relative overflow-hidden flex-1">
        {/* Subtle Civic Ambient Dot-Matrix Background Layer from Stitch design */}
        <div className="relative w-full overflow-hidden bg-gradient-to-b from-[#090f26] via-[#070b19] to-[#050813] pb-space-xl">
          {/* SVG Grid Pattern Masked Layer */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden no-print">
            <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[70rem] h-[36rem] bg-gradient-to-b from-sky-500/15 via-blue-600/10 to-transparent rounded-full blur-3xl pointer-events-none"></div>
            <div className="absolute top-[28rem] -left-48 w-[38rem] h-[38rem] bg-cyan-500/10 rounded-full blur-3xl pointer-events-none"></div>
            <div className="absolute top-[48rem] -right-36 w-[44rem] h-[44rem] bg-indigo-600/15 rounded-full blur-3xl pointer-events-none"></div>

            <svg
              className="w-full h-full absolute inset-0 opacity-[0.22]"
              viewBox="0 0 1440 900"
              preserveAspectRatio="xMidYMid slice"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient
                  id="mapGlow"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop
                    offset="0%"
                    stopColor="#38bdf8"
                    stopOpacity="0.9"
                  ></stop>
                  <stop
                    offset="50%"
                    stopColor="#0ea5e9"
                    stopOpacity="0.6"
                  ></stop>
                  <stop
                    offset="100%"
                    stopColor="#1e3a8a"
                    stopOpacity="0.3"
                  ></stop>
                </linearGradient>
              </defs>
              <g
                stroke="rgba(56,189,248,0.12)"
                strokeWidth="0.8"
                strokeDasharray="3,4"
              >
                <line x1="0" y1="180" x2="1440" y2="180"></line>
                <line x1="0" y1="360" x2="1440" y2="360"></line>
                <line x1="0" y1="540" x2="1440" y2="540"></line>
                <line x1="0" y1="720" x2="1440" y2="720"></line>
                <line x1="240" y1="0" x2="240" y2="900"></line>
                <line x1="480" y1="0" x2="480" y2="900"></line>
                <line x1="720" y1="0" x2="720" y2="900"></line>
                <line x1="960" y1="0" x2="960" y2="900"></line>
                <line x1="1200" y1="0" x2="1200" y2="900"></line>
              </g>
              <g fill="#38bdf8" opacity="0.75">
                <path
                  d="M220,160 Q260,140 310,170 T390,220 T360,280 T290,300 T210,250 Z"
                  fill="url(#mapGlow)"
                  opacity="0.28"
                ></path>
                <path
                  d="M310,340 Q350,370 330,460 T300,560 T250,500 T260,390 Z"
                  fill="url(#mapGlow)"
                  opacity="0.24"
                ></path>
                <path
                  d="M680,140 Q750,110 820,130 T910,180 T860,250 T760,240 T680,180 Z"
                  fill="url(#mapGlow)"
                  opacity="0.32"
                ></path>
                <path
                  d="M700,260 Q760,270 780,360 T730,460 T660,380 T670,300 Z"
                  fill="url(#mapGlow)"
                  opacity="0.25"
                ></path>
                <path
                  d="M920,170 Q1050,150 1180,210 T1240,320 T1100,340 T960,270 Z"
                  fill="url(#mapGlow)"
                  opacity="0.3"
                ></path>
                <path
                  d="M980,280 Q1050,270 1060,330 T1010,380 T950,330 Z"
                  fill="url(#mapGlow)"
                  opacity="0.35"
                ></path>
                <path
                  d="M1120,440 Q1220,430 1250,510 T1160,560 T1090,490 Z"
                  fill="url(#mapGlow)"
                  opacity="0.25"
                ></path>
              </g>
            </svg>
          </div>

          <div className="relative z-10 max-w-[80rem] mx-auto px-margin-mobile md:px-margin-tablet lg:px-margin pt-space-lg">
            {/* Live region for accessibility announcements */}
            <div
              className="sr-only"
              role="status"
              aria-live="polite"
              aria-atomic="true"
            >
              {loading
                ? "Decoding notice, please wait..."
                : resultData
                  ? `Analysis complete for ${resultData.noticeTitle || "notice"}`
                  : ""}
            </div>

            {/* Hero Section */}
            <Hero lang={lang} />

            {/* Input Card with Tabs & Samples */}
            <div id="input-section" className="no-print scroll-mt-24">
              <InputCard
                lang={lang}
                targetLang={targetLang}
                setTargetLang={setTargetLang}
                noticeInput={noticeInput}
                onDecode={handleDecode}
                loading={loading}
                onSelectSample={handleSelectSample}
                activeSampleId={activeSampleId}
              />
            </div>

            {/* Decoded Output Section */}
            {resultData && (
              <div id="result-section" className="scroll-mt-28">
                <ResultView
                  data={resultData}
                  lang={lang}
                  isSampleResult={isSampleResult}
                  onOpenVerification={() => setVerificationModalOpen(true)}
                />
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Authenticity / Scam Verification Modal */}
      <VerificationModal
        isOpen={verificationModalOpen}
        onClose={() => setVerificationModalOpen(false)}
        lang={lang}
      />

      {/* Footer */}
      <Footer lang={lang} />
    </div>
  );
}
