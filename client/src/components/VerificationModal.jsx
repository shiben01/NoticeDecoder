import React, { useEffect, useRef } from "react";
import PropTypes from "prop-types";

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * @param {KeyboardEvent} event
 * @param {HTMLElement | null} dialogEl
 */
function handleFocusTrapTab(event, dialogEl) {
  if (event.key !== "Tab" || !dialogEl) return;
  const focusable = /** @type {HTMLElement[]} */ (
    Array.from(dialogEl.querySelectorAll(FOCUSABLE_SELECTOR))
  );
  if (focusable.length === 0) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

/**
 * @param {boolean} isOpen
 * @param {() => void} onClose
 * @param {import("react").MutableRefObject<HTMLDivElement | null>} dialogRef
 * @param {import("react").MutableRefObject<HTMLButtonElement | null>} closeButtonRef
 */
function useModalFocusTrap(isOpen, onClose, dialogRef, closeButtonRef) {
  /** @type {import("react").MutableRefObject<Element | null>} */
  const previousFocusRef = useRef(null);
  useEffect(() => {
    if (!isOpen) return undefined;
    previousFocusRef.current = document.activeElement;
    closeButtonRef.current?.focus();
    const onKeyDown = (/** @type {KeyboardEvent} */ event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      handleFocusTrapTab(event, dialogRef.current);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      const prev = /** @type {HTMLElement | null} */ (previousFocusRef.current);
      if (typeof prev?.focus === "function") prev.focus();
    };
  }, [closeButtonRef, dialogRef, isOpen, onClose]);
}

function ModalGuidanceSections() {
  return (
    <div className="space-y-3 font-body-md text-sm text-slate-300">
      <p className="leading-relaxed">
        Protect yourself against fake notices and extortion scams. Check these golden rules before
        paying or responding:
      </p>
      <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-400/20 space-y-1.5 text-rose-200">
        <span className="font-bold flex items-center gap-1.5 text-rose-300">
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            warning
          </span>
          Red Flags (Definite Scam):
        </span>
        <ul className="list-disc list-inside space-y-1 text-xs">
          <li>Demands payment to personal UPI (e.g. name@okaxis, phone number UPI)</li>
          <li>Threats of arrest within 24 hours or sending police to your home</li>
          <li>Asks for OTP, ATM PIN, Net Banking passwords, or WhatsApp reply</li>
          <li>Unofficial website links (e.g. .in.net, .top, .xyz, Bitly links)</li>
        </ul>
      </div>
      <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-400/20 space-y-1.5 text-emerald-200">
        <span className="font-bold flex items-center gap-1.5 text-emerald-300">
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            check_circle
          </span>
          Genuine Government Channels:
        </span>
        <ul className="list-disc list-inside space-y-1 text-xs">
          <li>
            Income Tax: Verify notice DIN on <strong>eportal.incometax.gov.in</strong>
          </li>
          <li>
            Courts: Check CNR number on <strong>services.ecourts.gov.in</strong>
          </li>
          <li>Power / Water: Pay only on your state distribution board portal or bill kiosk</li>
          <li>
            Report Cyber Fraud: Call <strong>1930</strong> or visit{" "}
            <strong>cybercrime.gov.in</strong>
          </li>
        </ul>
      </div>
    </div>
  );
}

/** @param {{ closeButtonRef: import("react").MutableRefObject<HTMLButtonElement | null>, onClose: () => void }} props */
function VerificationModalHeader({ closeButtonRef, onClose }) {
  return (
    <div className="flex items-center justify-between border-b border-white/10 pb-3">
      <div className="flex items-center gap-2.5 text-cyan-300">
        <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
          verified_user
        </span>
        <h2
          id="verification-modal-title"
          className="font-headline-sm text-headline-sm font-bold text-white"
        >
          Notice Authenticity &amp; Scam Checklist
        </h2>
      </div>
      <button
        ref={closeButtonRef}
        type="button"
        onClick={onClose}
        aria-label="Close authenticity modal"
        className="text-slate-400 hover:text-white min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-white/10 transition-colors"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M18 6L6 18M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}
VerificationModalHeader.propTypes = {
  closeButtonRef: PropTypes.object.isRequired,
  onClose: PropTypes.func.isRequired,
};

/** @param {{ isOpen: boolean, onClose: () => void }} props */
export default function VerificationModal({ isOpen, onClose }) {
  /** @type {import("react").MutableRefObject<HTMLDivElement | null>} */
  const dialogRef = useRef(null);
  /** @type {import("react").MutableRefObject<HTMLButtonElement | null>} */
  const closeButtonRef = useRef(null);
  useModalFocusTrap(isOpen, onClose, dialogRef, closeButtonRef);
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="verification-modal-title"
        className="bg-[#0c142e] border border-sky-400/30 rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-[0_20px_50px_rgba(0,0,0,0.7)] text-slate-100 relative"
      >
        <VerificationModalHeader closeButtonRef={closeButtonRef} onClose={onClose} />
        <ModalGuidanceSections />
        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-sky-700 hover:bg-sky-600 text-white font-label-md text-sm font-semibold transition-all shadow-md shadow-sky-700/30"
          >
            Got It, Thanks
          </button>
        </div>
      </div>
    </div>
  );
}
VerificationModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
};
