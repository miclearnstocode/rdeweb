-- Select the Quarterly Monitoring database before running this migration.
-- The other seven tables in the export already use utf8mb4_general_ci.
ALTER TABLE `presentation_research`
    CONVERT TO CHARACTER SET utf8mb4
    COLLATE utf8mb4_general_ci;
