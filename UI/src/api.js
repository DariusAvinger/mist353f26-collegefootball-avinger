// Every call goes to the FastAPI server on localhost:8000.
// Inputs are always sent as query-string parameters, for GET and POST alike.
export const BASE_URL = "http://localhost:8000";

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

function messageFrom(data) {
  if (!data) return null;
  if (typeof data === "string") return data;
  if (typeof data.Message === "string") return data.Message;
  if (typeof data.message === "string") return data.message;
  if (typeof data.detail === "string") return data.detail;
  if (Array.isArray(data.detail)) {
    return data.detail.map((d) => `${d.loc?.at(-1) ?? "field"}: ${d.msg}`).join(", ");
  }
  return null;
}

async function call(method, path, params = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") query.append(key, value);
  }
  const qs = query.toString();
  const url = `${BASE_URL}${path}${qs ? `?${qs}` : ""}`;

  let response;
  try {
    response = await fetch(url, { method });
  } catch {
    throw new ApiError("Can't reach the API on localhost:8000. Is uvicorn running?", 0);
  }

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!response.ok) {
    throw new ApiError(messageFrom(data) || `Request failed (${response.status})`, response.status);
  }
  return data;
}

// The helpers return rows directly, but accept a wrapped list too, just in case.
export function asList(data) {
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object") {
    const list = Object.values(data).find(Array.isArray);
    if (list) return list;
  }
  return [];
}

function firstRow(data) {
  if (Array.isArray(data)) return data[0] ?? null;
  return data ?? null;
}

// ---- Teams ---------------------------------------------------------------

export async function getAllTeams(conference) {
  return asList(await call("GET", "/get_all_teams_by_conference", { conference }));
}

let teamsPromise = null;
export function getAllTeamsCached() {
  teamsPromise ??= getAllTeams().catch((error) => {
    teamsPromise = null;
    throw error;
  });
  return teamsPromise;
}

// ---- Users ---------------------------------------------------------------

export async function registerUser({ firstName, lastName, email, password, role }) {
  const data = await call("POST", "/register_user", {
    first_name: firstName,
    last_name: lastName,
    app_user_email: email,
    app_user_password: password,
    app_user_role: role,
  });
  const row = firstRow(data);
  const id = typeof row === "number" ? row : Number(row?.AppUserID);
  return Number.isFinite(id) ? id : null;
}

export async function authenticateUser(email, password) {
  const data = await call("POST", "/authenticate_user", {
    app_user_email: email,
    app_user_password: password,
  });
  const user = firstRow(data);
  return user && user.AppUserID ? user : null;
}

// ---- Favorites -----------------------------------------------------------

export async function getFavoriteTeams(appUserId) {
  return asList(await call("GET", "/get_favorite_teams", { app_user_id: appUserId }));
}

export function addFavoriteTeam(appUserId, teamId) {
  return call("POST", "/add_favorite_team", { app_user_id: appUserId, team_id: teamId });
}

export function removeFavoriteTeam(appUserId, teamId) {
  return call("POST", "/remove_favorite_team", { app_user_id: appUserId, team_id: teamId });
}

// ---- Games ---------------------------------------------------------------

export async function getTeamSchedule(teamId) {
  return asList(await call("GET", "/get_team_schedule", { team_id: teamId }));
}

export async function getGameResults(teamId) {
  return asList(await call("GET", "/get_game_results", { team_id: teamId }));
}

export async function scheduleGame({ homeTeamId, awayTeamId, gameDate, gameStartTime, stadiumId }) {
  const data = await call("POST", "/schedule_game", {
    home_team_id: homeTeamId,
    away_team_id: awayTeamId,
    game_date: gameDate,
    game_start_time: gameStartTime,
    stadium_id: stadiumId,
  });
  const row = firstRow(data) ?? {};
  return { gameId: row.GameID ?? null, message: row.Message ?? null };
}

export async function updateGameScores({ gameId, homeTeamScore, awayTeamScore }) {
  return call("POST", "/update_game_scores", {
    game_id: gameId,
    home_team_score: homeTeamScore,
    away_team_score: awayTeamScore,
  });
}
