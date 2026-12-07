-- ProgrammingObjects.sql: stored procedures called by the API.
-- Every procedure ends with GO so the whole file runs in one go.

-- Weekly prediction results for one week (leave @StartDate empty for the current week)
create or alter procedure procGetWeeklyPredictionResults
(
    @StartDate date = NULL
)
AS
BEGIN
    set nocount on;

    select U.AppUserID, U.FirstName, U.LastName, U.AppUserEmail,
           WPR.StartDate, WPR.NumberOfCorrectPredictions
    from WeeklyPredictionResults as WPR
    inner join AppUser as U on WPR.AppUserID = U.AppUserID
    where (@StartDate is not null and WPR.StartDate = @StartDate)
       or (@StartDate is null
           and cast(getdate() as date) between WPR.StartDate and dateadd(day, 6, WPR.StartDate))
    order by WPR.NumberOfCorrectPredictions desc, U.LastName, U.FirstName;
END;
GO
/*
    execute procGetWeeklyPredictionResults @StartDate = '2026-12-01';
    execute procGetWeeklyPredictionResults;
*/

-- All teams in one conference (leave @ConferenceName empty for every team)
create or alter procedure procGetAllTeamsByConference
(
    @ConferenceName nvarchar(50) = NULL
)
AS
BEGIN
    set nocount on;

    select ConferenceName, UniversityName, TeamName
    from Conference as C
    inner join Team as T on T.ConferenceID = C.ConferenceID
    where ConferenceName = IsNull(@ConferenceName, ConferenceName)
    order by ConferenceName, UniversityName;
END;
GO
/*
    execute procGetAllTeamsByConference @ConferenceName = 'Big 12';
    execute procGetAllTeamsByConference;
*/

-- Create: schedule a game (also finds or creates its week in WeeklyGamesOfInterest)
create or alter procedure procScheduleGame
(
    @homeTeamID int,
    @awayTeamID int,
    @gameDate date,
    @gameStartTime time,
    @stadiumID int,
    @gameID int output,
    @message nvarchar(1000) output
)
AS
BEGIN
    set nocount on;
    set @gameID = null;

    if @homeTeamID = @awayTeamID
    begin
        set @message = 'A team cannot play itself.';
        return;
    end;

    if not exists (select 1 from Team where TeamID = @homeTeamID)
       or not exists (select 1 from Team where TeamID = @awayTeamID)
    begin
        set @message = 'Home or away team does not exist.';
        return;
    end;

    if not exists (select 1 from Stadium where StadiumID = @stadiumID)
    begin
        set @message = 'Stadium does not exist.';
        return;
    end;

    if exists (select 1 from Game
               where GameDate = @gameDate
                 and (HomeTeamID in (@homeTeamID, @awayTeamID)
                      or AwayTeamID in (@homeTeamID, @awayTeamID)))
    begin
        set @message = 'One of these teams already has a game on that date.';
        return;
    end;

    -- Weeks run Tuesday-Monday, matching load_games.py (1900-01-02 was a Tuesday)
    declare @weekStart date = dateadd(day, -(datediff(day, '19000102', @gameDate) % 7), @gameDate);
    declare @weekID int;

    select @weekID = WeeklyGamesOfInterestID
    from WeeklyGamesOfInterest
    where WeekStartDate = @weekStart;

    if @weekID is null
    begin
        insert into WeeklyGamesOfInterest (WeekStartDate) values (@weekStart);
        set @weekID = scope_identity();
    end;

    insert into Game (GameDate, GameTime, HomeTeamID, AwayTeamID, StadiumID, WeeklyGamesOfInterestID)
    values (@gameDate, @gameStartTime, @homeTeamID, @awayTeamID, @stadiumID, @weekID);

    set @gameID = scope_identity();
    set @message = 'Game scheduled successfully.';
END;
GO
/*
    declare @gameID int, @message nvarchar(1000);
    execute procScheduleGame @homeTeamID = 1, @awayTeamID = 2, @gameDate = '2026-12-05',
        @gameStartTime = '19:00', @stadiumID = 1, @gameID = @gameID output, @message = @message output;
    select @gameID as gameID, @message as message;
*/

-- Update: enter final scores and set the winner (NULL on a tie)
create or alter procedure procUpdateGameScores
(
    @gameID int,
    @homeTeamScore int,
    @awayTeamScore int
)
AS
BEGIN
    set nocount on;

    update Game
    set HomeScore = @homeTeamScore,
        AwayScore = @awayTeamScore,
        WinnerTeamID = case
                           when @homeTeamScore > @awayTeamScore then HomeTeamID
                           when @awayTeamScore > @homeTeamScore then AwayTeamID
                           else NULL
                       end
    where GameID = @gameID;
END;
GO
/*
    execute procUpdateGameScores @gameID = 674, @homeTeamScore = 28, @awayTeamScore = 21;
    select * from Game where GameID = 674;
*/

-- Delete: remove a team from a user's favorites
create or alter procedure procRemoveFavoriteTeam
(
    @AppUserID int,
    @TeamID int
)
AS
BEGIN
    set nocount on;

    delete from AppUserTeam
    where AppUserID = @AppUserID and TeamID = @TeamID;
END;
GO
/*
    execute procRemoveFavoriteTeam @AppUserID = 1, @TeamID = 1;
*/

-- Update: enter final scores and set the winner (NULL on a tie)
create or alter procedure procUpdateGameScores
(
    @gameID int,
    @homeScore int,
    @awayScore int
)
AS
BEGIN
    set nocount on;

    update Game
    set HomeScore = @homeScore,
        AwayScore = @awayScore,
        WinnerTeamID = case
                           when @homeScore > @awayScore then HomeTeamID
                           when @awayScore > @homeScore then AwayTeamID
                           else NULL
                       end
    where GameID = @gameID;
END;
GO
/*
    execute procUpdateGameScores @gameID = 674, @homeScore = 28, @awayScore = 21;
*/

-- Read: a team's schedule for one season (defaults to the current season, July-June)
create or alter procedure procGetTeamSchedule
(
    @teamID int,
    @seasonYear int = NULL
)
AS
BEGIN
    set nocount on;

    if @seasonYear is null
        set @seasonYear = case when month(getdate()) >= 7 then year(getdate()) else year(getdate()) - 1 end;

    declare @seasonStart date = datefromparts(@seasonYear, 7, 1);

    select G.GameID, G.GameDate, G.GameTime,
           case when G.HomeTeamID = @teamID then 'Home' else 'Away' end as HomeOrAway,
           O.UniversityName as Opponent,
           S.StadiumName, S.StadiumCity, S.StadiumState,
           case when G.HomeTeamID = @teamID then G.HomeScore else G.AwayScore end as TeamScore,
           case when G.HomeTeamID = @teamID then G.AwayScore else G.HomeScore end as OpponentScore,
           case
               when G.HomeScore is null or G.AwayScore is null then NULL
               when G.WinnerTeamID = @teamID then 'W'
               when G.WinnerTeamID is null then 'T'
               else 'L'
           end as Result
    from Game as G
    inner join Team as O
        on O.TeamID = case when G.HomeTeamID = @teamID then G.AwayTeamID else G.HomeTeamID end
    inner join Stadium as S on G.StadiumID = S.StadiumID
    where @teamID in (G.HomeTeamID, G.AwayTeamID)
      and G.GameDate >= @seasonStart
      and G.GameDate < dateadd(year, 1, @seasonStart)
    order by G.GameDate, G.GameTime;
END;
GO
/*
    execute procGetTeamSchedule @teamID = 50;
    execute procGetTeamSchedule @teamID = 50, @seasonYear = 2025;
*/

-- Read: completed games (leave @teamID empty for every team)
create or alter procedure procGetGameResults
(
    @teamID int = NULL
)
AS
BEGIN
    set nocount on;

    select G.GameID, G.GameDate, G.GameTime,
           H.UniversityName as HomeTeam, G.HomeScore,
           A.UniversityName as AwayTeam, G.AwayScore,
           W.UniversityName as Winner,
           S.StadiumName
    from Game as G
    inner join Team as H on G.HomeTeamID = H.TeamID
    inner join Team as A on G.AwayTeamID = A.TeamID
    left join Team as W on G.WinnerTeamID = W.TeamID
    inner join Stadium as S on G.StadiumID = S.StadiumID
    where G.HomeScore is not null
      and G.AwayScore is not null
      and (@teamID is null or @teamID in (G.HomeTeamID, G.AwayTeamID))
    order by G.GameDate desc, G.GameTime desc;
END;
GO
/*
    execute procGetGameResults @teamID = 50;
    execute procGetGameResults;
*/

-- Create: add a favorite team (does nothing if it's already a favorite)
create or alter procedure procAddFavoriteTeam
(
    @appUserID int,
    @teamID int
)
AS
BEGIN
    set nocount on;

    if not exists (select 1 from AppUserTeam where AppUserID = @appUserID and TeamID = @teamID)
        insert into AppUserTeam (AppUserID, TeamID) values (@appUserID, @teamID);
END;
GO
/*
    execute procAddFavoriteTeam @appUserID = 1, @teamID = 50;
*/

-- Read: a user's favorite teams
create or alter procedure procGetFavoriteTeams
(
    @appUserID int
)
AS
BEGIN
    set nocount on;

    select T.TeamID, T.UniversityName, T.TeamName, C.ConferenceName
    from AppUserTeam as AUT
    inner join Team as T on AUT.TeamID = T.TeamID
    inner join Conference as C on T.ConferenceID = C.ConferenceID
    where AUT.AppUserID = @appUserID
    order by T.UniversityName;
END;
GO
/*
    execute procGetFavoriteTeams @appUserID = 1;
*/

-- Create: register a new user (@appUserID comes back -1 if the email is already registered)
create or alter procedure procRegisterUser
(
    @firstName nvarchar(50),
    @lastName nvarchar(50),
    @appUserEmail nvarchar(50),
    @appUserPassword nvarchar(50),
    @appUserRole nvarchar(50) = 'User',
    @appUserID int output
)
AS
BEGIN
    set nocount on;

    if exists (select 1 from AppUser where AppUserEmail = @appUserEmail)
    begin
        set @appUserID = -1;
        return;
    end;

    insert into AppUser (FirstName, LastName, AppUserEmail, AppUserPassword, AppUserRole)
    values (@firstName, @lastName, @appUserEmail, @appUserPassword, isnull(@appUserRole, 'User'));

    set @appUserID = scope_identity();
END;
GO
/*
    declare @appUserID int;
    execute procRegisterUser @firstName = 'Test', @lastName = 'User', @appUserEmail = 'test@example.com',
        @appUserPassword = 'Password1', @appUserRole = 'User', @appUserID = @appUserID output;
    select @appUserID as AppUserID;
*/

-- Read: log in (one row if the email and password match, no rows if not)
create or alter procedure procAuthenticateUser
(
    @appUserEmail nvarchar(50),
    @appUserPassword nvarchar(50)
)
AS
BEGIN
    set nocount on;

    select AppUserID, FirstName, LastName, AppUserEmail, AppUserRole
    from AppUser
    where AppUserEmail = @appUserEmail
      and AppUserPassword collate Latin1_General_CS_AS = @appUserPassword;  -- case-sensitive
END;
GO
/*
    execute procAuthenticateUser @appUserEmail = 'test@example.com', @appUserPassword = 'Password1';
*/