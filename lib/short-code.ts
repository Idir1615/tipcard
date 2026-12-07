// Code court imprimé sur la carte (généré par la base, migration 0019) : 6 caractères, affiché « K7M-4PX ».
export const SHORT_CODE_PATTERN = /^[A-HJ-NP-Z2-9]{6}$/;

export function normalizeShortCode(input: string): string {
  return input.replace(/[\s-]/g, "").toUpperCase();
}

export function formatShortCode(code: string | null | undefined): string {
  return code && code.length === 6 ? `${code.slice(0, 3)}-${code.slice(3)}` : "";
}
