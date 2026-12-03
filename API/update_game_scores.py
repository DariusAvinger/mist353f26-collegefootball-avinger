import pymssql
from get_db_connection import get_db_connection
def update_game_scores(game_id:int, home_score:int, away_score:int):
    connection = get_db_connection()
    cursor = connection.cursor(as_dict=True)

    try:
        cursor.execute("execute procUpdateGameScores @gameID = %s, @homeScore = %s, @awayScore = %s",
            (game_id, home_score, away_score))

        #Save the changes
        connection.commit()
        return {
            "status_message": "Game updated successfully.",
            "GameID": game_id,
            "HomeScore": home_score,
            "AwayScore": away_score
        }
    except Exception as e:
        #Rollback the transaction in case of an error
        connection.rollback()
        return {
            "status_message": f"Error updating game: {str(e)}",
            "GameID": game_id,
            "HomeScore": home_score,
            "AwayScore": away_score
        }
    finally:
        #Close the cursor and connection (runs even if the procedure raises an error)
        cursor.close()
        connection.close()
    return {"GameID": game_id, "HomeScore": home_score, "AwayScore": away_score}
