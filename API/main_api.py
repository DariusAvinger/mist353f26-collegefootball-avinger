from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from get_all_teams_by_conference import get_all_teams_by_conference
from register_user import register_user
from authenticate_user import authenticate_user
from add_favorite_team import add_favorite_team
from remove_favorite_team import remove_favorite_team
from get_favorite_teams import get_favorite_teams
from schedule_game import schedule_game
from update_game_scores import update_game_scores
from get_game_results import get_game_results
from get_team_schedule import get_team_schedule

app = FastAPI()

# Allow the Vite dev server (the UI on localhost:5173) to call this API from the browser.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/get_all_teams_by_conference")
def get_teams_by_conference_endpoint(conference:str = None):
    return get_all_teams_by_conference(conference)

@app.post("/register_user")
def register_user_endpoint(first_name:str, last_name:str, app_user_email:str, app_user_password:str, app_user_role:str = "User"):
    return register_user(first_name, last_name, app_user_email, app_user_password, app_user_role)

@app.post("/authenticate_user")
def authenticate_user_endpoint(app_user_email:str, app_user_password:str):
    return authenticate_user(app_user_email, app_user_password)

@app.post("/add_favorite_team")
def add_team_to_favorites_endpoint(app_user_id:int, team_id:int):
    return add_favorite_team(app_user_id, team_id)

@app.post("/remove_favorite_team")
def remove_team_from_favorites_endpoint(app_user_id:int, team_id:int):
    return remove_favorite_team(app_user_id, team_id)

@app.get("/get_favorite_teams")
def get_favorites_for_user_endpoint(app_user_id:int):
    return get_favorite_teams(app_user_id)

@app.post("/schedule_game")
def schedule_game_endpoint(home_team_id:int, away_team_id:int, game_date:str, game_start_time:str, stadium_id:int):
    return schedule_game(home_team_id, away_team_id, game_date, game_start_time, stadium_id)

@app.post("/update_game_scores")
def update_game_scores_endpoint(game_id:int, home_team_score:int, away_team_score:int):
    return update_game_scores(game_id, home_team_score, away_team_score)

@app.get("/get_game_results")
def get_game_result_endpoint(team_id:int):
    return get_game_results(team_id)

@app.get("/get_team_schedule")
def get_schedule_for_team_endpoint(team_id:int):
    return get_team_schedule(team_id)
