import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { getTheme, setTheme } from "./lib/storage";
import "./styles/index.css";

setTheme(getTheme());

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
