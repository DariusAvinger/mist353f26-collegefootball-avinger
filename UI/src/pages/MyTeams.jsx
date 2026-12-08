import { Link } from "react-router-dom";
import { toast } from "sonner";
import { addFavoriteTeam, getFavoriteTeams, removeFavoriteTeam } from "../api.js";
import { useAuth } from "../auth.jsx";
import { EmptyState, ErrorState, PageHeader, SkeletonRows } from "../components/Common.jsx";
import { plural } from "../format.js";
import { useAsync } from "../useAsync.js";

export default function MyTeams() {
  const { user } = useAuth();
  const favorites = useAsync(() => getFavoriteTeams(user.AppUserID), [user.AppUserID]);
  const teams = favorites.data ?? [];

  async function unfollow(team) {
    // Remove the card right away; Undo puts it back.
    favorites.setData((list) => (list ?? []).filter((t) => t.TeamID !== team.TeamID));
    try {
      await removeFavoriteTeam(user.AppUserID, team.TeamID);
      toast(`Unfollowed ${team.UniversityName}`, {
        action: { label: "Undo", onClick: () => refollow(team) },
      });
    } catch (err) {
      favorites.reload();
      toast.error(`Couldn't unfollow ${team.UniversityName}. ${err.message}`);
    }
  }

  async function refollow(team) {
    try {
      await addFavoriteTeam(user.AppUserID, team.TeamID);
      favorites.reload();
    } catch (err) {
      toast.error(`Couldn't follow ${team.UniversityName} again. ${err.message}`);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow={`Hi, ${user.FirstName}`}
        title="My Teams"
        subtitle={
          favorites.loading
            ? "Loading the teams you follow…"
            : teams.length
              ? `You follow ${plural(teams.length, "team")}.`
              : null
        }
        actions={
          teams.length > 0 && (
            <Link to="/teams" className="btn btn-secondary">
              Follow more teams
            </Link>
          )
        }
      />

      {favorites.loading ? (
        <SkeletonRows count={3} height={132} />
      ) : favorites.error ? (
        <ErrorState message={favorites.error.message} onRetry={favorites.reload} />
      ) : teams.length === 0 ? (
        <EmptyState
          title="You're not following any teams yet"
          action={
            <Link to="/teams" className="btn btn-primary">
              Browse teams
            </Link>
          }
        >
          Follow a team to see its schedule and results here.
        </EmptyState>
      ) : (
        <ul className="team-grid">
          {teams.map((team) => (
            <li key={team.TeamID} className="card team-card">
              <div className="team-card-head">
                <div className="team-card-names">
                  <h2 className="team-name">{team.UniversityName}</h2>
                  <p className="team-meta">
                    {team.TeamName}
                    <span className="dot" aria-hidden="true">
                      ·
                    </span>
                    {team.ConferenceName}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => unfollow(team)}
                  aria-label={`Unfollow ${team.UniversityName}`}
                >
                  Unfollow
                </button>
              </div>
              <div className="team-card-links">
                <Link
                  to={`/teams/${team.TeamID}/schedule`}
                  state={{ team }}
                  className="btn btn-secondary btn-sm"
                >
                  Game schedule
                </Link>
                <Link
                  to={`/teams/${team.TeamID}/results`}
                  state={{ team }}
                  className="btn btn-secondary btn-sm"
                >
                  Game results
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
