"use client";

import { useState } from "react";

// Copie le lien d'une carte dans le presse-papiers, avec confirmation visible.
export function CopyLinkButton({ url, label = "Copier le lien" }: { url: string; label?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "error">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setState("copied");
    } catch {
      setState("error");
    }
    setTimeout(() => setState("idle"), 2000);
  }

  return (
    <button type="button" onClick={copy} className="rounded-full border border-border px-3 py-1.5 text-xs hover:bg-subtle" aria-live="polite">
      {state === "copied" ? "✓ Copié" : state === "error" ? "Copie impossible" : label}
    </button>
  );
}
