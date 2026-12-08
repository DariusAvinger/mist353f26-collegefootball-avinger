import { Link, useParams } from "react-router-dom";
import { getGameResults } from "../api.js";
import { EmptyState, ErrorState, PageHeader, SkeletonRows } from "../components/Common.jsx";
import { formatDate, plural } from "../format.js";
import { teamTitle, useTeam } from "../useTeam.js";
import { useAsync } from "../useAsync.js";

function Side({ university, team, score, won }) {
  return (
    <div className={`side ${won ? "side-won" : ""}`}>
      <span className="side-name">
        {university}
        <span className="side-team">{team}</span>
      </span>
      <span className="score">{score}</span>
    </div>
  );
}

export default function TeamResults() {
  const { teamId } = useParams();
  const team = useTeam(teamId);
  const results = useAsync(() => getGameResults(teamId), [teamId]);
  const games = results.data ?? [];

  const wins = team?.UniversityName
    ? games.filter((g) => g.Winner === team.UniversityName).length
    : null;

  return (
    <>
      <PageHeader
        eyebrow={
          <Link to="/" className="back-link">
            ← My Teams
          </Link>
        }
        title={`${teamTitle(team)} results`}
        subtitle={
          results.loading
            ? "Loading results…"
            : games.length
              ? `${plural(games.length, "completed game")}${
                  wins != null ? ` · ${wins}–${games.length - wins}` : ""
                }`
              : null
        }
        actions={
          <Link to={`/teams/${teamId}/schedule`} state={{ team }} className="btn btn-secondary">
            Game schedule
          </Link>
        }
      />

      {results.loading ? (
        <SkeletonRows count={5} height={96} />
      ) : results.error ? (
        <ErrorState message={results.error.message} onRetry={results.reload} />
      ) : games.length === 0 ? (
        <EmptyState title="No completed games yet">
          Results appear here once scores are entered.
        </EmptyState>
      ) : (
        <ul className="card list results">
          {games.map((game) => {
            const tie = game.HomeScore === game.AwayScore;
            return (
              <li key={game.GameID} className="result-row">
                <div className="result-when">
                  <span className="cell-main">{formatDate(game.GameDate)}</span>
                  <span className="cell-sub">
                    {game.StadiumName}
                    {game.StadiumCity ? ` · ${game.StadiumCity}, ${game.StadiumState}` : ""}
                  </span>
                </div>
                <div className="result-sides">
                  <Side
                    university={game.AwayUniversity}
                    team={game.AwayTeam}
                    score={game.AwayScore}
                    won={!tie && game.Winner === game.AwayUniversity}
                  />
                  <Side
                    university={game.HomeUniversity}
                    team={game.HomeTeam}
                    score={game.HomeScore}
                    won={!tie && game.Winner === game.HomeUniversity}
                  />
                </div>
                <div className="result-margin">
                  {tie ? (
                    <span className="muted">Tie</span>
                  ) : (
                    <>
                      <span className="cell-main">{game.Winner}</span>
                      <span className="cell-sub">by {plural(game.WinningMargin, "point")}</span>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
