// État de santé du service, pour la surveillance automatique (GitHub Actions, UptimeRobot…).
// Vérifie le chemin critique des cartes : la base répond ET la fonction de redirection record_scan fonctionne.
// Code inconnu « ZZZZZZZZZZ » : record_scan renvoie null sans rien enregistrer (aucun faux scan).
export async function GET() {
  const started = Date.now();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const headers = { "Cache-Control": "no-store" };

  if (!url || !key) return Response.json({ status: "erreur", detail: "configuration" }, { status: 503, headers });

  try {
    const response = await fetch(`${url}/rest/v1/rpc/record_scan`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_code: "ZZZZZZZZZZ", p_source: "nfc", p_device_type: "other" }),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    const ok = response.ok && (await response.json()) === null;
    return Response.json(
      { status: ok ? "ok" : "erreur", base_ms: Date.now() - started, verifie_le: new Date().toISOString() },
      { status: ok ? 200 : 503, headers },
    );
  } catch {
    return Response.json({ status: "erreur", detail: "base injoignable" }, { status: 503, headers });
  }
}
