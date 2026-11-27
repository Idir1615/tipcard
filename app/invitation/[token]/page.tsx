import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getSession } from "@/lib/session";
import { INVITATION_TOKEN_PATTERN, hashInvitationToken } from "@/lib/invitations";
import { AcceptInvitationForm } from "@/components/AcceptInvitationForm";

export const metadata: Metadata = { title: "Invitation — Insidy NFC", robots: { index: false, follow: false } };

const ROLES = { owner: "admin de l'organisation", manager: "responsable de magasin", collaborator: "collaborateur" } as const;

// Lien d'invitation reçu d'un collègue : rejoindre son entreprise dans Insidy NFC.
export default function InvitationPage({ params }: PageProps<"/invitation/[token]">) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-6">
      <div className="flex w-full max-w-md items-center justify-between">
        <Link href="/" className="font-display text-2xl">
          Insidy <em className="text-accent">NFC</em>
        </Link>
      </div>
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8">
        <Suspense fallback={<p className="text-muted">Chargement…</p>}>
          <Invitation params={params} />
        </Suspense>
      </div>
    </main>
  );
}

async function Invitation({ params }: { params: PageProps<"/invitation/[token]">["params"] }) {
  const { token } = await params;
  const { supabase, user, organization } = await getSession();

  const { data } = INVITATION_TOKEN_PATTERN.test(token)
    ? await supabase.rpc("get_invitation_preview", { p_token_hash: hashInvitationToken(token) })
    : { data: null };
  const invitation = (data as { organization_name: string; email: string; role: keyof typeof ROLES; store_name?: string | null; valid: boolean }[] | null)?.[0];

  if (!invitation || !invitation.valid) {
    return (
      <>
        <h1 className="text-4xl">
          Invitation <em className="text-accent">expirée</em>
        </h1>
        <p className="mt-4 text-muted">Ce lien n&apos;est plus valable (expiré après 7 jours, annulé ou déjà utilisé). Demandez une nouvelle invitation à votre collègue.</p>
      </>
    );
  }

  const next = encodeURIComponent(`/invitation/${token}`);
  return (
    <>
      <h1 className="text-4xl">
        Rejoindre <em className="text-accent">{invitation.organization_name}</em>
      </h1>
      <p className="mt-4 text-muted">
        Vous êtes invité(e) comme {ROLES[invitation.role]}
        {invitation.store_name ? ` de la boutique « ${invitation.store_name} »` : ""} dans l&apos;espace Insidy NFC de {invitation.organization_name}, avec l&apos;adresse{" "}
        <strong className="text-foreground">{invitation.email}</strong>.
      </p>

      {!user ? (
        <div className="mt-6 flex flex-col gap-3">
          <Link href={`/inscription?suite=${next}`} className="rounded-full bg-accent px-5 py-3 text-center font-medium text-foreground hover:bg-accent-dark">
            Créer mon compte avec {invitation.email}
          </Link>
          <Link href={`/connexion?suite=${next}`} className="rounded-full border border-border px-5 py-3 text-center hover:bg-subtle">
            J&apos;ai déjà un compte
          </Link>
        </div>
      ) : organization ? (
        <p className="mt-6 rounded-lg bg-subtle p-3 text-sm">
          Votre compte ({user.email}) appartient déjà à l&apos;entreprise « {organization.name} ». Un compte ne peut rejoindre qu&apos;une seule entreprise.
        </p>
      ) : user.email?.toLowerCase() !== invitation.email ? (
        <p className="mt-6 rounded-lg bg-subtle p-3 text-sm">
          Vous êtes connecté(e) avec {user.email}. Cette invitation est destinée à {invitation.email} : déconnectez-vous puis reconnectez-vous avec cette adresse.
        </p>
      ) : (
        <AcceptInvitationForm token={token} organizationName={invitation.organization_name} />
      )}
    </>
  );
}
