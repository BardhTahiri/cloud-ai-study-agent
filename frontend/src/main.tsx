import React from "react";
import ReactDOM from "react-dom/client";

import App from "./app/App";
import "./styles/fonts.css";
import "./styles/global.css";
import "./styles/portal.css";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

import "./features/study/workspace.css";

import "./features/marketing/landing-experience.css";
