SELECT SYSDATETIMEOFFSET() AT TIME ZONE 'US Eastern Standard Time' as EasternTime

Select * 
FROM Conference
WHERE ConferenceName = ConferenceName
ORDER BY ConferenceID asc;

go

select * from TEAM;


SELECT T.TeamID, T.TeamName
From TEAM as T