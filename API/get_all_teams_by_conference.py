from get_db_connection import get_db_connection


def get_all_teams_by_conference(conference_name: str = None):
    connection = get_db_connection()
    cursor = connection.cursor(as_dict=True)

    try:
        # Leave conference_name empty (None) to get every team
        cursor.execute("execute procGetAllTeamsByConference @ConferenceName = %s",
            (conference_name, ))
        teams = cursor.fetchall()  # one row per team
    finally:
        # Close the cursor and connection (runs even if the procedure raises an error)
        cursor.close()
        connection.close()

    return teams
