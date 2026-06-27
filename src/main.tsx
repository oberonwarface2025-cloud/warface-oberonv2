import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "@fontsource/bebas-neue/400.css";
import "@fontsource/barlow/400.css";
import "@fontsource/barlow/500.css";
import "@fontsource/barlow/600.css";
import "@fontsource/barlow/700.css";
import "@fontsource/barlow/900.css";
import "./index.css";

// Version indicator for debugging cache issues - INCREMENT THIS ON EACH DEPLOY
const BUILD_VERSION = "2026-03-08-favicon-v20";
const CACHE_RESET_VERSION = "2026-03-08-favicon-v20";
const CACHE_RESET_KEY = "oberon_cache_reset_version";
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

// One-time cache reset to force favicon refresh
const forceOneTimeCacheReset = async () => {
  try {
    const lastReset = localStorage.getItem(CACHE_RESET_KEY);
    if (lastReset !== CACHE_RESET_VERSION) {
      await clearPWACache();
      localStorage.setItem(CACHE_RESET_KEY, CACHE_RESET_VERSION);
      console.log("[Cache] One-time reset executed:", CACHE_RESET_VERSION);
    }
  } catch (e) {
    console.log("[Cache] Reset failed:", e);
  }
};

// Always render the app - no JS redirects (use canonical tag for SEO instead)
createRoot(document.getElementById("root")!).render(<App />);
forceOneTimeCacheReset();
checkForUpdates();
