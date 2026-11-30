import React from "react";

export default function VerificationModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="bg-[#0c142e] border border-sky-400/30 rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-[0_20px_50px_rgba(0,0,0,0.7)] text-slate-100 relative">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5 text-cyan-300">
            <span
              className="material-symbols-outlined text-[24px]"
              aria-hidden="true"
            >
              verified_user
            </span>
            <h3 className="font-headline-sm text-headline-sm font-bold text-white">
              Notice Authenticity & Scam Checklist
            </h3>
          </div>
          <button
            onClick={onClose}
            aria-label="Close authenticity modal"
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
          >
            <span
              className="material-symbols-outlined text-[22px]"
              aria-hidden="true"
            >
              close
            </span>
          </button>
        </div>

        <div className="space-y-3 font-body-md text-sm text-slate-300">
          <p className="leading-relaxed">
            Protect yourself against fake notices and extortion scams. Check
            these golden rules before paying or responding:
          </p>

          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-400/20 space-y-1.5 text-rose-200">
            <span className="font-bold flex items-center gap-1.5 text-rose-300">
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                warning
              </span>
              Red Flags (Definite Scam):
            </span>
            <ul className="list-disc list-inside space-y-1 text-xs">
              <li>
                Demands payment to personal UPI (e.g. name@okaxis, phone number
                UPI)
              </li>
              <li>
                Threats of arrest within 24 hours or sending police to your home
              </li>
              <li>
                Asks for OTP, ATM PIN, Net Banking passwords, or WhatsApp reply
              </li>
              <li>
                Unofficial website links (e.g. .in.net, .top, .xyz, Bitly links)
              </li>
            </ul>
          </div>

          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-400/20 space-y-1.5 text-emerald-200">
            <span className="font-bold flex items-center gap-1.5 text-emerald-300">
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                check_circle
              </span>
              Genuine Government Channels:
            </span>
            <ul className="list-disc list-inside space-y-1 text-xs">
              <li>
                Income Tax: Verify notice DIN on{" "}
                <strong>eportal.incometax.gov.in</strong>
              </li>
              <li>
                Courts: Check CNR number on{" "}
                <strong>services.ecourts.gov.in</strong>
              </li>
              <li>
                Power / Water: Pay only on your state distribution board portal
                or bill kiosk
              </li>
              <li>
                Report Cyber Fraud: Call <strong>1930</strong> or visit{" "}
                <strong>cybercrime.gov.in</strong>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-label-md text-sm font-semibold transition-all shadow-md shadow-sky-600/30"
          >
            Got It, Thanks
          </button>
        </div>
      </div>
    </div>
  );
}
