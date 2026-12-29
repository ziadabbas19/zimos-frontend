import type { FeaturesCopy } from "@/content/features";
import { ROLE_AREAS, TEAM_ROLES } from "@/lib/team-roles";
import { Check } from "./icons";
import { Card, Chart, Grid, Package, PhoneCall, Rocket } from "./signs";

const SIGNS = { orders: Package, calls: PhoneCall, catalogue: Grid, publish: Rocket, reports: Chart, billing: Card } as const;

/**
 * The ready roles of a team against the parts of the store, a tick
 * for each part a role opens (lib/team-roles.ts): the picture of what the
 * features page says in words (team-roles.tsx). On a phone the ticks carry
 * their part's name, as the line of names over them has no room there.
 */
export function RoleGrid({ copy }: { copy: FeaturesCopy["roles"] }) {
  return (
    <table className="zm-roles">
      <caption className="sr-only">{copy.title}</caption>
      <thead>
        <tr>
          <td />
          {ROLE_AREAS.map((area) => {
            const Sign = SIGNS[area];
            return (
              <th key={area} scope="col">
                <Sign size={22} />
                {copy.areas[area]}
              </th>
            );
          })}
        </tr>
      </thead>
      <tbody>
        {TEAM_ROLES.map(({ id, opens }) => (
          <tr key={id}>
            <th scope="row">{copy.names[id]}</th>
            {ROLE_AREAS.map((area) => {
              const open = (opens as readonly string[]).includes(area);
              return (
                <td key={area} className={open ? "is-open" : undefined}>
                  {open ? <Check size={16} /> : null}
                  <span>{open ? copy.areas[area] : "—"}</span>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
