/**
 * Which app of the library a webhook address belongs to, by its host: the same
 * table as the server's (backend modules/apps/appConnections.js).
 */
const HOSTS: [app: string, host: RegExp][] = [
  ["google-sheets", /^script\.google\.com$/],
  ["zapier", /(^|\.)zapier\.com$/],
  ["make", /(^|\.)(make|integromat)\.com$/],
  ["n8n", /(^|[.-])n8n([.-]|$)/],
];

export function webhookApp(url: string): string {
  let host = "";
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    // Kept with the merchant's own.
  }
  return HOSTS.find(([, pattern]) => pattern.test(host))?.[0] ?? "webhooks";
}
