import { consentVersion } from "./privacy-version.mjs";

type Receipt = { token: string; created: number; version: string };

export function readReceipt(key: string): Receipt | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const receipt: Receipt = JSON.parse(raw);
    if (receipt.created + 730 * 86400000 > Date.now()) return receipt;
    localStorage.removeItem(key);
  } catch {}
  return null;
}

export function saveReceipt(key: string, token: string) {
  const receipt = { token, created: Date.now(), version: consentVersion };
  localStorage.setItem(key, JSON.stringify(receipt));
}
