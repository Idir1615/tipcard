import { isSafeRedirect } from "@/lib/validation";

// Logique commune aux routes /n/[code] (NFC) et /q/[code] (QR).
// Carte trouvée et active → 302 immédiat vers Google. Sinon → page simple « carte indisponible ».
// Aucune page intermédiaire, aucune question avant Google (règle Google : pas de filtrage d'avis).

type ScanSource = "nfc" | "qr";
type DeviceType = "ios" | "android" | "desktop" | "other";

const CODE_PATTERN = /^[a-zA-Z0-9]{10}$/;

export function detectDeviceType(userAgent: string | null): DeviceType {
  if (!userAgent) return "other";
  if (/iPhone|iPad|iPod/i.test(userAgent)) return "ios";
  if (/Android/i.test(userAgent)) return "android";
  if (/Windows|Macintosh|Linux|CrOS/i.test(userAgent)) return "desktop";
  return "other";
}

// Appelle la fonction SQL record_scan : un seul aller-retour vers la base.
// Clé publique (rôle anon) : la fonction n'expose que l'adresse Google, rien d'autre.
async function recordScan(code: string, source: ScanSource, deviceType: DeviceType): Promise<string | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    console.error("record_scan: variables Supabase manquantes");
    return null;
  }

  try {
    const response = await fetch(`${url}/rest/v1/rpc/record_scan`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_code: code, p_source: source, p_device_type: deviceType }),
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) {
      console.error("record_scan: erreur", response.status);
      return null;
    }
    const googleUrl: unknown = await response.json();
    // Dernier verrou avant la redirection : lien d'avis Google ou page d'un site au format accepté
    // (domaine validé par un admin, revérifié par la base à chaque scan). Empêche toute redirection frauduleuse.
    if (googleUrl !== null && !isSafeRedirect(googleUrl)) {
      console.error("record_scan: lien de destination refusé");
      return null;
    }
    return googleUrl;
  } catch (error) {
    console.error("record_scan: échec", error);
    return null;
  }
}

export async function handleScan(request: Request, code: string, source: ScanSource): Promise<Response> {
  const unavailable = new URL("/carte-indisponible", request.url);
  const noStore = { "Cache-Control": "no-store" };

  // Code invalide : inutile d'interroger la base.
  if (!CODE_PATTERN.test(code)) {
    return new Response(null, { status: 302, headers: { Location: unavailable.toString(), ...noStore } });
  }

  const deviceType = detectDeviceType(request.headers.get("user-agent"));
  const googleUrl = await recordScan(code, source, deviceType);
  // Le code (format déjà vérifié) suit vers la page « carte indisponible » : si c'est une carte neuve,
  // le commerçant peut l'activer en 2 clics. Le client, lui, ne voit qu'un message simple.
  unavailable.searchParams.set("code", code);

  return new Response(null, {
    status: 302,
    headers: { Location: googleUrl ?? unavailable.toString(), ...noStore },
  });
}
