import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import IntroGate from "./components/IntroGate.jsx";
import "./index.css";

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
