-- Document workflow schema. Source tables are left in place.
CREATE DATABASE IF NOT EXISTS rde_document_workflow CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE rde_document_workflow;

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `approval` (
  `id` bigint(200) NOT NULL AUTO_INCREMENT,
  `senderId` text DEFAULT NULL,
  `senderemail` text DEFAULT NULL,
  `froms` text DEFAULT NULL,
  `file` text DEFAULT NULL,
  `status` text DEFAULT NULL,
  `note` text DEFAULT NULL,
  `approvalName` text DEFAULT NULL,
  `approvalEmail` text DEFAULT NULL,
  `approvalSignLeft` text DEFAULT NULL,
  `approvalSignTop` text DEFAULT NULL,
  `approvalPage` text DEFAULT NULL,
  `approvalSignUrl` text DEFAULT NULL,
  `approvalSignScale` text DEFAULT NULL,
  `approvalStatus` text DEFAULT NULL,
  `approvalNote` text DEFAULT NULL,
  `approvalId` text DEFAULT NULL,
  `approvalDate` datetime DEFAULT NULL ON UPDATE current_timestamp(),
  `info` text DEFAULT NULL,
  `doc_type` text DEFAULT NULL,
  `office` text DEFAULT NULL,
  `responsedocs` text DEFAULT NULL,
  `save` text DEFAULT NULL,
  `date` datetime DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `userapproval` (
  `docid` bigint(200) DEFAULT NULL,
  `fileUrl` text DEFAULT NULL,
  `office` text DEFAULT NULL,
  `userid` text DEFAULT NULL,
  `fullname` text DEFAULT NULL,
  `email` text DEFAULT NULL,
  `signLeft` text DEFAULT NULL,
  `signTop` text DEFAULT NULL,
  `signPage` text DEFAULT NULL,
  `status` text DEFAULT NULL,
  `signurl` text DEFAULT NULL,
  `scale` text DEFAULT NULL,
  `note` text DEFAULT NULL,
  `date` datetime DEFAULT current_timestamp(),
  `updated` datetime DEFAULT NULL ON UPDATE current_timestamp(),
  KEY `docid` (`docid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `documenttravel` (
  `docid` bigint(200) NOT NULL,
  `userid` text DEFAULT NULL,
  `currentloc` text DEFAULT NULL,
  `date` datetime DEFAULT current_timestamp(),
  KEY `docid` (`docid`),
  CONSTRAINT `documenttravel_ibfk_1` FOREIGN KEY (`docid`) REFERENCES `approval` (`id`) ON DELETE CASCADE ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `communication` (
  `docid` bigint(200) DEFAULT NULL,
  `campus` text DEFAULT NULL,
  `senderid` bigint(200) DEFAULT NULL,
  `rdeStaff` text DEFAULT NULL,
  `file` text DEFAULT NULL,
  `title` text DEFAULT NULL,
  `doc_type` text DEFAULT NULL,
  `date` datetime DEFAULT current_timestamp(),
  KEY `docid` (`docid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `systemfiles` (
  `id` text DEFAULT NULL,
  `origin` text DEFAULT NULL,
  `office` text DEFAULT NULL,
  `name` text DEFAULT NULL,
  `type` text DEFAULT NULL,
  `source` longtext DEFAULT NULL,
  `date` text DEFAULT NULL,
  `drive_file_id` varchar(255) DEFAULT NULL,
  `drive_view_url` varchar(500) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `doc_request` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `sender_id` bigint(200) NOT NULL,
  `owner_id` bigint(200) NOT NULL,
  `docId` bigint(200) NOT NULL,
  `date` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `shared_docs` (
  `id` int(11) NOT NULL,
  `owner_id` bigint(20) NOT NULL,
  `doc_id` bigint(200) NOT NULL,
  `user_request_id` bigint(200) NOT NULL,
  `date` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `id` (`id`),
  CONSTRAINT `shared_docs_ibfk_1` FOREIGN KEY (`id`) REFERENCES `doc_request` (`id`) ON DELETE CASCADE ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
