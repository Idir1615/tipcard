// Rapport mensuel : calculs et contenu de l'email (fonctions pures, testées).
// Règle : un scan n'est jamais un avis. Le rapport parle de scans et de redirections, pas d'avis.

export type ReportScan = { card_id: string; store_id: string | null; source: "nfc" | "qr"; redirected: boolean; created_at: string };

const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

// Mois écoulé et mois d'avant (bornes en UTC, à 1 h près du fuseau de Paris : acceptable pour un bilan mensuel).
export function reportMonths(now: Date) {
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth();
  const start = new Date(Date.UTC(y, m - 1, 1));
  const end = new Date(Date.UTC(y, m, 1));
  const previousStart = new Date(Date.UTC(y, m - 2, 1));
  return { start, end, previousStart, label: `${MONTHS[start.getUTCMonth()]} ${start.getUTCFullYear()}` };
}

export type ReportData = {
  total: number;
  previousTotal: number;
  redirected: number;
  nfc: number;
  qr: number;
  topCards: { name: string; scans: number }[];
  // Cartes actives sans aucun scan dans le mois : peut-être perdues, cachées ou mal placées.
  inactiveCards: string[];
};

export function summarize(
  scans: ReportScan[],
  months: ReturnType<typeof reportMonths>,
  cardNames: Map<string, string>,
  activeCards: { id: string; name: string }[] = [],
): ReportData {
  const inMonth = scans.filter((s) => Date.parse(s.created_at) >= months.start.getTime() && Date.parse(s.created_at) < months.end.getTime());
  const previous = scans.filter((s) => Date.parse(s.created_at) >= months.previousStart.getTime() && Date.parse(s.created_at) < months.start.getTime());
  const perCard = new Map<string, number>();
  inMonth.forEach((s) => perCard.set(s.card_id, (perCard.get(s.card_id) ?? 0) + 1));
  return {
    total: inMonth.length,
    previousTotal: previous.length,
    redirected: inMonth.filter((s) => s.redirected).length,
    nfc: inMonth.filter((s) => s.source === "nfc").length,
    qr: inMonth.filter((s) => s.source === "qr").length,
    topCards: [...perCard.entries()]
      .map(([id, n]) => ({ name: cardNames.get(id) ?? "Carte retirée", scans: n }))
      .sort((a, b) => b.scans - a.scans)
      .slice(0, 3),
    inactiveCards: activeCards.filter((c) => !perCard.has(c.id)).map((c) => c.name).sort((a, b) => a.localeCompare(b, "fr")),
  };
}

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function evolutionText(data: ReportData): string {
  if (data.previousTotal === 0) return data.total > 0 ? "Premier mois avec des scans." : "";
  const pct = Math.round(((data.total - data.previousTotal) / data.previousTotal) * 100);
  return `${pct >= 0 ? "+" : ""}${pct} % par rapport au mois précédent (${data.previousTotal}).`;
}

export function buildReportEmail(input: { scopeName: string; monthLabel: string; data: ReportData; siteUrl: string }) {
  const { scopeName, monthLabel, data, siteUrl } = input;
  const scope = escapeHtml(scopeName);
  const subject = `Votre bilan de ${monthLabel} : ${data.total} scan${data.total > 1 ? "s" : ""} — Insidy NFC`;
  const evo = evolutionText(data);
  const inactive = data.inactiveCards.slice(0, 10).map((n) => `<li>${escapeHtml(n)}</li>`).join("");
  const inactiveMore = data.inactiveCards.length > 10 ? `<li>et ${data.inactiveCards.length - 10} autre(s)</li>` : "";
  const top = data.topCards.map((c) => `<li>${escapeHtml(c.name)} : <strong>${c.scans}</strong></li>`).join("");
  const html = `<!doctype html><html lang="fr"><body style="margin:0;padding:0;background:#f6f1eb;font-family:Arial,Helvetica,sans-serif;color:#1a1814;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f1eb;padding:32px 16px;"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #d8d2c8;border-radius:16px;">
<tr><td style="padding:32px 32px 8px;font-family:Georgia,serif;font-size:22px;">Insidy <em style="color:#e07a3a;">NFC</em></td></tr>
<tr><td style="padding:16px 32px 0;font-family:Georgia,serif;font-size:26px;line-height:1.2;">Votre bilan de <em style="color:#e07a3a;">${monthLabel}</em></td></tr>
<tr><td style="padding:8px 32px 0;font-size:14px;color:#7a746b;">${scope}</td></tr>
<tr><td style="padding:24px 32px 0;"><span style="font-size:44px;font-weight:bold;">${data.total}</span> <span style="font-size:15px;">scans de vos cartes</span><br><span style="font-size:13px;color:#7a746b;">${evo}</span></td></tr>
<tr><td style="padding:16px 32px 0;font-size:15px;line-height:1.7;">${data.redirected} redirections vers votre page d'avis Google ou votre site<br>${data.nfc} scans NFC · ${data.qr} scans QR</td></tr>
${top ? `<tr><td style="padding:16px 32px 0;font-size:15px;line-height:1.7;"><strong>Cartes les plus utilisées</strong><ul style="margin:4px 0 0;padding-left:20px;">${top}</ul></td></tr>` : ""}
${inactive ? `<tr><td style="padding:16px 32px 0;font-size:15px;line-height:1.7;"><strong>À vérifier : aucun scan ce mois-ci</strong><ul style="margin:4px 0 0;padding-left:20px;">${inactive}${inactiveMore}</ul><span style="font-size:13px;color:#7a746b;">Ces cartes sont peut-être perdues, cachées ou mal placées.</span></td></tr>` : ""}
<tr><td style="padding:24px 32px;"><a href="${siteUrl}/tableau-de-bord/statistiques" style="display:inline-block;background:#1a1814;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;padding:14px 28px;border-radius:999px;">Voir mes statistiques</a></td></tr>
<tr><td style="padding:16px 32px 32px;border-top:1px solid #d8d2c8;font-size:12px;color:#7a746b;">Un scan est l'ouverture d'une carte par un téléphone : ce n'est pas un avis. Vous recevez ce bilan chaque mois ; désactivez-le dans Paramètres de votre espace.</td></tr>
</table></td></tr></table></body></html>`;
  const text = [
    `Votre bilan de ${monthLabel} — ${scopeName}`,
    `${data.total} scans de vos cartes. ${evo}`,
    `${data.redirected} redirections · ${data.nfc} NFC · ${data.qr} QR`,
    ...data.topCards.map((c) => `- ${c.name} : ${c.scans}`),
    ...(data.inactiveCards.length ? [`À vérifier, aucun scan ce mois-ci : ${data.inactiveCards.join(", ")}`] : []),
    `Voir mes statistiques : ${siteUrl}/tableau-de-bord/statistiques`,
    "Un scan n'est pas un avis. Désactivez ce bilan dans Paramètres.",
  ].join("\n");
  return { subject, html, text };
}
