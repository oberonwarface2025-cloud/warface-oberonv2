import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Version indicator for debugging cache issues - INCREMENT THIS ON EACH DEPLOY
const BUILD_VERSION = "2024-12-30-v4";
console.log("[Oberon Project] Build:", BUILD_VERSION, "| Host:", window.location.hostname);

// Check for updates and force reload if needed
const checkForUpdates = async () => {
  try {
    // Force reload service worker
    if ("serviceWorker" in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      for (const registration of registrations) {
        await registration.update();
      }
    }
  } catch (e) {
    console.log("[SW] Update check failed:", e);
  }
};

// Clear PWA cache completely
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

// Detect environment
const isLovablePreview = window.location.hostname.includes("lovableproject.com") || 
                          window.location.hostname.includes("lovable.app");
const isVercel = window.location.hostname.includes("vercel.app") ||
                 window.location.hostname === "oberonproject.vercel.app";

// Redirect from old domains to new domain
if (window.location.hostname === "warface-oberonv2.lovable.app" || 
    window.location.hostname === "warface-oberonv2.vercel.app" ||
    window.location.hostname === "projectoberon.vercel.com.br") {
  window.location.replace("https://oberonproject.vercel.app" + window.location.pathname + window.location.search + window.location.hash);
} else if (isLovablePreview) {
  // Clear cache then render on Lovable preview
  clearPWACache().then(() => {
    createRoot(document.getElementById("root")!).render(<App />);
  });
} else {
  // Always render immediately, then clean up caches in background
  createRoot(document.getElementById("root")!).render(<App />);
  
  if (isVercel) {
    // Keep service worker/cache intact on production host to improve resilience on intermittent network
    checkForUpdates();
  }
}
