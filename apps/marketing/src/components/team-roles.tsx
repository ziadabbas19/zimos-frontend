import type { FeaturesCopy } from "@/content/features";
import { ROLE_AREAS, TEAM_ROLES } from "@/lib/team-roles";

/**
 * The ready roles of a team, each with the parts of the store it opens
 * (lib/team-roles.ts): one of the team's features, so the page's search finds
 * it with the others.
 */
export function TeamRoles({ copy }: { copy: FeaturesCopy["roles"] }) {
  return (
    <li className="ft-roles" data-ft-card data-ft-also={copy.also}>
      <h3>{copy.title}</h3>
      <dl>
        {TEAM_ROLES.map(({ id, opens }) => (
          <div key={id}>
            <dt>{copy.names[id]}</dt>
            <dd>{opens.length === ROLE_AREAS.length ? copy.everything : opens.map((area) => copy.areas[area]).join(copy.and)}</dd>
          </div>
        ))}
      </dl>
    </li>
  );
}
