import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Version indicator for debugging cache issues
console.log("[Warface Oberon] Build: 2024-12-30-v2 | Host:", window.location.hostname);

// Clear PWA cache on Lovable preview domains
const isLovablePreview = window.location.hostname.includes("lovableproject.com") || 
                          window.location.hostname.includes("lovable.app");

const clearPWACache = async () => {
  if ("serviceWorker" in navigator) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(registrations.map((r) => r.unregister()));
  }
  if ("caches" in window) {
    const cacheNames = await caches.keys();
    await Promise.all(cacheNames.map((name) => caches.delete(name)));
  }
};

// Redirect from Lovable domain to Vercel domain
if (window.location.hostname === "warface-oberonv2.lovable.app") {
  window.location.replace("https://warface-oberonv2.vercel.app" + window.location.pathname + window.location.search + window.location.hash);
} else if (isLovablePreview) {
  // Clear cache then render on Lovable preview (lovableproject.com)
  clearPWACache().then(() => {
    createRoot(document.getElementById("root")!).render(<App />);
  });
} else {
  createRoot(document.getElementById("root")!).render(<App />);
}
