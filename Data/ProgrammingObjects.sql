-- 1. Actions for Weekly PredictionResults 

select U.AppUserID, U.FirstName, U.LastName, U.AppUserEmail, max(WPR.NumberofCorrections)
from WeeklyPredictionResults WPR join AppUser U
on WPR.AppUserID = U.AppUserId 
where WPR.StartDate = @StartDate 
--where getdate() between WPR.StartDate and dateadd(day, 6, WPR.StartDate) 
group by U.AppUserID, U.FirstName, U.LastName, U.AppUSerEmail;

DariusAvinger/mist353f26-collegefootball-avinger/Data/ProgrammingObjects.sql