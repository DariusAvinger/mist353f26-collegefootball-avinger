import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { getAllTeamsCached, getTeamSchedule, scheduleGame, updateGameScores } from "../api.js";
import { ErrorState, Field, PageHeader, SkeletonRows } from "../components/Common.jsx";
import { formatDate, formatTime } from "../format.js";
import { useAsync } from "../useAsync.js";

const TABS = [
  { id: "schedule", label: "Schedule a game" },
  { id: "scores", label: "Update scores" },
];

export default function Admin() {
  const [tab, setTab] = useState("schedule");
  const teams = useAsync(() => getAllTeamsCached(), []);
  const sortedTeams = useMemo(
    () => [...(teams.data ?? [])].sort((a, b) => a.UniversityName.localeCompare(b.UniversityName)),
    [teams.data],
  );

  return (
    <>
      <PageHeader title="Admin" subtitle="Schedule new games and enter final scores." />

      <div className="tabs" role="tablist" aria-label="Admin tasks">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className="tab"
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {teams.loading ? (
        <SkeletonRows count={4} />
      ) : teams.error ? (
        <ErrorState message={teams.error.message} onRetry={teams.reload} />
      ) : tab === "schedule" ? (
        <ScheduleGameForm teams={sortedTeams} />
      ) : (
        <UpdateScoresForm teams={sortedTeams} />
      )}
    </>
  );
}

function TeamSelect({ id, value, onChange, teams, exclude, placeholder }) {
  return (
    <select id={id} required value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{placeholder}</option>
      {teams
        .filter((t) => String(t.TeamID) !== String(exclude))
        .map((t) => (
          <option key={t.TeamID} value={t.TeamID}>
            {t.UniversityName} {t.TeamName}
          </option>
        ))}
    </select>
  );
}

function ScheduleGameForm({ teams }) {
  const empty = { home: "", away: "", date: "", time: "", stadium: "" };
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);

  // Every team's home stadium, for neutral-site games.
  const stadiums = useMemo(() => {
    const byId = new Map();
    for (const t of teams) {
      if (t.StadiumID != null && !byId.has(t.StadiumID)) {
        byId.set(t.StadiumID, {
          id: t.StadiumID,
          name: t.StadiumName ?? `Stadium ${t.StadiumID}`,
          place: t.StadiumCity ? `${t.StadiumCity}, ${t.StadiumState}` : "",
        });
      }
    }
    return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [teams]);

  function setHome(teamId) {
    const team = teams.find((t) => String(t.TeamID) === String(teamId));
    setForm((f) => ({
      ...f,
      home: teamId,
      away: f.away === teamId ? "" : f.away,
      stadium: team?.StadiumID != null ? String(team.StadiumID) : f.stadium,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      const { gameId, message } = await scheduleGame({
        homeTeamId: form.home,
        awayTeamId: form.away,
        gameDate: form.date,
        gameStartTime: form.time,
        stadiumId: form.stadium,
      });
      if (gameId && gameId > 0) {
        toast.success(message ?? "Game scheduled.", { description: `Game ID ${gameId}` });
        setForm(empty);
      } else {
        toast.error(message ?? "The game wasn't scheduled.");
      }
    } catch (err) {
      toast.error(`Couldn't schedule the game. ${err.message}`);
    } finally {
      setBusy(false);
    }
  }

  const noStadiums = stadiums.length === 0;

  return (
    <form className="card panel form" onSubmit={handleSubmit}>
      <div className="form-row">
        <Field label="Home team" htmlFor="home">
          <TeamSelect id="home" value={form.home} onChange={setHome} teams={teams} placeholder="Choose home team" />
        </Field>
        <Field label="Away team" htmlFor="away">
          <TeamSelect
            id="away"
            value={form.away}
            onChange={(v) => setForm((f) => ({ ...f, away: v }))}
            teams={teams}
            exclude={form.home}
            placeholder="Choose away team"
          />
        </Field>
      </div>
      <div className="form-row">
        <Field label="Date" htmlFor="date">
          <input
            id="date"
            type="date"
            required
            value={form.date}
            onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
          />
        </Field>
        <Field label="Kickoff (ET)" htmlFor="time">
          <input
            id="time"
            type="time"
            required
            value={form.time}
            onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))}
          />
        </Field>
      </div>
      <Field
        label="Stadium"
        htmlFor="stadium"
        hint={
          noStadiums
            ? "Update procGetAllTeamsByConference to return StadiumID so stadiums can be listed."
            : "Defaults to the home team's stadium. Pick another for a neutral site."
        }
      >
        <select
          id="stadium"
          required
          value={form.stadium}
          disabled={noStadiums}
          onChange={(e) => setForm((f) => ({ ...f, stadium: e.target.value }))}
        >
          <option value="">Choose stadium</option>
          {stadiums.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
              {s.place ? ` · ${s.place}` : ""}
            </option>
          ))}
        </select>
      </Field>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={busy || noStadiums}>
          {busy ? "Scheduling…" : "Schedule game"}
        </button>
      </div>
    </form>
  );
}

function UpdateScoresForm({ teams }) {
  const [teamId, setTeamId] = useState("");
  const [gameId, setGameId] = useState("");
  const [scores, setScores] = useState({ home: "", away: "" });
  const [busy, setBusy] = useState(false);

  const schedule = useAsync(
    () => (teamId ? getTeamSchedule(teamId) : Promise.resolve([])),
    [teamId],
  );
  const games = schedule.data ?? [];
  const team = teams.find((t) => String(t.TeamID) === String(teamId));
  const game = games.find((g) => String(g.GameID) === String(gameId));

  // Turn the team-centered schedule row into home/away sides.
  const sides = game
    ? game.HomeAway === "Home"
      ? { home: team?.UniversityName, away: game.OpponentUniversity, homeScore: game.TeamScore, awayScore: game.OpponentScore }
      : { home: game.OpponentUniversity, away: team?.UniversityName, homeScore: game.OpponentScore, awayScore: game.TeamScore }
    : null;

  useEffect(() => {
    setScores({
      home: sides?.homeScore ?? "",
      away: sides?.awayScore ?? "",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameId, schedule.data]);

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await updateGameScores({
        gameId,
        homeTeamScore: scores.home,
        awayTeamScore: scores.away,
      });
      toast.success("Scores saved.", {
        description: `${sides.away} ${scores.away}, ${sides.home} ${scores.home}`,
      });
      schedule.reload();
    } catch (err) {
      toast.error(`Couldn't save the scores. ${err.message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card panel form" onSubmit={handleSubmit}>
      <Field label="Team" htmlFor="scoreTeam" hint="Shows this team's games for the current season.">
        <TeamSelect
          id="scoreTeam"
          value={teamId}
          onChange={(v) => {
            setTeamId(v);
            setGameId("");
          }}
          teams={teams}
          placeholder="Choose a team"
        />
      </Field>

      {teamId && (
        <Field label="Game" htmlFor="scoreGame">
          {schedule.loading ? (
            <div className="skeleton" style={{ height: 40 }} />
          ) : schedule.error ? (
            <p className="form-error">{schedule.error.message}</p>
          ) : games.length === 0 ? (
            <p className="field-hint">This team has no games this season.</p>
          ) : (
            <select id="scoreGame" required value={gameId} onChange={(e) => setGameId(e.target.value)}>
              <option value="">Choose a game</option>
              {games.map((g) => (
                <option key={g.GameID} value={g.GameID}>
                  {formatDate(g.GameDate)} · {g.HomeAway === "Home" ? "vs" : "at"} {g.OpponentUniversity}
                  {g.TeamScore != null ? ` (${g.TeamScore}–${g.OpponentScore})` : ""}
                </option>
              ))}
            </select>
          )}
        </Field>
      )}

      {sides && (
        <>
          <p className="field-hint">
            {formatDate(game.GameDate)}, {formatTime(game.GameTime)} · {game.StadiumName} · Game ID{" "}
            {game.GameID}
          </p>
          <div className="form-row">
            <Field label={`${sides.away ?? "Away"} (away)`} htmlFor="awayScore">
              <input
                id="awayScore"
                type="number"
                inputMode="numeric"
                min="0"
                max="300"
                required
                className="score-input"
                value={scores.away}
                onChange={(e) => setScores((s) => ({ ...s, away: e.target.value }))}
              />
            </Field>
            <Field label={`${sides.home ?? "Home"} (home)`} htmlFor="homeScore">
              <input
                id="homeScore"
                type="number"
                inputMode="numeric"
                min="0"
                max="300"
                required
                className="score-input"
                value={scores.home}
                onChange={(e) => setScores((s) => ({ ...s, home: e.target.value }))}
              />
            </Field>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? "Saving…" : "Save scores"}
            </button>
          </div>
        </>
      )}
    </form>
  );
}
