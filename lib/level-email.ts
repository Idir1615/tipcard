import { levelFor, type LevelInfo } from "@/lib/engagement";

// Email « nouveau niveau atteint » (tâche quotidienne). Le niveau est calculé sur les SCANS, jamais sur les avis.
// Pas de mémoire en base : on compare le total de scans au début d'hier et au début d'aujourd'hui (minuit UTC).
// Fenêtres fixes : chaque palier n'est annoncé qu'une fois, même si la tâche tourne en retard ou deux fois.

export function levelWindow(now: Date): { previousStart: Date; start: Date } {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  return { previousStart: new Date(start.getTime() - 24 * 60 * 60 * 1000), start };
}

// Niveau atteint hier (null si aucun palier franchi). Plusieurs paliers d'un coup : on annonce le plus haut.
export function levelCrossed(scansBefore: number, scansAfter: number): LevelInfo | null {
  const before = levelFor(scansBefore);
  const after = levelFor(scansAfter);
  return after.level > before.level ? after : null;
}

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function buildLevelEmail(input: { scopeName: string; info: LevelInfo; siteUrl: string }) {
  const { scopeName, info, siteUrl } = input;
  const scope = escapeHtml(scopeName);
  const subject = `${scopeName} passe au niveau ${info.level} « ${info.name} » ! — Insidy NFC`;
  const scans = info.scans.toLocaleString("fr-FR");
  const next = info.next
    ? `Prochain palier : niveau ${info.next.level} « ${info.next.name} » à ${info.next.min.toLocaleString("fr-FR")} scans (encore ${info.remaining.toLocaleString("fr-FR")}).`
    : "C'est le niveau maximum. Bravo à toute l'équipe !";
  const html = `<!doctype html><html lang="fr"><body style="margin:0;padding:0;background:#f6f1eb;font-family:Arial,Helvetica,sans-serif;color:#1a1814;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f1eb;padding:32px 16px;"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #d8d2c8;border-radius:16px;">
<tr><td style="padding:32px 32px 8px;font-family:Georgia,serif;font-size:22px;">Insidy <em style="color:#e07a3a;">NFC</em></td></tr>
<tr><td style="padding:16px 32px 0;font-family:Georgia,serif;font-size:26px;line-height:1.2;">Nouveau niveau : <em style="color:#e07a3a;">${info.name}</em></td></tr>
<tr><td style="padding:8px 32px 0;font-size:14px;color:#7a746b;">${scope}</td></tr>
<tr><td style="padding:24px 32px 0;"><span style="font-size:44px;font-weight:bold;">Niveau ${info.level}</span><br><span style="font-size:15px;">Vos cartes ont été scannées <strong>${scans} fois</strong>.</span></td></tr>
<tr><td style="padding:16px 32px 0;font-size:15px;line-height:1.7;">${escapeHtml(next)}</td></tr>
<tr><td style="padding:16px 32px 0;font-size:15px;line-height:1.7;">Pour continuer : présentez la carte au moment de l'addition, et répondez à vos avis Google depuis votre espace.</td></tr>
<tr><td style="padding:24px 32px;"><a href="${siteUrl}/tableau-de-bord/statistiques" style="display:inline-block;background:#1a1814;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;padding:14px 28px;border-radius:999px;">Voir mon niveau</a></td></tr>
<tr><td style="padding:16px 32px 32px;border-top:1px solid #d8d2c8;font-size:12px;color:#7a746b;">Le niveau est calculé sur les scans de vos cartes : un scan n'est pas un avis. Désactivez ces emails dans Paramètres de votre espace.</td></tr>
</table></td></tr></table></body></html>`;
  const text = [
    `${scopeName} passe au niveau ${info.level} « ${info.name} » !`,
    `Vos cartes ont été scannées ${scans} fois.`,
    next,
    "Pour continuer : présentez la carte au moment de l'addition, et répondez à vos avis Google depuis votre espace.",
    `Voir mon niveau : ${siteUrl}/tableau-de-bord/statistiques`,
    "Un scan n'est pas un avis. Désactivez ces emails dans Paramètres.",
  ].join("\n");
  return { subject, html, text };
}
