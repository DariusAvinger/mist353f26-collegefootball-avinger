-- 1. Actions for Weekly PredictionResults 

select U.AppUserID, U.FirstName, U.LastName, U.AppUserEmail, max(WPR.NumberofCorrections)
from WeeklyPredictionResults WPR join AppUser U
on WPR.AppUserID = U.AppUserId 
where WPR.StartDate = @StartDate 
--where getdate() between WPR.StartDate and dateadd(day, 6, WPR.StartDate) 
group by U.AppUserID, U.FirstName, U.LastName, U.AppUSerEmail;

DariusAvinger/mist353f26-collegefootball-avinger/Data/ProgrammingObjects.sql



-- execute procGetAllTeamsInAConference @ConferenceName = 'Big 12';




/*
    execute procGetAllTeamsByConference @ConferenceName = 'Big 12'; 
    execute procGetAllTeamsbyConference;
*/
-- ScheduleGame (hometeamID int, awayTeamID int, gameDate, gameStartTime, StadiumID)

GO

create or alter procedure ProcScheduleGame 
(
    @hometeamID int, @awayTeamID int, @gameDate date, @gameStartTime time, @StadiumID int, @gameID int output 
)
AS
BEGIN 
    INSERT INTO Game(homeTeamID, awayTeamID, gameDate, gameTime, stadiumID)
    values(@homeTeamID, @awayTeamID, @gameDate, @gameStartTime, @stadiumID)
    set @gameID = scope_identity();

end;

/*
declare @gameID int;
execute procScheduleGame @homeTeamID = 1, @awayTeamID = 2, @gameDate = '2026-11-04', @gameStartTime = '19:00:00', @stadiumID=1, @gameID = @gameID output;
print @gameID;
*/
-- Create / Insert / ADD
-- Read / Select 
--Update / Alter / Edit
--Delete 

--UpdateGameScores


create or alter procedure procScheduleGame
(
    @homeTeamID int, @awayTeamID, 
    @gameStartTime time, @stadiumID int, @gameID int output, @message nvarchar(1000) output 
)
AS
BEGIN

    begin try
        insert into Game(homeTeamID, awayTeamID, gameDate,
            gametime, stadiumID)
        VALUES(@homeTeamID, @awayTeamID, @gameDate
            @gameStartTime, @stadiumID); 

        set @gameID = SCOPE_IDENTITY()
        set @message = 'Game scheduled successfully.'; 
    end TRY

    begin catch 
        if error_message() like '%UQ_GamePrediction%%'
        BEGIN
            set @message = 'Game already scheduled for this time.';
            set @gameID = -1;
        END
    end catch 

    end; 
    /* 
    declare @gameID int, @message nvarchar(1000); 
    execute procScheduleGame @homeTEamID = 1, @awayTeamID = 2, @gameDate = '2026-11-14', @gameSTartTime = '19:00:00', @start
         