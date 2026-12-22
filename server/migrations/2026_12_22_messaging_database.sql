-- Messaging schema. Existing tables and rows remain in the source database.
CREATE DATABASE IF NOT EXISTS rde_messaging CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE rde_messaging;

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `convo_pair` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_a` text DEFAULT NULL,
  `user_b` text DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=68 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `chat` (
  `id` int(200) NOT NULL AUTO_INCREMENT,
  `convo_id` int(200) NOT NULL,
  `message` longtext DEFAULT NULL,
  `sender` bigint(200) DEFAULT NULL,
  `date` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `chat_file` (
  `id` int(200) NOT NULL,
  `convoid` bigint(200) NOT NULL,
  `file_name` text DEFAULT NULL,
  `file_type` text DEFAULT NULL,
  `url` text NOT NULL,
  `sender` bigint(200) DEFAULT NULL,
  `date` datetime NOT NULL DEFAULT current_timestamp(),
  `drive_file_id` varchar(255) DEFAULT NULL,
  `drive_view_url` varchar(500) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
