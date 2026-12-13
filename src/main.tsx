import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { App } from "@/App";
import { brand } from "@/brands";
import { applyInitialTheme } from "@/hooks/use-theme";
import "@/styles/index.css";

document.documentElement.dataset.brand = brand.id;
document.title = brand.consoleName;
applyInitialTheme();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
