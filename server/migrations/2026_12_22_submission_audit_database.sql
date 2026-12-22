-- Submission Audit schema. Existing tables and data remain in the source database.
CREATE DATABASE IF NOT EXISTS rde_submission_audit CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE rde_submission_audit;

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `submission_logs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int(11) NOT NULL,
  `research_id` int(11) DEFAULT NULL,
  `endorsement_id` int(11) DEFAULT NULL,
  `local_inhouse_id` int(11) DEFAULT NULL,
  `event_id` int(11) DEFAULT NULL,
  `submission_type` enum('symposium','inhouse','research_chair','extension','resubmit','revision','student') NOT NULL,
  `presentation_type` enum('local','university','undergraduate','graduate') DEFAULT NULL,
  `status` enum('success','failed','warning','duplicate_blocked','duplicate_warning') NOT NULL,
  `error_message` text DEFAULT NULL,
  `error_code` varchar(50) DEFAULT NULL,
  `request_method` varchar(10) DEFAULT 'POST',
  `request_data` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`request_data`)),
  `file_data` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`file_data`)),
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text DEFAULT NULL,
  `response_data` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`response_data`)),
  `response_time_ms` int(11) DEFAULT NULL,
  `duplicate_detected` tinyint(1) DEFAULT 0,
  `duplicate_type` varchar(50) DEFAULT NULL,
  `duplicate_record_id` int(11) DEFAULT NULL,
  `duplicate_user_id` int(11) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_research_id` (`research_id`),
  KEY `idx_event_id` (`event_id`),
  KEY `idx_submission_type` (`submission_type`),
  KEY `idx_status` (`status`),
  KEY `idx_created_at` (`created_at`),
  KEY `idx_user_created` (`user_id`,`created_at`),
  KEY `idx_type_status` (`submission_type`,`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `file_upload_logs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `submission_log_id` bigint(20) unsigned NOT NULL,
  `file_type` enum('research','endorsement','program','certificate','title_certificate','other') NOT NULL,
  `file_name` varchar(255) NOT NULL,
  `file_size` int(11) DEFAULT NULL,
  `file_hash` varchar(64) DEFAULT NULL,
  `file_mime_type` varchar(100) DEFAULT NULL,
  `upload_status` enum('success','failed') NOT NULL,
  `drive_file_id` varchar(255) DEFAULT NULL,
  `drive_folder_id` varchar(255) DEFAULT NULL,
  `drive_view_url` text DEFAULT NULL,
  `error_message` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_submission_log_id` (`submission_log_id`),
  KEY `idx_file_type` (`file_type`),
  CONSTRAINT `file_upload_logs_ibfk_1` FOREIGN KEY (`submission_log_id`) REFERENCES `submission_logs` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `submission_statistics` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `stat_date` date NOT NULL,
  `user_id` int(11) NOT NULL,
  `submission_type` varchar(50) NOT NULL,
  `total_attempts` int(11) DEFAULT 0,
  `successful` int(11) DEFAULT 0,
  `failed` int(11) DEFAULT 0,
  `duplicates_blocked` int(11) DEFAULT 0,
  `duplicates_warning` int(11) DEFAULT 0,
  `avg_response_time_ms` int(11) DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_user_date_type` (`stat_date`,`user_id`,`submission_type`),
  KEY `idx_stat_date` (`stat_date`),
  KEY `idx_user_id` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `error_aggregations` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `error_code` varchar(50) NOT NULL,
  `error_message` text NOT NULL,
  `submission_type` varchar(50) NOT NULL,
  `occurrence_count` int(11) DEFAULT 0,
  `last_occurrence` timestamp NOT NULL DEFAULT current_timestamp(),
  `first_occurrence` timestamp NOT NULL DEFAULT current_timestamp(),
  `is_resolved` tinyint(1) DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_error` (`error_code`,`submission_type`,`error_message`(255))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `document_log` (
  `id` bigint(200) NOT NULL AUTO_INCREMENT,
  `user_id` bigint(200) NOT NULL,
  `doc_id` bigint(200) NOT NULL,
  `details` text NOT NULL,
  `date` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
