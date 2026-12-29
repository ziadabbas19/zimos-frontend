/**
 * The six ready roles of a store's team and what each one opens, as the API
 * gives them (src/core/security/permissions.js SYSTEM_ROLES). The features
 * page lists them (components/team-roles.tsx); the words are in
 * content/features.
 */

export const ROLE_AREAS = ["orders", "calls", "catalogue", "publish", "reports", "billing"] as const;
/**
 * - orders: change orders and book their shipping (orders.manage, shipping.manage)
 * - calls: take an order from the queue and record the answer (orders.confirm)
 * - catalogue: products, pages and templates (products.manage, website.edit)
 * - publish: put the site live (website.publish)
 * - reports: analytics, profit and costs (analytics.view, financial_reports.view)
 * - billing: the store's ZIMOS plan (billing.manage)
 */
export type RoleArea = (typeof ROLE_AREAS)[number];

export const TEAM_ROLES = [
  { id: "owner", opens: ["orders", "calls", "catalogue", "publish", "reports", "billing"] },
  { id: "manager", opens: ["orders", "catalogue", "publish", "reports"] },
  { id: "editor", opens: ["catalogue"] },
  { id: "operator", opens: ["orders"] },
  { id: "agent", opens: ["calls"] },
  { id: "accountant", opens: ["reports", "billing"] },
] as const satisfies readonly { id: string; opens: readonly RoleArea[] }[];

export type RoleId = (typeof TEAM_ROLES)[number]["id"];
