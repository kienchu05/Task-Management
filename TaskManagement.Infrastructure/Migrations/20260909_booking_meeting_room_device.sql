-- Meeting room device catalog + per-room assignment.
-- Safe to run repeatedly.

CREATE SCHEMA IF NOT EXISTS rb;

CREATE TABLE IF NOT EXISTS rb."MeetingRoomDevice" (
    "Id" uuid PRIMARY KEY,
    "sCode" character varying(255) NOT NULL,
    "sName" character varying(255) NOT NULL,
    "sCategory" character varying(50) DEFAULT 'Other' NOT NULL,
    "iQuantity" integer DEFAULT 1 NOT NULL,
    "sMeetingRoomId" uuid,
    "sStatus" character varying(50) DEFAULT 'Ready' NOT NULL,
    "sDescription" text,
    "iDisplayOrder" integer DEFAULT 0 NOT NULL,
    "bActive" boolean DEFAULT true NOT NULL,
    "bDeleted" boolean DEFAULT false NOT NULL,
);

CREATE UNIQUE INDEX IF NOT EXISTS "UQ_MeetingRoomDevice_sCode_Active"
    ON rb."MeetingRoomDevice" ("sCode")
    WHERE COALESCE("bDeleted", false) = false;

CREATE TABLE IF NOT EXISTS rb."MeetingRoomDeviceItem" (
    "Id" uuid PRIMARY KEY,
    "sMeetingRoomId" uuid NOT NULL,
    "sDeviceId" uuid NOT NULL,
    "iQuantity" integer DEFAULT 1 NOT NULL,
    "sNote" character varying(500),
    "bDeleted" boolean DEFAULT false NOT NULL,
    "sNguoiTao" character varying(255),
    "sNguoiSua" character varying(255),
    "dNgayTao" timestamp,
    "dNgaySua" timestamp,
    "sThietBiTao" character varying(255),
    "sThietBiSua" character varying(255)
);

CREATE UNIQUE INDEX IF NOT EXISTS "UQ_MeetingRoomDeviceItem_Room_Device_Active"
    ON rb."MeetingRoomDeviceItem" ("sMeetingRoomId", "sDeviceId")
    WHERE COALESCE("bDeleted", false) = false;

CREATE INDEX IF NOT EXISTS "IX_MeetingRoomDeviceItem_sMeetingRoomId"
    ON rb."MeetingRoomDeviceItem" ("sMeetingRoomId");

CREATE INDEX IF NOT EXISTS "IX_MeetingRoomDeviceItem_sDeviceId"
    ON rb."MeetingRoomDeviceItem" ("sDeviceId");

DO $$
BEGIN
    IF to_regclass('rb."MeetingRoom"') IS NOT NULL
       AND NOT EXISTS (
            SELECT 1 FROM pg_constraint
            WHERE conname = 'FK_MeetingRoomDeviceItem_MeetingRoom'
              AND conrelid = 'rb."MeetingRoomDeviceItem"'::regclass
       ) THEN
        ALTER TABLE ONLY rb."MeetingRoomDeviceItem"
            ADD CONSTRAINT "FK_MeetingRoomDeviceItem_MeetingRoom"
            FOREIGN KEY ("sMeetingRoomId") REFERENCES rb."MeetingRoom"("Id");
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'FK_MeetingRoomDeviceItem_Device'
          AND conrelid = 'rb."MeetingRoomDeviceItem"'::regclass
    ) THEN
        ALTER TABLE ONLY rb."MeetingRoomDeviceItem"
            ADD CONSTRAINT "FK_MeetingRoomDeviceItem_Device"
            FOREIGN KEY ("sDeviceId") REFERENCES rb."MeetingRoomDevice"("Id");
    END IF;
END $$;

DO $$
BEGIN
    IF to_regclass('public."RolePermission"') IS NULL THEN
        RETURN;
    END IF;

    INSERT INTO public."RolePermission"(
        "Id", "sRoleId", "sFormName", "lPermission", "sGhiChu",
        "dNgayTao", "sNguoiTao", "sThietBiTao")
    SELECT gen_random_uuid(),
           src."sRoleId",
           f."sFormName",
           src."lPermission",
           'Seeded from MeetingType/MeetingRoom for meeting room devices',
           clock_timestamp(),
           'migration:20260909_booking_meeting_room_device',
           'sql'
    FROM (
        SELECT DISTINCT ON (rp."sRoleId") rp."sRoleId", rp."lPermission"
        FROM public."RolePermission" rp
        WHERE rp."sFormName" IN (
            'DM_LoaiCuocHop', 'DM_PhongHop',
            'MeetingType', 'MeetingRoom'
        )
        ORDER BY rp."sRoleId",  
                 CASE rp."sFormName"
                     WHEN 'DM_LoaiCuocHop' THEN 0
                     WHEN 'DM_PhongHop' THEN 1
                     WHEN 'MeetingType' THEN 2
                     ELSE 3
                 END
    ) src
    CROSS JOIN (VALUES
        ('DM_ThietBiPhongHop')
    ) AS f("sFormName")
    WHERE NOT EXISTS (
        SELECT 1
        FROM public."RolePermission" x
        WHERE x."sRoleId" = src."sRoleId"
          AND x."sFormName" = f."sFormName"
    );
END $$;
