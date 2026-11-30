import React from "react";
import { TRANSLATIONS } from "../translations";

export default function Footer({ lang }) {
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;

  return (
    <footer className="w-full bg-[#050814] border-t border-sky-500/20 relative z-10 no-print">
      <div className="max-w-[80rem] mx-auto px-margin-mobile md:px-margin-tablet lg:px-margin py-space-xl">
        {/* Zero-Storage Assurance Banner */}
        <div className="p-space-lg rounded-2xl bg-[#0a1026]/90 border border-sky-400/20 mb-space-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-space-md shadow-[0_4px_25px_rgba(0,0,0,0.3)]">
          <div className="flex items-start gap-space-sm">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-600/30 border border-emerald-400/30 flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(16,185,129,0.2)]">
              <span
                className="material-symbols-outlined text-emerald-300 text-[24px]"
                aria-hidden="true"
              >
                shield_lock
              </span>
            </div>
            <div>
              <p className="font-label-lg text-label-lg text-white font-semibold">
                {t.privacyTitle || "Privacy & Notice Processing"}
              </p>
              <p className="font-body-md text-body-md text-slate-300 mt-0.5">
                {t.privacyNotice}
              </p>
            </div>
          </div>
          <div className="shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.05] border border-white/10 font-label-sm text-label-sm text-cyan-200">
              <span
                className="material-symbols-outlined text-emerald-400 text-[16px]"
                aria-hidden="true"
              >
                verified
              </span>
              {t.freeToUse || "Free to use"}
            </span>
          </div>
        </div>

        {/* 4 Column Directory */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-space-lg pb-space-lg">
          <div className="space-y-space-sm">
            <div className="flex items-center gap-2">
              <img
                src="/logo.png"
                alt="Notice Decoder Logo"
                className="w-6 h-6 object-contain"
              />
              <p className="font-label-lg text-label-lg text-white font-semibold">
                Notice Decoder
              </p>
            </div>
            <p className="font-body-md text-body-md text-slate-400 leading-relaxed">
              High-trust digital public framework empowering Indian citizens to
              decipher, verify, and resolve statutory notices with total
              institutional clarity.
            </p>
          </div>

          <div className="space-y-space-sm">
            <p className="font-label-lg text-label-lg text-white font-semibold">
              Verified Portals
            </p>
            <ul className="space-y-2 font-body-md text-body-md text-slate-400">
              <li>
                <a
                  className="hover:text-cyan-300 transition-colors flex items-center gap-1"
                  href="https://services.ecourts.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span
                    className="material-symbols-outlined text-[16px] text-sky-400"
                    aria-hidden="true"
                  >
                    open_in_new
                  </span>
                  National Judicial Data Grid
                </a>
              </li>
              <li>
                <a
                  className="hover:text-cyan-300 transition-colors flex items-center gap-1"
                  href="https://eportal.incometax.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span
                    className="material-symbols-outlined text-[16px] text-sky-400"
                    aria-hidden="true"
                  >
                    open_in_new
                  </span>
                  Income Tax e-Filing Portal
                </a>
              </li>
              <li>
                <a
                  className="hover:text-cyan-300 transition-colors flex items-center gap-1"
                  href="https://cybercrime.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span
                    className="material-symbols-outlined text-[16px] text-sky-400"
                    aria-hidden="true"
                  >
                    open_in_new
                  </span>
                  National Cyber Crime Portal (1930)
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-space-sm">
            <p className="font-label-lg text-label-lg text-white font-semibold">
              Accessibility &amp; Standards
            </p>
            <ul className="space-y-2 font-body-md text-body-md text-slate-400">
              <li>
                <span className="text-slate-300 font-medium">
                  WCAG 2.1 AA Compliant
                </span>
              </li>
              <li>
                <span className="text-slate-300 font-medium">
                  Screen-Reader &amp; TTS Ready
                </span>
              </li>
              <li>
                <span className="text-slate-300 font-medium">
                  In-Memory Volatile Processing
                </span>
              </li>
            </ul>
          </div>

          <div className="space-y-space-sm">
            <p className="font-label-lg text-label-lg text-white font-semibold">
              Free Legal Aid
            </p>
            <p className="font-body-md text-body-md text-slate-400">
              Under the Legal Services Authorities Act, eligible citizens can
              get free legal assistance from NALSA:
            </p>
            <a
              href="https://nalsa.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-headline-sm text-headline-sm text-cyan-300 font-bold tracking-tight drop-shadow-[0_0_10px_rgba(34,211,238,0.3)] hover:text-white transition-colors"
            >
              nalsa.gov.in
              <span
                className="material-symbols-outlined text-[20px]"
                aria-hidden="true"
              >
                north_east
              </span>
            </a>
            <p className="font-label-sm text-label-sm text-slate-400">
              National Legal Services Authority (India)
            </p>
          </div>
        </div>

        {/* Footer Bottom Bar */}
        <div className="pt-space-md mt-space-md border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-space-sm font-label-sm text-label-sm text-slate-400">
          <p>
            © 2026 Notice Decoder AI Citizen Bridge. Non-partisan civic public
            infrastructure.
          </p>
          <div className="flex items-center gap-space-md">
            <span>Zero-Storage Architecture</span>
            <span>•</span>
            <span>Made for Indian Citizens</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
