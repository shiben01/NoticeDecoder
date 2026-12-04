import React from "react";

const MAP_GRID_LINES = [
  { x1: 0, y1: 180, x2: 1440, y2: 180 },
  { x1: 0, y1: 360, x2: 1440, y2: 360 },
  { x1: 0, y1: 540, x2: 1440, y2: 540 },
  { x1: 0, y1: 720, x2: 1440, y2: 720 },
  { x1: 240, y1: 0, x2: 240, y2: 900 },
  { x1: 480, y1: 0, x2: 480, y2: 900 },
  { x1: 720, y1: 0, x2: 720, y2: 900 },
  { x1: 960, y1: 0, x2: 960, y2: 900 },
  { x1: 1200, y1: 0, x2: 1200, y2: 900 },
];

const MAP_SILHOUETTES = [
  {
    d: "M220,160 Q260,140 310,170 T390,220 T360,280 T290,300 T210,250 Z",
    opacity: "0.28",
  },
  {
    d: "M310,340 Q350,370 330,460 T300,560 T250,500 T260,390 Z",
    opacity: "0.24",
  },
  {
    d: "M680,140 Q750,110 820,130 T910,180 T860,250 T760,240 T680,180 Z",
    opacity: "0.32",
  },
  {
    d: "M700,260 Q760,270 780,360 T730,460 T660,380 T670,300 Z",
    opacity: "0.25",
  },
  {
    d: "M920,170 Q1050,150 1180,210 T1240,320 T1100,340 T960,270 Z",
    opacity: "0.3",
  },
  { d: "M980,280 Q1050,270 1060,330 T1010,380 T950,330 Z", opacity: "0.35" },
  { d: "M1120,440 Q1220,430 1250,510 T1160,560 T1090,490 Z", opacity: "0.25" },
];

/**
 * Renders the decorative civic grid and translucent map ambient background layer.
 */
export default function BackgroundDecor() {
  return (
    <div
      className="absolute inset-0 pointer-events-none overflow-hidden no-print"
      aria-hidden="true"
    >
      <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[70rem] h-[36rem] bg-gradient-to-b from-sky-500/15 via-blue-600/10 to-transparent rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-[28rem] -left-48 w-[38rem] h-[38rem] bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-[48rem] -right-36 w-[44rem] h-[44rem] bg-indigo-600/15 rounded-full blur-3xl pointer-events-none" />
      <svg
        className="w-full h-full absolute inset-0 opacity-[0.22]"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="mapGlow" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.9" />
            <stop offset="50%" stopColor="#0ea5e9" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0.3" />
          </linearGradient>
        </defs>
        <g stroke="rgba(56,189,248,0.12)" strokeWidth="0.8" strokeDasharray="3,4">
          {MAP_GRID_LINES.map((line, i) => (
            <line key={i} {...line} />
          ))}
        </g>
        <g fill="#38bdf8" opacity="0.75">
          {MAP_SILHOUETTES.map((shape, i) => (
            <path key={i} d={shape.d} fill="url(#mapGlow)" opacity={shape.opacity} />
          ))}
        </g>
      </svg>
    </div>
  );
}

BackgroundDecor.propTypes = {};
