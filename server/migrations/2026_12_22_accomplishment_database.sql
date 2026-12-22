-- Accomplishment service schema. Run 2026_12_19_report_pages.sql next against rde_accomplishment.
CREATE DATABASE IF NOT EXISTS rde_accomplishment CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE rde_accomplishment;

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `conducted_trainings` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `type` enum('campus','center') NOT NULL,
  `location` varchar(100) NOT NULL,
  `title` varchar(255) NOT NULL COMMENT 'Training/Activity Title',
  `date` date NOT NULL COMMENT 'Date of the activity',
  `budget` decimal(15,2) DEFAULT NULL COMMENT 'Budget amount',
  `fund_source` varchar(100) DEFAULT NULL COMMENT 'Fund source (GAA/STF/TF/etc)',
  `topics_discussed` text DEFAULT NULL COMMENT 'Topics discussed',
  `resource_persons` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL,
  `participants` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL,
  `attendees` int(11) DEFAULT 0 COMMENT 'Number of attendees',
  `drive_folder_id` varchar(100) DEFAULT NULL COMMENT 'Google Drive folder ID for this record',
  `drive_campus_folder_id` varchar(100) DEFAULT NULL,
  `drive_center_folder_id` varchar(100) DEFAULT NULL,
  `drive_category_folder_id` varchar(100) DEFAULT NULL,
  `drive_entry_folder_id` varchar(100) DEFAULT NULL,
  `activity_proposal_url` varchar(500) DEFAULT NULL COMMENT 'Google Drive URL - Activity Proposal',
  `activity_proposal_file_id` varchar(100) DEFAULT NULL,
  `attendance_sheet_url` varchar(500) DEFAULT NULL COMMENT 'Google Drive URL - Attendance Sheet',
  `attendance_sheet_file_id` varchar(100) DEFAULT NULL,
  `activity_report_url` varchar(500) DEFAULT NULL COMMENT 'Google Drive URL - Activity Report',
  `activity_report_file_id` varchar(100) DEFAULT NULL,
  `program_url` varchar(500) DEFAULT NULL COMMENT 'Google Drive URL - Program',
  `program_file_id` varchar(100) DEFAULT NULL,
  `photos` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL COMMENT 'Array of photo URLs and file IDs' CHECK (json_valid(`photos`)),
  `created_by` int(11) NOT NULL COMMENT 'User ID who created the record',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_type` (`type`),
  KEY `idx_location` (`location`),
  KEY `idx_date` (`date`),
  KEY `idx_created_by` (`created_by`),
  KEY `idx_folder_id` (`drive_entry_folder_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `attended_trainings` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `type` varchar(50) DEFAULT NULL,
  `location` varchar(255) DEFAULT NULL,
  `attendees` longtext DEFAULT NULL,
  `title` varchar(500) NOT NULL,
  `category` varchar(100) DEFAULT NULL,
  `date` date NOT NULL,
  `venue` varchar(500) DEFAULT NULL,
  `sponsoring_agency` varchar(500) DEFAULT NULL,
  `memorandum_drive_file_id` varchar(255) DEFAULT NULL,
  `memorandum_drive_view_url` varchar(255) DEFAULT NULL,
  `invitation_drive_file_id` varchar(255) DEFAULT NULL,
  `invitation_drive_view_url` varchar(255) DEFAULT NULL,
  `certificate_drive_file_id` varchar(255) DEFAULT NULL,
  `certificate_drive_view_url` varchar(255) DEFAULT NULL,
  `program_drive_file_id` varchar(255) DEFAULT NULL,
  `program_drive_view_url` varchar(255) DEFAULT NULL,
  `created_by` int(11) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `igp_research_projects` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `researchfile_id` bigint(200) DEFAULT NULL,
  `type` enum('campus','center') NOT NULL DEFAULT 'campus',
  `location` varchar(255) NOT NULL,
  `number` varchar(50) DEFAULT NULL,
  `title` varchar(500) NOT NULL,
  `researchers` text NOT NULL,
  `description` text DEFAULT NULL,
  `technology` text DEFAULT NULL,
  `clients` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`clients`)),
  `q1_income` decimal(15,2) DEFAULT 0.00,
  `q2_income` decimal(15,2) DEFAULT 0.00,
  `q3_income` decimal(15,2) DEFAULT 0.00,
  `q4_income` decimal(15,2) DEFAULT 0.00,
  `total_income` decimal(15,2) DEFAULT 0.00,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `created_by` int(11) DEFAULT NULL,
  `updated_by` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_type_location` (`type`,`location`),
  KEY `idx_title` (`title`(191)),
  KEY `idx_created_at` (`created_at`),
  KEY `idx_researchfile_id` (`researchfile_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `participation_research` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `type` enum('campus','center') NOT NULL,
  `location` varchar(255) NOT NULL,
  `title` varchar(500) NOT NULL,
  `products` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`products`)),
  `in_charge` text NOT NULL,
  `venue` text NOT NULL,
  `sponsoring_agency` varchar(255) NOT NULL,
  `date` date NOT NULL,
  `activity_proposal_view_url` varchar(1000) DEFAULT NULL,
  `activity_proposal_download_url` varchar(1000) DEFAULT NULL,
  `photo_documentation_view_urls` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`photo_documentation_view_urls`)),
  `photo_documentation_download_urls` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`photo_documentation_download_urls`)),
  `activity_report_view_url` varchar(1000) DEFAULT NULL,
  `activity_report_download_url` varchar(1000) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `drive_folder_id` varchar(255) DEFAULT NULL,
  `drive_campus_folder_id` varchar(255) DEFAULT NULL,
  `drive_center_folder_id` varchar(255) DEFAULT NULL,
  `drive_activity_folder_id` varchar(255) DEFAULT NULL,
  `drive_photos_folder_id` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_type` (`type`),
  KEY `idx_location` (`location`),
  KEY `idx_date` (`date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `lab_facility` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `type` enum('campus','center') NOT NULL,
  `location` varchar(255) NOT NULL,
  `laboratory_type` varchar(255) DEFAULT NULL,
  `facilities` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`facilities`)),
  `total_units` int(11) DEFAULT 0,
  `date_acquired` date DEFAULT NULL,
  `internal_funding` decimal(15,2) DEFAULT 0.00,
  `external_funding` decimal(15,2) DEFAULT 0.00,
  `sponsoring_agency` varchar(255) DEFAULT NULL,
  `purpose` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_type_location` (`type`,`location`),
  KEY `idx_laboratory_type` (`laboratory_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `faculty_presentations` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `type` enum('campus','center') NOT NULL,
  `location` varchar(255) NOT NULL,
  `title` text NOT NULL,
  `presenter` varchar(255) NOT NULL,
  `researchers` text DEFAULT NULL,
  `date` date NOT NULL,
  `venue` varchar(255) NOT NULL,
  `forum_title` varchar(255) NOT NULL,
  `sponsoring_agency` varchar(255) NOT NULL,
  `award` varchar(100) DEFAULT 'None',
  `scope` enum('Local','Institutional','Regional','National','International') NOT NULL,
  `presentation_drive_download_url` text DEFAULT NULL,
  `presentation_drive_view_url` text DEFAULT NULL,
  `certificate_drive_download_url` text DEFAULT NULL,
  `certificate_drive_view_url` text DEFAULT NULL,
  `event_photos_drive_download_url` text DEFAULT NULL,
  `event_photos_drive_view_url` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_type` (`type`),
  KEY `idx_type_location` (`type`,`location`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='Faculty research presentations records';
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `accomplishment_report_submissions` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `submitter_id` bigint(20) unsigned NOT NULL,
  `submitter_role` enum('faculty','research_chair') NOT NULL,
  `submitter_name` varchar(255) NOT NULL,
  `title` varchar(200) NOT NULL,
  `reporting_period` varchar(100) NOT NULL,
  `details` text NOT NULL,
  `status` enum('pending','accepted','rejected') NOT NULL DEFAULT 'pending',
  `rejection_reason` text DEFAULT NULL,
  `reviewed_by` bigint(20) unsigned DEFAULT NULL,
  `reviewed_at` datetime DEFAULT NULL,
  `submitted_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `submitter_role` (`submitter_role`,`submitter_id`,`id`),
  KEY `status` (`status`,`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `accomplishment_report_payloads` (
  `submission_id` bigint(20) unsigned NOT NULL,
  `category` varchar(32) NOT NULL,
  `form_fields` mediumtext NOT NULL,
  PRIMARY KEY (`submission_id`),
  CONSTRAINT `accomplishment_report_payloads_ibfk_1` FOREIGN KEY (`submission_id`) REFERENCES `accomplishment_report_submissions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `accomplishment_report_attachment_chunks` (
  `submission_id` bigint(20) unsigned NOT NULL,
  `chunk_index` int(10) unsigned NOT NULL,
  `content` mediumtext NOT NULL,
  PRIMARY KEY (`submission_id`,`chunk_index`),
  CONSTRAINT `accomplishment_report_attachment_chunks_ibfk_1` FOREIGN KEY (`submission_id`) REFERENCES `accomplishment_report_payloads` (`submission_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
