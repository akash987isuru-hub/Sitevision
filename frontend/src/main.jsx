import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import App from "./App.jsx";

const legacyBusinessCacheKeys = [
  "sitevision_company_project_supervisor_assignments",
  "sitevision_company_site_visit_supervisor_assignments",
];

legacyBusinessCacheKeys.forEach((key) => localStorage.removeItem(key));

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
