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
const PRIMARY_DOMAIN = "oberonproject.com.br";
const currentHost = window.location.hostname;

const isLocalhost = currentHost === "localhost" || currentHost === "127.0.0.1";
const isLovablePreview = currentHost.includes("id-preview--") || currentHost.includes("lovableproject.com");
const isPrimaryDomain = currentHost === PRIMARY_DOMAIN || currentHost === `www.${PRIMARY_DOMAIN}`;

// Force all non-primary production hosts to canonical domain
const shouldRedirectToPrimary = !isPrimaryDomain && !isLocalhost && !isLovablePreview;

if (shouldRedirectToPrimary) {
  window.location.replace(`https://${PRIMARY_DOMAIN}${window.location.pathname}${window.location.search}${window.location.hash}`);
} else {
  // Always render immediately, then clean up caches in background
  createRoot(document.getElementById("root")!).render(<App />);
  checkForUpdates();
}
