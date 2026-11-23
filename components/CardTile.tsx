import { cardUrl } from "@/lib/validation";
import { formatEvolution } from "@/lib/stats";
import { RenameCardForm } from "@/components/RenameCardForm";
import { CopyLinkButton } from "@/components/CopyLinkButton";
import { ConfirmAction } from "@/components/ConfirmAction";

export type CardData = {
  id: string;
  code: string;
  name: string | null;
  status: "pending" | "active" | "disabled";
  store_id: string | null;
  created_at: string;
  activated_at: string | null;
};

const STATUS = {
  pending: { label: "En attente", className: "bg-subtle text-muted" },
  active: { label: "Active", className: "bg-lilas" },
  disabled: { label: "Désactivée", className: "bg-subtle text-muted" },
} as const;

const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Paris" }) : "—";

const smallButton = "rounded-full border border-border px-3 py-1.5 text-xs hover:bg-subtle";

// Fiche d'une carte : statut, scans sur 30 jours avec évolution, informations et actions.
export function CardTile({
  card,
  storeName,
  googleReviewUrl,
  scans30,
  evolution30,
}: {
  card: CardData;
  storeName: string;
  googleReviewUrl: string | null;
  scans30: number;
  evolution30: number | null;
}) {
  const status = STATUS[card.status];
  const isActive = card.status === "active";

  return (
    <article className="flex flex-col rounded-2xl border border-border bg-background p-5">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-lg font-bold">{card.name ?? "Sans nom"}</h3>
          <p className="text-xs text-muted">{storeName}</p>
        </div>
        <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${status.className}`}>{status.label}</span>
      </header>

      <div className="mt-5">
        <p className="text-4xl font-bold tabular-nums">{scans30}</p>
        <p className="text-xs text-muted">Scans sur 30 jours · {formatEvolution(evolution30)}</p>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
        <div>
          <dt className="text-muted">Identifiant</dt>
          <dd className="font-mono">{card.code}</dd>
        </div>
        <div>
          <dt className="text-muted">Type</dt>
          <dd>NFC + QR</dd>
        </div>
        <div>
          <dt className="text-muted">Créée le</dt>
          <dd>{formatDate(card.created_at)}</dd>
        </div>
        <div>
          <dt className="text-muted">Activée le</dt>
          <dd>{formatDate(card.activated_at)}</dd>
        </div>
      </dl>

      <div className="mt-5 flex flex-wrap gap-2">
        <CopyLinkButton url={cardUrl(card.code)} label="Copier le lien NFC" />
        <a href={`/tableau-de-bord/cartes/${card.id}/qr`} download className={smallButton}>
          QR code (PNG)
        </a>
        <a href={`/tableau-de-bord/cartes/${card.id}/qr?format=svg`} download className={smallButton}>
          QR code (SVG)
        </a>
        {/* Aperçu : ouvre directement la page Google, SANS passer par la carte (aucun faux scan compté). */}
        {googleReviewUrl && (
          <a href={googleReviewUrl} target="_blank" rel="noopener noreferrer" className={smallButton}>
            Voir la page Google ↗
          </a>
        )}
      </div>

      <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
        <RenameCardForm card={card} />

        {/* Confirmation obligatoire avant de désactiver : la carte cessera de rediriger vers Google. */}
        <ConfirmAction
          action="setCardStatus"
          fields={{ card_id: card.id, status: isActive ? "disabled" : "active" }}
          summary={isActive ? "Désactiver la carte" : "Réactiver la carte"}
          explanation={
            isActive
              ? "Les clients qui scanneront cette carte verront « carte indisponible » au lieu de Google."
              : "La carte redirigera de nouveau vers votre page Google."
          }
          confirmLabel={isActive ? "Confirmer la désactivation" : "Confirmer la réactivation"}
          danger={isActive}
        />
        <ConfirmAction
          action="detachCard"
          fields={{ card_id: card.id }}
          summary="Retirer la carte"
          explanation="Elle redeviendra « en attente » et pourra être réactivée avec son code. Les scans passés restent dans vos statistiques."
          confirmLabel="Confirmer le retrait"
          danger
        />
      </div>
    </article>
  );
}
