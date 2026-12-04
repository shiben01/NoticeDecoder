import React from "react";
import PropTypes from "prop-types";
import { getSyncTranslation } from "../utils/translationLoader.js";

/** @typedef {import("../types.js").NoticeLanguage} NoticeLanguage */
/** @typedef {import("../types.js").TranslationDict} TranslationDict */

/** @type {Array<{ id: NoticeLanguage, label: string }>} */
const LANG_OPTIONS = [
  { id: "en", label: "English" },
  { id: "bn", label: "বাংলা" },
  { id: "hi", label: "हिन्दी" },
];

/** @param {{ t: TranslationDict }} props */
function BrandIdentity({ t }) {
  return (
    <div className="flex items-center gap-space-sm shrink-0">
      <div className="p-1 rounded-xl bg-gradient-to-br from-sky-400/20 to-blue-600/30 border border-sky-400/30 shadow-[0_0_15px_rgba(56,189,248,0.2)] flex items-center justify-center">
        <img
          src="/logo.png"
          alt="Notice Decoder Logo"
          width="32"
          height="32"
          className="w-8 h-8 object-contain drop-shadow-[0_0_8px_rgba(34,211,238,0.5)]"
        />
      </div>
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        className="font-headline-sm text-headline-sm text-white font-bold tracking-tight hover:text-sky-400 transition-colors flex items-center gap-1.5 text-left"
      >
        {t.brandName}
      </button>
      <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/30 text-cyan-300 font-label-sm text-label-sm shadow-[0_0_12px_rgba(6,182,212,0.15)]">
        <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_8px_#22d3ee]" />
        {t.badge}
      </span>
    </div>
  );
}
BrandIdentity.propTypes = { t: PropTypes.object.isRequired };

/** @param {{ t: TranslationDict, onScrollTo: (id: string) => void }} props */
function NavLinks({ t, onScrollTo }) {
  return (
    <nav
      className="hidden xl:flex items-center gap-1.5 p-1 rounded-xl bg-white/[0.04] border border-white/10"
      id="nav-bar"
    >
      <button
        type="button"
        onClick={() => onScrollTo("decoder-section")}
        className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-sky-600 to-blue-700 text-white font-semibold text-sm shadow-md shadow-sky-950/40 border border-sky-400/30 hover:brightness-110 transition-all"
      >
        {t.navDecoder}
      </button>
      <button
        type="button"
        onClick={() => onScrollTo("samples-section")}
        className="px-3.5 py-1.5 rounded-lg text-slate-300 font-label-md text-label-md hover:bg-white/[0.08] hover:text-white transition-all"
      >
        {t.navSamples}
      </button>
      <button
        type="button"
        onClick={() => onScrollTo("how-it-works-section")}
        className="px-3.5 py-1.5 rounded-lg text-slate-300 font-label-md text-label-md hover:bg-white/[0.08] hover:text-white transition-all"
      >
        {t.navHowItWorks}
      </button>
    </nav>
  );
}
NavLinks.propTypes = {
  t: PropTypes.object.isRequired,
  onScrollTo: PropTypes.func.isRequired,
};

/** @param {{ largeFont: boolean, setLargeFont: (v: boolean) => void, t: TranslationDict }} props */
function FontSizeToggle({ largeFont, setLargeFont, t }) {
  return (
    <div className="inline-flex items-center bg-white/[0.05] border border-white/10 rounded-xl p-0.5">
      <button
        type="button"
        onClick={() => setLargeFont(false)}
        aria-label="Standard font size"
        className={`px-2.5 py-1 rounded-lg font-label-sm text-label-sm transition-colors ${!largeFont ? "text-cyan-300 font-bold bg-white/10" : "text-slate-400 hover:text-white"}`}
      >
        {t.fontSizeStandard}
      </button>
      <button
        type="button"
        onClick={() => setLargeFont(true)}
        aria-label="Enlarge font size"
        title={t.fontSizeLarge}
        className={`px-2.5 py-1 rounded-lg font-label-sm text-label-sm transition-colors inline-flex items-center justify-center ${largeFont ? "text-cyan-300 font-bold bg-white/10" : "text-slate-400 hover:text-white"}`}
      >
        <svg width="20" height="14" viewBox="0 0 24 16" fill="currentColor" aria-hidden="true">
          <path d="M5 4v3H2v2h3v3h2V9h3V7H7V4H5zm10.2-1L11 14h2.2l.8-2.3h4.2L19 14h2.3L17.1 3h-1.9zm-.6 7 1.5-4.3L17.6 10h-3z" />
        </svg>
      </button>
    </div>
  );
}
FontSizeToggle.propTypes = {
  largeFont: PropTypes.bool.isRequired,
  setLargeFont: PropTypes.func.isRequired,
  t: PropTypes.object.isRequired,
};

/**
 * @param {{ lang: NoticeLanguage, setLang: (l: NoticeLanguage) => void, largeFont: boolean, setLargeFont: (v: boolean) => void, onListenPage: () => void, t: TranslationDict }} props
 */
function HeaderControls({ lang, setLang, largeFont, setLargeFont, onListenPage, t }) {
  return (
    <div className="flex items-center gap-space-sm shrink-0">
      <div className="inline-flex items-center bg-white/[0.05] border border-white/10 p-1 rounded-full text-slate-300 font-label-sm text-label-sm">
        {LANG_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setLang(opt.id)}
            className={`px-2.5 py-0.5 rounded-full transition-all ${lang === opt.id ? "bg-sky-500/20 border border-sky-400/40 text-cyan-300 shadow-sm font-semibold" : "text-slate-400 hover:text-white"}`}
          >
            {opt.label}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={onListenPage}
        title="Listen to Page Audio Summary"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-slate-200 font-label-sm text-label-sm transition-colors cursor-pointer"
      >
        <span className="material-symbols-outlined text-[18px] text-sky-400" aria-hidden="true">
          volume_up
        </span>
        <span className="hidden lg:inline">{t.listenPage}</span>
        <span className="sr-only lg:hidden">{t.listenPage}</span>
        <span className="sr-only"> to Page Audio Summary</span>
      </button>
      <FontSizeToggle largeFont={largeFont} setLargeFont={setLargeFont} t={t} />
    </div>
  );
}
HeaderControls.propTypes = {
  lang: PropTypes.string.isRequired,
  setLang: PropTypes.func.isRequired,
  largeFont: PropTypes.bool.isRequired,
  setLargeFont: PropTypes.func.isRequired,
  onListenPage: PropTypes.func.isRequired,
  t: PropTypes.object.isRequired,
};

/**
 * @param {{ lang: NoticeLanguage, t?: TranslationDict, setLang: (l: NoticeLanguage) => void, largeFont: boolean, setLargeFont: (v: boolean) => void, onListenPage: () => void }} props
 */
export default function Header({ lang, t: propT, setLang, largeFont, setLargeFont, onListenPage }) {
  const t = propT || getSyncTranslation(lang);
  const scrollTo = (/** @type {string} */ id) =>
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  return (
    <header className="fixed top-0 left-0 right-0 w-full z-50 bg-[#090e24]/80 backdrop-blur-2xl border-b border-sky-500/15 shadow-[0_4px_30px_rgba(0,0,0,0.4)]">
      <div className="h-20 max-w-[80rem] mx-auto px-margin-mobile md:px-margin-tablet lg:px-margin flex items-center justify-between gap-space-md">
        <BrandIdentity t={t} />
        <NavLinks t={t} onScrollTo={scrollTo} />
        <HeaderControls
          lang={lang}
          setLang={setLang}
          largeFont={largeFont}
          setLargeFont={setLargeFont}
          onListenPage={onListenPage}
          t={t}
        />
      </div>
    </header>
  );
}
Header.propTypes = {
  lang: PropTypes.string.isRequired,
  t: PropTypes.object,
  setLang: PropTypes.func.isRequired,
  largeFont: PropTypes.bool.isRequired,
  setLargeFont: PropTypes.func.isRequired,
  onListenPage: PropTypes.func.isRequired,
};
