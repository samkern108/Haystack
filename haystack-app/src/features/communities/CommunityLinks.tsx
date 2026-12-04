import { Link } from "react-router-dom";
import type { Community } from "../../state/state";
import { AppRoutes } from "../nav/routes";

export function CommunityLinks({ communities }: { communities: Community[] }) {
  if (communities.length === 0) return null;

  return (
    <section aria-label="Communities">
      <h2>Communities</h2>
      <ul className="community-links">
        {[...communities].sort((a, b) => a.name.localeCompare(b.name)).map(({ id, name }) => (
          <li key={id}><Link to={AppRoutes.community(id)}>{name}</Link></li>
        ))}
      </ul>
    </section>
  );
}
