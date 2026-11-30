"use client";

// Export PDF des statistiques : ouvre l'impression du navigateur (« Enregistrer en PDF »). Menu et en-tête masqués à l'impression.
export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="rounded-full border border-border px-4 py-2 text-sm hover:bg-subtle print:hidden">
      Exporter en PDF
    </button>
  );
}
