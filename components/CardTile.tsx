import { cardUrl } from "@/lib/validation";
import { formatEvolution } from "@/lib/stats";
import { RenameCardForm } from "@/components/RenameCardForm";
import { CopyLinkButton } from "@/components/CopyLinkButton";
import { ConfirmAction } from "@/components/ConfirmAction";
import { CardDestinationForm } from "@/components/DomainForms";
import { AssignCardForm } from "@/components/AssignCardForm";

export type CardData = {
  id: string;
  code: string;
  name: string | null;
  status: "pending" | "active" | "disabled";
  store_id: string | null;
  created_at: string;
  activated_at: string | null;
  destination_type: "google_review" | "website";
  destination_url: string | null;
  assigned_user_id?: string | null;
  short_code?: string; // migration 0019
  number?: number | null; // migration 0021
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
  approvedDomains,
  readOnly = false,
  collaborators = [],
  assigneeEmail = null,
}: {
  card: CardData;
  storeName: string;
  googleReviewUrl: string | null;
  scans30: number;
  evolution30: number | null;
  approvedDomains: string[];
  readOnly?: boolean; // collaborateur : consultation seulement
  collaborators?: { user_id: string; email: string }[]; // collaborateurs de la boutique de la carte
  assigneeEmail?: string | null;
}) {
  const status = STATUS[card.status];
  const isActive = card.status === "active";
  const isWebsite = card.destination_type === "website";
  // Aperçu : ouvre directement la destination, SANS passer par la carte (aucun faux scan compté).
  const previewUrl = isWebsite ? card.destination_url : googleReviewUrl;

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

      {/* Où la carte envoie le client */}
      <p className="mt-5 rounded-lg bg-subtle px-3 py-2 text-xs">
        <span className="text-muted">Destination : </span>
        {isWebsite ? <span className="break-all">Site · {card.destination_url}</span> : "Avis Google de la boutique"}
      </p>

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
          <dt className="text-muted">Reliée le</dt>
          <dd>{formatDate(card.activated_at)}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-muted">Collaborateur</dt>
          <dd className="truncate">{assigneeEmail ?? "Carte de la boutique (non attribuée)"}</dd>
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
        <details className="w-full text-xs">
          <summary className="cursor-pointer text-muted hover:text-foreground">QR code avec votre logo</summary>
          <form action={`/tableau-de-bord/cartes/${card.id}/qr`} method="post" encType="multipart/form-data" className="mt-2 flex flex-wrap items-center gap-2">
            <input type="file" name="logo" accept="image/png,image/jpeg" required aria-label="Logo (PNG ou JPEG, 1 Mo max)" className="max-w-full text-xs" />
            <select name="format" aria-label="Format" className="rounded-full border border-border bg-background px-2 py-1">
              <option value="png">PNG</option>
              <option value="svg">SVG</option>
            </select>
            <button type="submit" className={smallButton}>Télécharger</button>
          </form>
          <p className="mt-1 text-muted">PNG ou JPEG, 1 Mo maximum. Le logo n&apos;est pas conservé.</p>
        </details>
        {previewUrl && (
          <a href={previewUrl} target="_blank" rel="noopener noreferrer" className={smallButton}>
            {isWebsite ? "Voir la page du site ↗" : "Voir la page Google ↗"}
          </a>
        )}
      </div>

      {/* Actions : admin et responsable uniquement (le collaborateur consulte). La base applique la même règle. */}
      {!readOnly && (
      <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
        <AssignCardForm cardId={card.id} currentUserId={card.assigned_user_id ?? null} collaborators={collaborators} />
        <RenameCardForm card={card} />
        <CardDestinationForm cardId={card.id} currentType={card.destination_type} currentUrl={card.destination_url} approvedDomains={approvedDomains} />

        {/* Confirmation obligatoire avant de désactiver : la carte cessera de rediriger. */}
        <ConfirmAction
          action="setCardStatus"
          fields={{ card_id: card.id, status: isActive ? "disabled" : "active" }}
          summary={isActive ? "Désactiver la carte" : "Réactiver la carte"}
          explanation={
            isActive
              ? "Les clients qui scanneront cette carte verront « carte indisponible » au lieu de sa destination."
              : "La carte redirigera de nouveau vers sa destination."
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
      )}
    </article>
  );
}
