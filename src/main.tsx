import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Redirect from Lovable domain to Vercel domain
if (window.location.hostname === "warface-oberonv2.lovable.app") {
  window.location.replace("https://warface-oberonv2.vercel.app" + window.location.pathname + window.location.search + window.location.hash);
} else {
  createRoot(document.getElementById("root")!).render(<App />);
}
