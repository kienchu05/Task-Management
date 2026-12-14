CREATE TABLE IF NOT EXISTS "__EFMigrationsHistory" (
    "MigrationId" character varying(150) NOT NULL,
    "ProductVersion" character varying(32) NOT NULL,
    CONSTRAINT "PK___EFMigrationsHistory" PRIMARY KEY ("MigrationId")
);

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261122155922_InitialCreate') THEN
    CREATE TABLE work_tasks (
        "Id" uuid NOT NULL,
        "Code" character varying(50) NOT NULL,
        "Title" character varying(250) NOT NULL,
        "Description" text,
        "CreatorWallet" character varying(42) NOT NULL,
        "AssigneeWallet" character varying(42),
        "Status" smallint NOT NULL,
        "DueDate" timestamp with time zone NOT NULL,
        "ResultProofUrl" text,
        "DataHash" character varying(66) NOT NULL,
        "LastTransactionHash" character varying(66),
        "IsSyncedOnChain" boolean NOT NULL,
        "CreatedAt" timestamp with time zone NOT NULL,
        "CreatedByWallet" text,
        "UpdatedAt" timestamp with time zone NOT NULL,
        "UpdatedByWallet" text,
        "IsDeleted" boolean NOT NULL,
        CONSTRAINT "PK_work_tasks" PRIMARY KEY ("Id")
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261122155922_InitialCreate') THEN
    CREATE TABLE task_audit_logs (
        "Id" uuid NOT NULL,
        "WorkTaskId" uuid NOT NULL,
        "Status" smallint NOT NULL,
        "DataHash" character varying(66) NOT NULL,
        "TransactionHash" character varying(66) NOT NULL,
        "BlockNumber" bigint NOT NULL,
        "ActorWallet" character varying(42) NOT NULL,
        "CreatedAt" timestamp with time zone NOT NULL,
        "CreatedByWallet" text,
        "UpdatedAt" timestamp with time zone NOT NULL,
        "UpdatedByWallet" text,
        "IsDeleted" boolean NOT NULL,
        CONSTRAINT "PK_task_audit_logs" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_task_audit_logs_work_tasks_WorkTaskId" FOREIGN KEY ("WorkTaskId") REFERENCES work_tasks ("Id") ON DELETE CASCADE
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261122155922_InitialCreate') THEN
    CREATE INDEX "IX_task_audit_logs_WorkTaskId" ON task_audit_logs ("WorkTaskId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261122155922_InitialCreate') THEN
    CREATE UNIQUE INDEX "IX_work_tasks_Code" ON work_tasks ("Code") WHERE "IsDeleted" = false;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261122155922_InitialCreate') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20261122155922_InitialCreate', '10.0.4');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261129110222_AddRejectReason') THEN
    ALTER TABLE work_tasks ADD "RejectReason" character varying(1000);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261129110222_AddRejectReason') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20261129110222_AddRejectReason', '10.0.4');
    END IF;
END $EF$;
COMMIT;

