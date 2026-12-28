// Étoiles d'une note sur 5 (arrondie), pour les avis Google.
export function Stars({ value }: { value: number }) {
  const full = Math.round(value);
  return (
    <span aria-label={`${value.toLocaleString("fr-FR")} sur 5`} className="text-accent">
      {"★".repeat(full)}
      <span className="text-border">{"★".repeat(5 - full)}</span>
    </span>
  );
}
