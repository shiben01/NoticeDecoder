import React from "react";
import { TRANSLATIONS } from "../translations";

export default function Header({
  lang,
  setLang,
  largeFont,
  setLargeFont,
  onListenPage,
}) {
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;

  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <header className="fixed top-0 left-0 right-0 w-full z-50 bg-[#090e24]/80 backdrop-blur-2xl border-b border-sky-500/15 shadow-[0_4px_30px_rgba(0,0,0,0.4)]">
      <div className="h-20 max-w-[80rem] mx-auto px-margin-mobile md:px-margin-tablet lg:px-margin flex items-center justify-between gap-space-md">
        {/* Brand & Badge */}
        <div className="flex items-center gap-space-sm shrink-0">
          <div className="p-1 rounded-xl bg-gradient-to-br from-sky-400/20 to-blue-600/30 border border-sky-400/30 shadow-[0_0_15px_rgba(56,189,248,0.2)] flex items-center justify-center">
            <img
              src="/logo.png"
              alt="Notice Decoder Logo"
              className="w-8 h-8 object-contain drop-shadow-[0_0_8px_rgba(34,211,238,0.5)]"
            />
          </div>
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="font-headline-sm text-headline-sm text-white font-bold tracking-tight hover:text-sky-400 transition-colors flex items-center gap-1.5 text-left"
          >
            {t.brandName}
          </button>
          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/30 text-cyan-300 font-label-sm text-label-sm shadow-[0_0_12px_rgba(6,182,212,0.15)]">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_8px_#22d3ee]"></span>
            {t.badge}
          </span>
        </div>

        {/* Navigation Links */}
        <nav
          className="hidden xl:flex items-center gap-1.5 p-1 rounded-xl bg-white/[0.04] border border-white/10"
          id="nav-bar"
        >
          <button
            onClick={() => scrollTo("decoder-section")}
            className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-sky-600 to-blue-700 text-white font-semibold text-sm shadow-md shadow-sky-950/40 border border-sky-400/30 hover:brightness-110 transition-all"
          >
            {t.navDecoder}
          </button>
          <button
            onClick={() => scrollTo("samples-section")}
            className="px-3.5 py-1.5 rounded-lg text-slate-300 font-label-md text-label-md hover:bg-white/[0.08] hover:text-white transition-all"
          >
            {t.navSamples}
          </button>
          <button
            onClick={() => scrollTo("how-it-works-section")}
            className="px-3.5 py-1.5 rounded-lg text-slate-300 font-label-md text-label-md hover:bg-white/[0.08] hover:text-white transition-all"
          >
            {t.navHowItWorks}
          </button>
        </nav>

        {/* Controls: Language, Audio Readout, Font Size */}
        <div className="flex items-center gap-space-sm shrink-0">
          {/* Language Switcher */}
          <div className="inline-flex items-center bg-white/[0.05] border border-white/10 p-1 rounded-full text-slate-300 font-label-sm text-label-sm">
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`px-2.5 py-0.5 rounded-full transition-all ${
                lang === "en"
                  ? "bg-sky-500/20 border border-sky-400/40 text-cyan-300 shadow-sm font-semibold"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLang("bn")}
              className={`px-2.5 py-0.5 rounded-full transition-all ${
                lang === "bn"
                  ? "bg-sky-500/20 border border-sky-400/40 text-cyan-300 shadow-sm font-semibold"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              বাংলা
            </button>
            <button
              type="button"
              onClick={() => setLang("hi")}
              className={`px-2.5 py-0.5 rounded-full transition-all ${
                lang === "hi"
                  ? "bg-sky-500/20 border border-sky-400/40 text-cyan-300 shadow-sm font-semibold"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              हिन्दी
            </button>
          </div>

          {/* Listen Button */}
          <button
            type="button"
            onClick={onListenPage}
            aria-label="Listen to Page Audio Summary"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-slate-200 font-label-sm text-label-sm transition-colors cursor-pointer"
          >
            <span
              className="material-symbols-outlined text-[18px] text-sky-400"
              aria-hidden="true"
            >
              volume_up
            </span>
            <span className="hidden lg:inline">{t.listenPage}</span>
          </button>

          {/* Font Size Adjuster */}
          <div className="inline-flex items-center bg-white/[0.05] border border-white/10 rounded-xl p-0.5">
            <button
              type="button"
              onClick={() => setLargeFont(false)}
              aria-label="Standard font size"
              className={`px-2.5 py-1 rounded-lg font-label-sm text-label-sm transition-colors ${
                !largeFont
                  ? "text-cyan-300 font-bold bg-white/10"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {t.fontSizeStandard}
            </button>
            <button
              type="button"
              onClick={() => setLargeFont(true)}
              aria-label="Enlarge font size"
              className={`px-2.5 py-1 rounded-lg font-label-sm text-label-sm transition-colors ${
                largeFont
                  ? "text-cyan-300 font-bold bg-white/10"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {t.fontSizeLarge}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
