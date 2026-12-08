import { useMemo, useState } from "react";
import { toast } from "sonner";
import { addFavoriteTeam, getAllTeamsCached, getFavoriteTeams, removeFavoriteTeam } from "../api.js";
import { useAuth } from "../auth.jsx";
import { EmptyState, ErrorState, PageHeader, SkeletonRows } from "../components/Common.jsx";
import { plural } from "../format.js";
import { useAsync } from "../useAsync.js";

export default function BrowseTeams() {
  const { user } = useAuth();
  const data = useAsync(async () => {
    const [teams, favorites] = await Promise.all([
      getAllTeamsCached(),
      getFavoriteTeams(user.AppUserID),
    ]);
    return { teams, followed: new Set(favorites.map((t) => t.TeamID)) };
  }, [user.AppUserID]);

  const [conference, setConference] = useState("All");
  const [query, setQuery] = useState("");
  const [pending, setPending] = useState(() => new Set());

  const teams = data.data?.teams ?? [];
  const followed = data.data?.followed ?? new Set();
  const missingIds = teams.length > 0 && teams.every((t) => t.TeamID == null);

  const conferences = useMemo(
    () => ["All", ...[...new Set(teams.map((t) => t.ConferenceName))].sort()],
    [teams],
  );

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const visible = teams.filter(
      (t) =>
        (conference === "All" || t.ConferenceName === conference) &&
        (!q ||
          t.UniversityName.toLowerCase().includes(q) ||
          (t.TeamName ?? "").toLowerCase().includes(q)),
    );
    const byConference = new Map();
    for (const team of visible) {
      if (!byConference.has(team.ConferenceName)) byConference.set(team.ConferenceName, []);
      byConference.get(team.ConferenceName).push(team);
    }
    return [...byConference.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [teams, conference, query]);

  const visibleCount = groups.reduce((n, [, list]) => n + list.length, 0);

  async function toggle(team) {
    const isFollowing = followed.has(team.TeamID);
    setPending((p) => new Set(p).add(team.TeamID));
    try {
      if (isFollowing) await removeFavoriteTeam(user.AppUserID, team.TeamID);
      else await addFavoriteTeam(user.AppUserID, team.TeamID);
      data.setData((d) => {
        const next = new Set(d.followed);
        if (isFollowing) next.delete(team.TeamID);
        else next.add(team.TeamID);
        return { ...d, followed: next };
      });
    } catch (err) {
      toast.error(
        `Couldn't ${isFollowing ? "unfollow" : "follow"} ${team.UniversityName}. ${err.message}`,
      );
    } finally {
      setPending((p) => {
        const next = new Set(p);
        next.delete(team.TeamID);
        return next;
      });
    }
  }

  return (
    <>
      <PageHeader
        title="Browse Teams"
        subtitle={
          data.loading ? "Loading teams…" : `${plural(followed.size, "team")} followed`
        }
      />

      <div className="toolbar">
        <div className="chips" role="tablist" aria-label="Conference">
          {conferences.map((name) => (
            <button
              key={name}
              type="button"
              role="tab"
              aria-selected={conference === name}
              className="chip"
              onClick={() => setConference(name)}
            >
              {name}
            </button>
          ))}
        </div>
        <input
          type="search"
          className="search"
          placeholder="Search teams"
          aria-label="Search teams"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {data.loading ? (
        <SkeletonRows count={6} />
      ) : data.error ? (
        <ErrorState message={data.error.message} onRetry={data.reload} />
      ) : missingIds ? (
        <ErrorState message="The team list came back without TeamID values. Update procGetAllTeamsByConference so it returns TeamID, then refresh." />
      ) : visibleCount === 0 ? (
        <EmptyState title="No teams match">Try a different search or conference.</EmptyState>
      ) : (
        groups.map(([name, list]) => (
          <section key={name} className="group">
            <h2 className="group-title">
              {name} <span className="group-count">{list.length}</span>
            </h2>
            <ul className="card list">
              {list.map((team) => {
                const isFollowing = followed.has(team.TeamID);
                const isPending = pending.has(team.TeamID);
                return (
                  <li key={team.TeamID} className="list-row">
                    <div className="list-row-text">
                      <span className="team-name-sm">{team.UniversityName}</span>
                      <span className="team-meta">{team.TeamName}</span>
                    </div>
                    <button
                      type="button"
                      className={`btn btn-sm follow-btn ${isFollowing ? "is-following" : ""}`}
                      data-pending={isPending || undefined}
                      disabled={isPending}
                      aria-pressed={isFollowing}
                      onClick={() => toggle(team)}
                    >
                      <span className="btn-label">{isFollowing ? "Following" : "Follow"}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
    </>
  );
}
