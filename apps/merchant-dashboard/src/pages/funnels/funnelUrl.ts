/**
 * Public URL of a funnel. No app in this repo serves funnels by subdomain yet,
 * so a link is only built when VITE_FUNNEL_PUBLIC_BASE_URL is configured
 * (e.g. "https://{subdomain}.zimos.app"). Otherwise returns null and the UI hides the action.
 */
export function funnelPublicUrl(subdomain: string | null): string | null {
  const template = import.meta.env.VITE_FUNNEL_PUBLIC_BASE_URL as string | undefined;
  if (!template || !subdomain) return null;
  return template.includes("{subdomain}") ? template.replace("{subdomain}", subdomain) : `${template.replace(/\/$/, "")}/${subdomain}`;
}
