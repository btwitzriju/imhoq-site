"use client";
import { useEffect, useState } from "react";

// Registers the CRM service worker (installability + offline shell only;
// authenticated CRM pages/data are never cached — see public/sw.js).
export function CrmServiceWorker() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
    }
  }, []);
  return null;
}

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

export function InstallAppHint() {
  const [evt, setEvt] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    const onPrompt = (e: Event) => { e.preventDefault(); setEvt(e as InstallEvent); };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    if (window.matchMedia("(display-mode: standalone)").matches) setInstalled(true);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);
  if (installed) return <p className="text-sm font-semibold text-(--crm-accent)">✓ imhoq CRM app is installed on this device.</p>;
  return (
    <div className="text-sm text-(--crm-dim)">
      <p>Open <b className="text-(--crm-ink)">imhoq.com/crm</b> on your phone and install it as an app:</p>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        <li><b className="text-(--crm-ink)">iPhone (Safari):</b> Share button → “Add to Home Screen”.</li>
        <li><b className="text-(--crm-ink)">Android (Chrome):</b> ⋮ menu → “Install app” / “Add to Home screen”.</li>
      </ul>
      {evt && (
        <button
          type="button"
          className="btn btn-primary mt-3"
          onClick={async () => { await evt.prompt(); const c = await evt.userChoice; if (c.outcome === "accepted") setInstalled(true); setEvt(null); }}
        >
          Install imhoq CRM app
        </button>
      )}
    </div>
  );
}
