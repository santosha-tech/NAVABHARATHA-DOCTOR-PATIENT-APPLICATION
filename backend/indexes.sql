-- Optimizing Doctor & Slot Lookups
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IDX_Slots_DoctorDate' AND object_id = OBJECT_ID('dbo.Slots'))
BEGIN
    CREATE INDEX IDX_Slots_DoctorDate ON dbo.Slots(DoctorId, SlotDate, StartTime) INCLUDE (IsActive, BookedTokens);
END

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IDX_Doctors_UserId' AND object_id = OBJECT_ID('dbo.Doctors'))
BEGIN
    CREATE INDEX IDX_Doctors_UserId ON dbo.Doctors(UserId);
END

-- Optimizing Token Queries (Status Checks & Queue)
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IDX_Tokens_DoctorStatus' AND object_id = OBJECT_ID('dbo.Tokens'))
BEGIN
    CREATE INDEX IDX_Tokens_DoctorStatus ON dbo.Tokens(DoctorId, Status) INCLUDE (TokenNumber);
END

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IDX_Tokens_PatientId' AND object_id = OBJECT_ID('dbo.Tokens'))
BEGIN
    CREATE INDEX IDX_Tokens_PatientId ON dbo.Tokens(PatientId);
END

-- Optimizing Holiday & Break Lookups
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IDX_DoctorHolidays_DoctorDate' AND object_id = OBJECT_ID('dbo.DoctorHolidays'))
BEGIN
    CREATE INDEX IDX_DoctorHolidays_DoctorDate ON dbo.DoctorHolidays(DoctorId, HolidayDate);
END

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IDX_DoctorBreaks_DoctorDate' AND object_id = OBJECT_ID('dbo.DoctorBreaks'))
BEGIN
    CREATE INDEX IDX_DoctorBreaks_DoctorDate ON dbo.DoctorBreaks(DoctorId, BreakDate);
END

-- Optimizing Schedule Settings
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IDX_DoctorScheduleSettings_DoctorId' AND object_id = OBJECT_ID('dbo.DoctorScheduleSettings'))
BEGIN
    CREATE INDEX IDX_DoctorScheduleSettings_DoctorId ON dbo.DoctorScheduleSettings(DoctorId);
END

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IDX_DoctorDateSchedules_DoctorDate' AND object_id = OBJECT_ID('dbo.DoctorDateSchedules'))
BEGIN
    CREATE INDEX IDX_DoctorDateSchedules_DoctorDate ON dbo.DoctorDateSchedules(DoctorId, ScheduleDate);
END
