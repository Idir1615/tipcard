import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { getSession } from "@/lib/session";
import { getDashboardData } from "@/lib/dashboard-data";
import { formatEvolution } from "@/lib/stats";
import { getOnboardingSteps, type OnboardingStep } from "@/lib/onboarding";
import { PageSkeleton } from "@/components/Skeleton";
import { OverviewHighlights } from "@/components/OverviewHighlights";
import { inactivityAlert, type InactivityAlert } from "@/lib/inactivity";

export const metadata: Metadata = { title: "Vue d'ensemble — Insidy NFC" };

export default function OverviewPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  await connection();
  const now = new Date();
  const [{ organization, membership }, { stores, cards, stats30, scans30ByCard, lastScanDayByCard }] = await Promise.all([getSession(), getDashboardData(now)]);
  const role = membership?.role ?? null;
  const activeCards = cards.filter((c) => c.status === "active").length;
  const topCards = cards
    .filter((c) => c.status !== "pending")
    .map((c) => ({ ...c, scans: scans30ByCard.get(c.id) ?? 0 }))
    .sort((a, b) => b.scans - a.scans)
    .slice(0, 3);
  const inactivity = inactivityAlert(
    cards.filter((c) => c.status === "active"),
    lastScanDayByCard,
    now,
  );
  // Guide de démarrage : masqué une fois toutes les étapes faites.
  const steps = getOnboardingSteps({
    storeCount: stores.length,
    storesWithAddress: stores.filter((store) => store.address).length,
    activeCardCount: activeCards,
    scanCount: stats30.total,
  });

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-5xl">
        Bonjour, <em className="text-accent">{organization?.name}</em>
      </h1>

      {/* Guide de démarrage : pour l'admin (le responsable et le collaborateur n'installent pas l'entreprise). */}
      {role === "owner" && steps.some((step) => !step.done) && <OnboardingGuide steps={steps} />}
      {role === "manager" && !membership?.store_id && (
        <p className="rounded-2xl bg-lilas p-6 text-sm">Aucune boutique ne vous est encore attribuée. Demandez à l&apos;admin de votre entreprise de vous en attribuer une (Paramètres → Équipe).</p>
      )}
      {role === "collaborator" && cards.length === 0 && (
        <p className="rounded-2xl bg-lilas p-6 text-sm">Aucune carte ne vous est encore attribuée. Demandez à votre responsable de magasin de vous en attribuer une.</p>
      )}

      {(inactivity.organizationSilent || inactivity.silentCards.length > 0) && <InactivityNotice alert={inactivity} collaborator={role === "collaborator"} />}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Tile label="Scans aujourd'hui" value={stats30.today} />
        <Tile label="Scans sur 30 jours" value={stats30.total} hint={formatEvolution(stats30.evolution)} />
        <Tile label={role === "collaborator" ? "Mes cartes actives" : "Cartes actives"} value={`${activeCards} / ${cards.length}`} />
        <Tile label={role === "owner" ? "Boutiques" : "Boutique"} value={role === "owner" ? stores.length : (stores[0]?.name ?? "—")} />
      </div>

      {cards.length > 0 && <OverviewHighlights />}

      <section className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-3xl">
            Cartes les plus <em className="text-accent">utilisées</em>
          </h2>
          <Link href="/tableau-de-bord/statistiques" className="text-sm text-muted underline hover:text-foreground">
            Toutes les statistiques
          </Link>
        </div>
        {topCards.length === 0 || topCards[0].scans === 0 ? (
          <p className="mt-6 rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted">
            Aucun scan sur les 30 derniers jours. Les premiers chiffres apparaîtront dès qu&apos;un client approchera son téléphone d&apos;une carte.
          </p>
        ) : (
          <ol className="mt-6 divide-y divide-border">
            {topCards.map((card, i) => (
              <li key={card.id} className="flex items-center justify-between gap-4 py-3">
                <span className="flex min-w-0 items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-lilas text-sm font-bold">{i + 1}</span>
                  <span className="truncate font-medium">{card.name ?? "Sans nom"}</span>
                </span>
                <span className="shrink-0 text-sm tabular-nums text-muted">{card.scans} scans</span>
              </li>
            ))}
          </ol>
        )}
      </section>
      <p className="text-xs text-muted">Un scan correspond à l&apos;ouverture du lien d&apos;une carte. Ce n&apos;est pas un avis.</p>
    </div>
  );
}

function OnboardingGuide({ steps }: { steps: OnboardingStep[] }) {
  const doneCount = steps.filter((step) => step.done).length;
  const next = steps.find((step) => !step.done);
  return (
    <section className="rounded-2xl bg-lilas p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-3xl">
          Bien <em className="text-accent">démarrer</em>
        </h2>
        <p className="text-sm font-medium">
          {doneCount} / {steps.length} étapes
        </p>
      </div>
      <div className="mt-3 h-2 rounded-full bg-card" aria-hidden>
        <div className="h-2 rounded-full bg-foreground" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
      </div>
      <ol className="mt-5 grid gap-3 md:grid-cols-2">
        {steps.map((step, i) => (
          <li key={step.key} className={`flex gap-3 rounded-xl bg-card p-4 ${step.done ? "opacity-60" : ""}`}>
            <span
              aria-hidden
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${step.done ? "bg-success text-background" : "border border-border"}`}
            >
              {step.done ? "✓" : i + 1}
            </span>
            <div className="min-w-0">
              <p className="font-bold">
                {step.title}
                <span className="sr-only">{step.done ? " (fait)" : " (à faire)"}</span>
              </p>
              <p className="text-sm text-muted">{step.text}</p>
              {step === next && (
                <Link href={step.href} className="mt-2 inline-block rounded-full bg-foreground px-4 py-1.5 text-sm font-medium text-background hover:opacity-90">
                  {step.action}
                </Link>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Tile({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 text-3xl font-bold tabular-nums">{value}</p>
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

// Cartes qui ne sont plus scannées : prévenir tôt (carte cachée, perdue, ou plus présentée par l'équipe).
function InactivityNotice({ alert, collaborator }: { alert: InactivityAlert; collaborator: boolean }) {
  const since = (days: number | null) => (days === null ? "depuis plus de 2 mois" : `depuis ${days} jours`);
  return (
    <section className="rounded-2xl border border-accent bg-card p-6" role="status">
      <h2 className="text-2xl">
        {alert.organizationSilent ? (
          <>
            Aucun scan <em className="text-accent">{since(alert.daysSinceLastScan)}</em>
          </>
        ) : (
          <>
            Des cartes <em className="text-accent">ne sont plus scannées</em>
          </>
        )}
      </h2>
      <p className="mt-2 text-sm text-muted">
        {collaborator ? "Votre carte est-elle bien visible ?" : "Vos cartes sont-elles bien visibles et présentées par l'équipe ?"} Le meilleur moment : la
        présenter au client au moment de l&apos;addition, en lui expliquant qu&apos;il suffit d&apos;approcher son téléphone.
      </p>
      {alert.silentCards.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1 text-sm">
          {alert.silentCards.slice(0, 5).map((card) => (
            <li key={card.id}>
              <span className="font-medium">{card.name}</span> <span className="text-muted">· aucun scan {since(card.days)}</span>
            </li>
          ))}
          {alert.silentCards.length > 5 && <li className="text-muted">et {alert.silentCards.length - 5} autre(s)</li>}
        </ul>
      )}
      {!collaborator && (
        <Link href="/tableau-de-bord/cartes" className="mt-4 inline-block text-sm font-medium underline hover:text-accent">
          Voir mes cartes →
        </Link>
      )}
    </section>
  );
}
