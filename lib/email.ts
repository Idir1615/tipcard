import "server-only";

// Envoi d'emails par l'API Brevo (offre gratuite : 300 emails / jour).
// BREVO_API_KEY : clé secrète, serveur uniquement. Sans clé : envoi désactivé proprement.
export function isEmailEnabled(): boolean {
  return Boolean(process.env.BREVO_API_KEY && process.env.EMAIL_SENDER);
}

export async function sendEmail(to: string, email: { subject: string; html: string; text: string }): Promise<boolean> {
  if (!isEmailEnabled()) return false;
  try {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "Content-Type": "application/json", accept: "application/json", "api-key": process.env.BREVO_API_KEY! },
      body: JSON.stringify({
        sender: { name: "Insidy NFC", email: process.env.EMAIL_SENDER },
        to: [{ email: to }],
        subject: email.subject,
        htmlContent: email.html,
        textContent: email.text,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) console.error("email: envoi refusé", response.status);
    return response.ok;
  } catch (error) {
    console.error("email: envoi impossible", error instanceof Error ? error.name : "erreur");
    return false;
  }
}
