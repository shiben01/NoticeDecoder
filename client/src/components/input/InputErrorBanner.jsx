import React from "react";
import PropTypes from "prop-types";

/** @param {{ message: string, onDismiss: () => void }} props */
export default function InputErrorBanner({ message, onDismiss }) {
  return (
    <div
      role="alert"
      className="mb-4 p-3.5 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-200 flex items-center justify-between text-sm animate-fade-in"
    >
      <div className="flex items-center gap-2">
        <span className="material-symbols-outlined text-[20px] text-rose-400" aria-hidden="true">
          error
        </span>
        <span>{message}</span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss error"
        className="text-rose-300 hover:text-white min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer"
      >
        <svg
          width="18"
          height="18"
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
InputErrorBanner.propTypes = {
  message: PropTypes.string.isRequired,
  onDismiss: PropTypes.func.isRequired,
};
