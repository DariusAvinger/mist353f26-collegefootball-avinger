import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { getAllTeamsCached } from "./api.js";

// The team's names come along with the link; on a direct visit, look them up.
export function useTeam(teamId) {
  const location = useLocation();
  const passed = location.state?.team;
  const [team, setTeam] = useState(
    passed && String(passed.TeamID) === String(teamId) ? passed : null,
  );

  useEffect(() => {
    if (team && String(team.TeamID) === String(teamId)) return;
    let cancelled = false;
    getAllTeamsCached()
      .then((teams) => {
        const found = teams.find((t) => String(t.TeamID) === String(teamId));
        if (!cancelled) setTeam(found ?? { TeamID: teamId });
      })
      .catch(() => !cancelled && setTeam({ TeamID: teamId }));
    return () => {
      cancelled = true;
    };
  }, [teamId, team]);

  return team;
}

export function teamTitle(team) {
  if (!team?.UniversityName) return "Team";
  return team.TeamName ? `${team.UniversityName} ${team.TeamName}` : team.UniversityName;
}
