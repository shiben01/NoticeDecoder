import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import IntroGate from "./components/IntroGate.jsx";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <IntroGate>
      <App />
    </IntroGate>
  </React.StrictMode>
);
