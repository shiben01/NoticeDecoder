import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import IntroGate from "./components/IntroGate.jsx";
import "./index.css";

const GOOGLE_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0&display=swap";

if (
  typeof document !== "undefined" &&
  !document.querySelector(`link[href="${GOOGLE_FONTS_HREF}"][rel="stylesheet"]`)
) {
  const fontLink = document.createElement("link");
  fontLink.rel = "stylesheet";
  fontLink.href = GOOGLE_FONTS_HREF;
  document.head.appendChild(fontLink);
}

const rootEl = document.getElementById("root");
if (rootEl) {
  ReactDOM.createRoot(rootEl).render(
    <React.StrictMode>
      <IntroGate>
        <App />
      </IntroGate>
    </React.StrictMode>
  );
}
