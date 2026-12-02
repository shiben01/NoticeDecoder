import React from "react";
import PropTypes from "prop-types";

/**
 * Primary interactive CTA pill button used to trigger notice decoding.
 *
 * @param {{ label: string, color?: string, hasHighlight?: boolean, disabled?: boolean, loading?: boolean, onClick?: () => void }} props
 */
export function CartoonButton({
  label,
  color = "bg-sky-400",
  hasHighlight = true,
  disabled = false,
  loading = false,
  onClick,
}) {
  const isOff = disabled || loading;

  const handleClick = () => {
    if (isOff) return;
    onClick?.();
  };

  return (
    <div
      className={`w-full sm:w-auto text-center inline-block ${isOff ? "cursor-not-allowed" : "cursor-pointer"}`}
    >
      <button
        type="button"
        id="decode-btn"
        disabled={isOff}
        aria-busy={loading}
        onClick={handleClick}
        className={`relative h-14 px-8 text-2xl rounded-full font-bold text-slate-900 border-2 border-slate-900 transition-all duration-150 overflow-hidden group w-full sm:w-auto
        ${color} hover:shadow-[0_5px_0_0_#075985] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white
        ${isOff ? "opacity-60 pointer-events-none" : "hover:-translate-y-1 active:translate-y-0 active:shadow-none"}`}
      >
        <span className="relative z-10 whitespace-nowrap">{label}</span>
        {hasHighlight && !isOff && (
          <div className="absolute top-1/2 left-[-100%] w-16 h-24 bg-white/50 -translate-y-1/2 rotate-12 transition-all duration-500 ease-in-out group-hover:left-[200%]"></div>
        )}
      </button>
    </div>
  );
}

CartoonButton.propTypes = {
  label: PropTypes.string.isRequired,
  color: PropTypes.string,
  hasHighlight: PropTypes.bool,
  disabled: PropTypes.bool,
  loading: PropTypes.bool,
  onClick: PropTypes.func,
};
