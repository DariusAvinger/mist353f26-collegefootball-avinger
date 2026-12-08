import { Link, useParams } from "react-router-dom";
import { getTeamSchedule } from "../api.js";
import { EmptyState, ErrorState, PageHeader, SkeletonRows } from "../components/Common.jsx";
import { formatDate, formatTime, plural, seasonOf } from "../format.js";
import { teamTitle, useTeam } from "../useTeam.js";
import { useAsync } from "../useAsync.js";

function Result({ game }) {
  if (game.TeamScore == null || game.OpponentScore == null) {
    return <span className="muted">Upcoming</span>;
  }
  const outcome =
    game.TeamScore > game.OpponentScore ? "W" : game.TeamScore < game.OpponentScore ? "L" : "T";
  return (
    <span className="result">
      <span className={`outcome outcome-${outcome}`}>{outcome}</span>
      <span className="score">
        {game.TeamScore}–{game.OpponentScore}
      </span>
    </span>
  );
}

export default function TeamSchedule() {
  const { teamId } = useParams();
  const team = useTeam(teamId);
  const schedule = useAsync(() => getTeamSchedule(teamId), [teamId]);
  const games = schedule.data ?? [];
  const season = games[0] ? seasonOf(games[0].GameDate) : null;

  return (
    <>
      <PageHeader
        eyebrow={
          <Link to="/" className="back-link">
            ← My Teams
          </Link>
        }
        title={`${teamTitle(team)} schedule`}
        subtitle={
          schedule.loading
            ? "Loading games…"
            : games.length
              ? `${season} season · ${plural(games.length, "game")}`
              : null
        }
        actions={
          <Link to={`/teams/${teamId}/results`} state={{ team }} className="btn btn-secondary">
            Game results
          </Link>
        }
      />

      {schedule.loading ? (
        <SkeletonRows count={6} />
      ) : schedule.error ? (
        <ErrorState message={schedule.error.message} onRetry={schedule.reload} />
      ) : games.length === 0 ? (
        <EmptyState title="No games scheduled this season">
          Games appear here once they're scheduled.
        </EmptyState>
      ) : (
        <div className="card table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Opponent</th>
                <th scope="col">Stadium</th>
                <th scope="col" className="align-end">
                  Result
                </th>
              </tr>
            </thead>
            <tbody>
              {games.map((game) => (
                <tr key={game.GameID}>
                  <td>
                    <div className="cell-main">{formatDate(game.GameDate)}</div>
                    <div className="cell-sub">{formatTime(game.GameTime)}</div>
                  </td>
                  <td>
                    <div className="cell-main">
                      <span className="vs">{game.HomeAway === "Home" ? "vs" : "at"}</span>{" "}
                      {game.OpponentUniversity}
                    </div>
                    <div className="cell-sub">{game.OpponentTeam}</div>
                  </td>
                  <td>
                    <div className="cell-main">{game.StadiumName}</div>
                    <div className="cell-sub">
                      {game.StadiumCity}, {game.StadiumState}
                    </div>
                  </td>
                  <td className="align-end">
                    <Result game={game} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
