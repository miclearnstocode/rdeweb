-- Use the existing Quarterly Monitoring database.
USE `rde_quarterlymonitoring`;

CREATE TABLE IF NOT EXISTS `presentation_research` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `research_id` bigint(200) NOT NULL,
  `user_id` int(11) NOT NULL,
  `presentor` varchar(255) DEFAULT NULL,
  `date_completed` date NOT NULL,
  `forum_title` varchar(500) NOT NULL,
  `venue` varchar(500) NOT NULL,
  `forum_type` enum('International','National','Regional') NOT NULL,
  `presentation_date` date NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_research_id` (`research_id`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_forum_type` (`forum_type`),
  KEY `idx_presentation_date` (`presentation_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;