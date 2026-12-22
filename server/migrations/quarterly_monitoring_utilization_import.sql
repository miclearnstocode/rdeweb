-- Run in the existing Quarterly Monitoring database before switching application reads.
-- External foreign keys to researchfile and endorsement are omitted; ID columns and indexes are kept.

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `utilization_programs` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `research_id` bigint(20) DEFAULT NULL,
  `endorsement_id` bigint(20) DEFAULT NULL,
  `utilizationType` varchar(255) DEFAULT NULL,
  `programTitle` text DEFAULT NULL,
  `productName` text DEFAULT NULL,
  `patentNo` varchar(255) DEFAULT NULL,
  `benefitingIndustry` text DEFAULT NULL,
  `dateConducted` date NOT NULL,
  `traineesCount` int(11) NOT NULL,
  `supportDocs` text DEFAULT NULL,
  `moaDocs` text DEFAULT NULL,
  `moaDocsMetadata` longtext DEFAULT NULL,
  `supportDocsMetadata` text DEFAULT NULL,
  `createdAt` timestamp NOT NULL DEFAULT current_timestamp(),
  `updatedAt` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_research_idUtil` (`research_id`),
  KEY `idx_endorsement_idUtil` (`endorsement_id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
INSERT INTO `utilization_programs` (`id`, `research_id`, `endorsement_id`, `utilizationType`, `programTitle`, `productName`, `patentNo`, `benefitingIndustry`, `dateConducted`, `traineesCount`, `supportDocs`, `moaDocs`, `moaDocsMetadata`, `supportDocsMetadata`, `createdAt`, `updatedAt`) VALUES (1,490,490,'Patent',NULL,NULL,NULL,NULL,'2026-03-23',25,'https://drive.google.com/file/d/1Mygb00sjUAvsFfv-MK-gTbQ5H0ZCzGLT/preview, https://drive.google.com/file/d/1F99jH9UHfOCW7m0Nl3nu1i8crdM26Y74/preview','',NULL,'[{\"file_id\":\"1Mygb00sjUAvsFfv-MK-gTbQ5H0ZCzGLT\",\"file_name\":\"Utilization_endorsement.pdf\",\"original_name\":\"endorsement.pdf\",\"view_url\":\"https:\\/\\/drive.google.com\\/file\\/d\\/1Mygb00sjUAvsFfv-MK-gTbQ5H0ZCzGLT\\/preview\",\"download_url\":\"https:\\/\\/drive.google.com\\/uc?id=1Mygb00sjUAvsFfv-MK-gTbQ5H0ZCzGLT&export=download\",\"size\":13264,\"folder_id\":\"1rcLo4dmQqGL9ajP3WT91ap0bAkeWVehc\"},{\"file_id\":\"1F99jH9UHfOCW7m0Nl3nu1i8crdM26Y74\",\"file_name\":\"Utilization_research_paper.pdf\",\"original_name\":\"research_paper.pdf\",\"view_url\":\"https:\\/\\/drive.google.com\\/file\\/d\\/1F99jH9UHfOCW7m0Nl3nu1i8crdM26Y74\\/preview\",\"download_url\":\"https:\\/\\/drive.google.com\\/uc?id=1F99jH9UHfOCW7m0Nl3nu1i8crdM26Y74&export=download\",\"size\":18810,\"folder_id\":\"1rcLo4dmQqGL9ajP3WT91ap0bAkeWVehc\"}]','2026-03-24 03:36:39','2026-04-26 15:39:00');
INSERT INTO `utilization_programs` (`id`, `research_id`, `endorsement_id`, `utilizationType`, `programTitle`, `productName`, `patentNo`, `benefitingIndustry`, `dateConducted`, `traineesCount`, `supportDocs`, `moaDocs`, `moaDocsMetadata`, `supportDocsMetadata`, `createdAt`, `updatedAt`) VALUES (2,3,3,'Extension Services',NULL,NULL,NULL,NULL,'2026-03-24',20,'https://bun.com/docs, https://www.youtube.com/watch?v=abbeIUOCzmw','',NULL,NULL,'2026-03-24 03:39:19','2026-04-26 15:39:15');
INSERT INTO `utilization_programs` (`id`, `research_id`, `endorsement_id`, `utilizationType`, `programTitle`, `productName`, `patentNo`, `benefitingIndustry`, `dateConducted`, `traineesCount`, `supportDocs`, `moaDocs`, `moaDocsMetadata`, `supportDocsMetadata`, `createdAt`, `updatedAt`) VALUES (3,NULL,NULL,'Utility Models',NULL,NULL,NULL,NULL,'2026-03-23',20,'https://www.youtube.com/watch?v=abbeIUOCzmw, https://bun.com/docs, https://drive.google.com/file/d/1tGPgpAZarqdZMRX55iXyQYKXO0pqqoPn/preview, https://drive.google.com/file/d/1rw5Av3-gTXazcTX_nlw0xyss3ILoqgFc/preview','',NULL,'[{\"file_id\":\"1tGPgpAZarqdZMRX55iXyQYKXO0pqqoPn\",\"file_name\":\"Utilization_research_paper.pdf\",\"original_name\":\"research_paper.pdf\",\"view_url\":\"https:\\/\\/drive.google.com\\/file\\/d\\/1tGPgpAZarqdZMRX55iXyQYKXO0pqqoPn\\/preview\",\"download_url\":\"https:\\/\\/drive.google.com\\/uc?id=1tGPgpAZarqdZMRX55iXyQYKXO0pqqoPn&export=download\",\"size\":18810,\"folder_id\":\"1J_VYghMpk-0zLg84kjIY1jm4GEgkElBq\"},{\"file_id\":\"1rw5Av3-gTXazcTX_nlw0xyss3ILoqgFc\",\"file_name\":\"Utilization_1-MB.pdf\",\"original_name\":\"1-MB.pdf\",\"view_url\":\"https:\\/\\/drive.google.com\\/file\\/d\\/1rw5Av3-gTXazcTX_nlw0xyss3ILoqgFc\\/preview\",\"download_url\":\"https:\\/\\/drive.google.com\\/uc?id=1rw5Av3-gTXazcTX_nlw0xyss3ILoqgFc&export=download\",\"size\":1054296,\"folder_id\":\"1J_VYghMpk-0zLg84kjIY1jm4GEgkElBq\"}]','2026-03-24 05:28:00','2026-04-26 15:39:57');
INSERT INTO `utilization_programs` (`id`, `research_id`, `endorsement_id`, `utilizationType`, `programTitle`, `productName`, `patentNo`, `benefitingIndustry`, `dateConducted`, `traineesCount`, `supportDocs`, `moaDocs`, `moaDocsMetadata`, `supportDocsMetadata`, `createdAt`, `updatedAt`) VALUES (4,538,551,'Patent','','Trial Only Pala','123456','Wala Man ta kabalo','0000-00-00',0,'https://drive.google.com/file/d/1Ao596bJq2Lq4d_k1a1TH7w-uzMN5ggVo/view?usp=drive_link, https://drive.google.com/file/d/1el8L5ggzWV99kyUmPCYV5T4Tm7E3psxP/preview, https://drive.google.com/file/d/1HY42H8sj_fRtMdobNeaxBGLK6FGuly3m/preview','https://drive.google.com/file/d/1iwStOpuRbcQsJ1kQv4nh5GHwrnCJGf_7/preview','[{\"file_id\":\"1iwStOpuRbcQsJ1kQv4nh5GHwrnCJGf_7\",\"file_name\":\"Utilization_MOA_Updateedddd.pdf\",\"view_url\":\"https:\\/\\/drive.google.com\\/file\\/d\\/1iwStOpuRbcQsJ1kQv4nh5GHwrnCJGf_7\\/preview\",\"size\":2934917}]','[{\"file_id\":\"1el8L5ggzWV99kyUmPCYV5T4Tm7E3psxP\",\"file_name\":\"Utilization_Support_Labado workload distribution form and memo as OIC Dionisio.pdf\",\"view_url\":\"https:\\/\\/drive.google.com\\/file\\/d\\/1el8L5ggzWV99kyUmPCYV5T4Tm7E3psxP\\/preview\",\"size\":626022},{\"file_id\":\"1HY42H8sj_fRtMdobNeaxBGLK6FGuly3m\",\"file_name\":\"Utilization_Support_Workload-Oloroso.pdf\",\"view_url\":\"https:\\/\\/drive.google.com\\/file\\/d\\/1HY42H8sj_fRtMdobNeaxBGLK6FGuly3m\\/preview\",\"size\":443500}]','2026-04-29 03:09:44','2026-04-29 03:09:44');
