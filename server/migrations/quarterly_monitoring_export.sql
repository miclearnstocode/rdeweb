-- Quarterly Monitoring export from capsued_rdesystem. Import into an empty target schema.
-- Schema and data for nine tables. Source and target database names are never selected here.
-- The following foreign keys to researchfile and endorsement are omitted for a standalone import.
-- publications: fk_publications_endorsement references endorsement
-- publications: fk_publications_research references researchfile
-- presentation_research: presentation_research_ibfk_1 references researchfile
-- patent: fk_endorsement_id references endorsement
-- patent: fk_research_id references researchfile
-- utility_model: fk_endorsement_idUM references endorsement
-- utility_model: fk_research_idUM references researchfile
-- industrial_design: fk_endorsement_idIndus references endorsement
-- industrial_design: fk_research_idIndus references researchfile
-- research_monitoring: research_monitoring_ibfk_1 references researchfile
-- utilization_programs: fk_endorsement_idUtil references endorsement
-- utilization_programs: fk_research_idUtil references researchfile
-- Referencing columns, indexes, and existing ID values are retained.

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `publications` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `research_id` bigint(200) NOT NULL,
  `endorsement_id` bigint(200) NOT NULL,
  `title` varchar(255) NOT NULL,
  `published_title` varchar(255) NOT NULL,
  `publication_date` date NOT NULL,
  `journal_title` varchar(255) NOT NULL,
  `volume` varchar(50) DEFAULT NULL,
  `issue` varchar(50) DEFAULT NULL,
  `issn` varchar(50) NOT NULL,
  `index_type` varchar(200) NOT NULL,
  `doi` varchar(100) DEFAULT NULL,
  `publication_link` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_research_id` (`research_id`),
  KEY `idx_endorsement_id` (`endorsement_id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
INSERT INTO `publications` (`id`, `research_id`, `endorsement_id`, `title`, `published_title`, `publication_date`, `journal_title`, `volume`, `issue`, `issn`, `index_type`, `doi`, `publication_link`, `created_at`, `updated_at`) VALUES (2,490,490,'Abyan Kagulangan Eco-Tourism Development: A Discovery Center for Conservation and Promotion of Philippines Native Trees.  ','Abyan Kagulangan Eco-Tourism Development: A Discovery Center for Conservation and Promotion of Philippines Native Trees','2026-03-20','Directory of Open Access Journals','Vol. 28','Issue 2','1878-450X','wos','10.1016/j.ijgfs.2023.100456','https://doaj.org/','2026-03-19 02:39:31','2026-03-19 02:39:31');
INSERT INTO `publications` (`id`, `research_id`, `endorsement_id`, `title`, `published_title`, `publication_date`, `journal_title`, `volume`, `issue`, `issn`, `index_type`, `doi`, `publication_link`, `created_at`, `updated_at`) VALUES (3,489,489,'Hiragyan: Development of Ati Indigenous Community ','Hiragyan: Development of Ati Indigenous Community','2026-03-23','International Journal of Computer Vision','Vol. 45','Issue 3','1978-450x','Scopus','10.1007/s11263-026-12345-6','https://link.springer.com/article/10.1007/s11263-026-12345-6','2026-03-19 03:41:04','2026-03-19 04:02:22');
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `presentation_research` (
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
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
INSERT INTO `presentation_research` (`id`, `research_id`, `user_id`, `presentor`, `date_completed`, `forum_title`, `venue`, `forum_type`, `presentation_date`) VALUES (2,28,1,'Juan Dela Cruz','2026-03-20','American Thoracic Society (ATS) International Conference','USA','International','2026-03-23');
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `patent` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `senderId` int(11) DEFAULT NULL,
  `submissionStatus` enum('verified','under review','rejected') NOT NULL DEFAULT 'under review',
  `research_id` bigint(200) DEFAULT NULL,
  `endorsement_id` bigint(200) DEFAULT NULL,
  `caseNumber` varchar(255) NOT NULL,
  `technologyName` varchar(255) DEFAULT NULL,
  `inventors` text DEFAULT NULL,
  `campus` text DEFAULT NULL,
  `agent` text DEFAULT NULL,
  `applicationDate` date NOT NULL,
  `applicationNumber` varchar(50) NOT NULL,
  `publicationDate` date DEFAULT NULL,
  `status` text NOT NULL,
  `patentFormURL` text NOT NULL,
  `abstractURL` text NOT NULL,
  `claimsURL` text NOT NULL,
  `benefitingIndustry` text NOT NULL,
  `technicalDescriptionURL` text NOT NULL,
  `technicalDrawingURL` text NOT NULL,
  `photoTechnologyURL` text NOT NULL,
  `registrationNumber` int(20) DEFAULT NULL,
  `registrationDate` date DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_research_id` (`research_id`),
  KEY `fk_endorsement_id` (`endorsement_id`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
INSERT INTO `patent` (`id`, `senderId`, `submissionStatus`, `research_id`, `endorsement_id`, `caseNumber`, `technologyName`, `inventors`, `campus`, `agent`, `applicationDate`, `applicationNumber`, `publicationDate`, `status`, `patentFormURL`, `abstractURL`, `claimsURL`, `benefitingIndustry`, `technicalDescriptionURL`, `technicalDrawingURL`, `photoTechnologyURL`, `registrationNumber`, `registrationDate`) VALUES (4,NULL,'verified',490,490,'CAPSU IPMO 2026-001','Trial Technology','Juan Pusong, Cardo Dalisay','Main (Roxas)','Juan Carlos','2026-03-24','123456-78','2026-03-25','registered','https://drive.google.com/file/d/1U4j2Y9BuUtxqxfdrBfoFlCc5WRhuTL1h/preview','https://drive.google.com/file/d/1quA_4bIpG6XK3VAJEuAE7-ilYNrVGZBq/preview','https://drive.google.com/file/d/1waRZiqJ9SYQeTHibz5Iyz3KQSOE2769e/preview','','https://drive.google.com/file/d/11rjytc8yZ6xpO7rkQot21G2cqQA27L1S/preview','https://drive.google.com/file/d/15y4Yjr4ro-tKRqNp3O1B1njycSqZvSvt/preview','https://drive.google.com/file/d/1_a0gcIP3sFjsaEInWKOnBto2bD5WL6nL/preview',123,'2026-03-26');
INSERT INTO `patent` (`id`, `senderId`, `submissionStatus`, `research_id`, `endorsement_id`, `caseNumber`, `technologyName`, `inventors`, `campus`, `agent`, `applicationDate`, `applicationNumber`, `publicationDate`, `status`, `patentFormURL`, `abstractURL`, `claimsURL`, `benefitingIndustry`, `technicalDescriptionURL`, `technicalDrawingURL`, `photoTechnologyURL`, `registrationNumber`, `registrationDate`) VALUES (5,NULL,'verified',3,3,'CAPSU IPMO 2026-002','Vinegar','Juan Pusong','Pilar','Juan Tamad','2026-03-25','12345678','2026-03-26','filed','https://drive.google.com/file/d/1stydbXqEUG_8aLcu6TxtbfK22mSLO6hQ/preview','https://drive.google.com/file/d/1tWDcxbdrVuiefKPOUc3C7jIzYJpgUFol/preview','https://drive.google.com/file/d/1s-dKS7XUYJPOt5tAFZ_hFuKQYAk3yX7c/preview','','https://drive.google.com/file/d/1fzBbG-KoBmzq9Q5nJz4XH3g350BAhu1o/preview','https://drive.google.com/file/d/1ATUSDR79X9JQPQYNVVGhZHV4m7kCRTnT/preview','https://drive.google.com/file/d/12DYdrYC5UrWnqYdUipOiMWWI-8WvimZA/preview',NULL,NULL);
INSERT INTO `patent` (`id`, `senderId`, `submissionStatus`, `research_id`, `endorsement_id`, `caseNumber`, `technologyName`, `inventors`, `campus`, `agent`, `applicationDate`, `applicationNumber`, `publicationDate`, `status`, `patentFormURL`, `abstractURL`, `claimsURL`, `benefitingIndustry`, `technicalDescriptionURL`, `technicalDrawingURL`, `photoTechnologyURL`, `registrationNumber`, `registrationDate`) VALUES (6,40,'rejected',536,543,'CAPSU IPMO 2026-003','Trial Technology','Juan Pusong, Cardo Dalisay','Dayao','Juan Carlos','2026-04-14','123456-78','2026-04-21','filed','https://drive.google.com/file/d/1oYuTDuIeXZKJq0Ff9-kevhVbAoohGO1X/preview','https://drive.google.com/file/d/1UgVxqtOyw6IJEqDOMU4G1w7GfAoUbzpr/preview','https://drive.google.com/file/d/1nur2ljirlvaC6JMrbZK3WI4LsJwcv0au/preview','','https://drive.google.com/file/d/1Orap25r8EvIcgAX8CS5v0xmoYHe6-SxC/preview','https://drive.google.com/file/d/1h84fhVcR4gUFpe5G5NhuPfyj0FEpYRDT/preview','https://drive.google.com/file/d/1hn8ALYBsmRuMLYnAW-XEGMKaDbR0Vt5g/preview',NULL,NULL);
INSERT INTO `patent` (`id`, `senderId`, `submissionStatus`, `research_id`, `endorsement_id`, `caseNumber`, `technologyName`, `inventors`, `campus`, `agent`, `applicationDate`, `applicationNumber`, `publicationDate`, `status`, `patentFormURL`, `abstractURL`, `claimsURL`, `benefitingIndustry`, `technicalDescriptionURL`, `technicalDrawingURL`, `photoTechnologyURL`, `registrationNumber`, `registrationDate`) VALUES (7,NULL,'verified',538,551,'CAPSU IPMO 2026-004','Trial Patent','Juan Pusong, Cardo Dalisay','Tapaz','Michael Estorque','2026-04-20','123456-78','2026-04-29','filed','https://drive.google.com/file/d/1Ju63MISifP10v_hd6xqNztJkiHPfRvvG/preview','https://drive.google.com/file/d/1BEyZzaXA8U7rQMh_v3orgIFrT_g65LUz/preview','https://drive.google.com/file/d/1FGawl_pDXPfNtjeqmRcSpXDRo4yT38il/preview','Farmers of Lutod Lutod','https://drive.google.com/file/d/1xZItnmxpSJNk8lnAA7r32fpu1rGgXeRB/preview','https://drive.google.com/file/d/12RdZI7YImMTNPhwoKAckuDx_cXVxVu_5/preview','https://drive.google.com/file/d/1dYSOGc6YNlfA92Mck7wvuYB2FbTPsHz2/preview',NULL,NULL);
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `utility_model` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `senderId` int(11) DEFAULT NULL,
  `submissionStatus` enum('verified','under review','rejected') NOT NULL DEFAULT 'under review',
  `research_id` bigint(20) DEFAULT NULL,
  `endorsement_id` bigint(20) DEFAULT NULL,
  `caseNumberUM` varchar(255) NOT NULL,
  `technologyNameUM` varchar(255) DEFAULT NULL,
  `inventorsUM` text DEFAULT NULL,
  `campusUM` text DEFAULT NULL,
  `agentUM` text DEFAULT NULL,
  `applicationDateUM` date NOT NULL,
  `applicationNumberUM` varchar(50) NOT NULL,
  `publicationDateUM` date DEFAULT NULL,
  `statusUM` text NOT NULL,
  `benefitingIndustryUM` text NOT NULL,
  `patentFormURLUM` text NOT NULL,
  `abstractURLUM` text NOT NULL,
  `claimsURLUM` text NOT NULL,
  `technicalDescriptionURLUM` text NOT NULL,
  `technicalDrawingURLUM` text NOT NULL,
  `photoTechnologyURLUM` text NOT NULL,
  `registrationNumber` varchar(100) DEFAULT NULL,
  `registrationDate` date DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_research_idUM` (`research_id`),
  KEY `fk_endorsement_idUM` (`endorsement_id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
INSERT INTO `utility_model` (`id`, `senderId`, `submissionStatus`, `research_id`, `endorsement_id`, `caseNumberUM`, `technologyNameUM`, `inventorsUM`, `campusUM`, `agentUM`, `applicationDateUM`, `applicationNumberUM`, `publicationDateUM`, `statusUM`, `benefitingIndustryUM`, `patentFormURLUM`, `abstractURLUM`, `claimsURLUM`, `technicalDescriptionURLUM`, `technicalDrawingURLUM`, `photoTechnologyURLUM`, `registrationNumber`, `registrationDate`) VALUES (2,NULL,'verified',490,490,'CAPSU IPMO 2026-001','Native Tree','Juan Tamad, Joyce Ann Delfin','Sigma','Louella Dadivas','2026-03-24','12345-6789','2026-03-25','filed','','https://drive.google.com/file/d/10YeVCWgUlPXux2nJcioVITH-D1kRpuYT/preview','https://drive.google.com/file/d/1I2Zu7VVZbWsJjmBpv-uDf9pFjmHFZlcO/preview','https://drive.google.com/file/d/1en3D5Zb9HpuKFwcaj2RtzE_RNY4oMAjR/preview','https://drive.google.com/file/d/1t14erOsAmKa0kqSbQH3IZGT_zlTJ5YbM/preview','https://drive.google.com/file/d/1EdSDUYUq1CO07afHV7XVadHGHPReUYYC/preview','https://drive.google.com/file/d/1VB8cKZUUCgDOSHWamIb-9Gs2fgKzk8IA/preview',NULL,NULL);
INSERT INTO `utility_model` (`id`, `senderId`, `submissionStatus`, `research_id`, `endorsement_id`, `caseNumberUM`, `technologyNameUM`, `inventorsUM`, `campusUM`, `agentUM`, `applicationDateUM`, `applicationNumberUM`, `publicationDateUM`, `statusUM`, `benefitingIndustryUM`, `patentFormURLUM`, `abstractURLUM`, `claimsURLUM`, `technicalDescriptionURLUM`, `technicalDrawingURLUM`, `photoTechnologyURLUM`, `registrationNumber`, `registrationDate`) VALUES (3,NULL,'verified',538,551,'CAPSU IPMO 2026-002','Utility Model Trial two','Mang Juan, Mang Tomas','Mambusao','Louella Dadivas','2026-04-20','123456789','2026-04-29','registered','People of Mambusao','https://drive.google.com/file/d/1bfRgXzdC4YasnhCrzmbZyT3mVmyTCqSY/preview','https://drive.google.com/file/d/1aZcr7yEy0QqH-yBZjQznuP3a5Rfb2vay/preview','https://drive.google.com/file/d/1CEcUDTq6WY1jEKWEVrfH7s3pdMjWR3s5/preview','https://drive.google.com/file/d/1ehfFp4PCX_IoKs9SIisS3G3_yLIIiUEP/preview','https://drive.google.com/file/d/1fXV0utKPt6RSXOIuHo3vq-gp3mU6UVqH/preview','https://drive.google.com/file/d/1Cy_ZV0sbaF7hWiHWeo1S501cJusKH3jj/preview','123-4568','2026-04-29');
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `industrial_design` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `senderId` int(11) DEFAULT NULL,
  `submissionStatus` enum('verified','under review','rejected') NOT NULL DEFAULT 'under review',
  `research_id` bigint(20) DEFAULT NULL,
  `endorsement_id` bigint(20) DEFAULT NULL,
  `caseNumber` varchar(100) NOT NULL,
  `idTitle` text NOT NULL,
  `invertors` text NOT NULL,
  `campus` text NOT NULL,
  `agent` text NOT NULL,
  `applicationDate` date NOT NULL,
  `applicationNumber` varchar(50) DEFAULT NULL,
  `publicationDate` date NOT NULL,
  `status` text NOT NULL,
  `applicationFormURL` varchar(200) NOT NULL,
  `abstractURL` varchar(200) NOT NULL,
  `claimsURL` varchar(200) NOT NULL,
  `technicalDescriptionURL` varchar(200) NOT NULL,
  `technicalDrawingURL` varchar(200) NOT NULL,
  `photoTechnologyURL` varchar(200) NOT NULL,
  `registrationNumber` varchar(100) DEFAULT NULL,
  `registrationDate` date DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_research_idIndus` (`research_id`),
  KEY `fk_endorsement_idIndus` (`endorsement_id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
INSERT INTO `industrial_design` (`id`, `senderId`, `submissionStatus`, `research_id`, `endorsement_id`, `caseNumber`, `idTitle`, `invertors`, `campus`, `agent`, `applicationDate`, `applicationNumber`, `publicationDate`, `status`, `applicationFormURL`, `abstractURL`, `claimsURL`, `technicalDescriptionURL`, `technicalDrawingURL`, `photoTechnologyURL`, `registrationNumber`, `registrationDate`) VALUES (4,NULL,'verified',490,490,'CAPSU IPMO 2026-001','Plant Pot','Juan Tamad','Tapaz','Juan Carlos','2026-03-25','123456-78','2026-03-27','filed','https://drive.google.com/file/d/1PIlKC5Flu6Tjqq9v6tgT8oYLR0AUjxXL/preview','https://drive.google.com/file/d/1okJ07UpCNzC0IDpO5HrebIvNp1mST-AR/preview','https://drive.google.com/file/d/1itpKJ7ssLfsj0CrI99PNhFIm4j4C9YHS/preview','https://drive.google.com/file/d/1Mxfp7Yy2Q72RjkPppZxgiqiqIC6dzYXd/preview','https://drive.google.com/file/d/1a5jXUn1v7y0EiBpDeAEwHW4Kg89yCwAG/preview','https://drive.google.com/file/d/1Ow7AbX2kj6hXDiExzqFjuAMMLjugNfIe/preview',NULL,NULL);
INSERT INTO `industrial_design` (`id`, `senderId`, `submissionStatus`, `research_id`, `endorsement_id`, `caseNumber`, `idTitle`, `invertors`, `campus`, `agent`, `applicationDate`, `applicationNumber`, `publicationDate`, `status`, `applicationFormURL`, `abstractURL`, `claimsURL`, `technicalDescriptionURL`, `technicalDrawingURL`, `photoTechnologyURL`, `registrationNumber`, `registrationDate`) VALUES (5,NULL,'verified',536,543,'CAPSU IPMO 2026-002','Sample Only','Juan Tamad, Cardo Dalisay','Dayao','Michael Estorque','2026-04-20','12345678','2026-04-29','filed','https://drive.google.com/file/d/1FVM7BCjV2_b79V0A0hdSFJ0P1wG0hunw/preview','https://drive.google.com/file/d/1UQ6A2XI6LDbAM125s75yjrKOlWmA0KRb/preview','https://drive.google.com/file/d/10reWSF-L_vcQnKY6f71BHg9dNoQqfNq0/preview','https://drive.google.com/file/d/1vn16_QZzosPAntQQ8KVi9K5y8YF-W2KK/preview','https://drive.google.com/file/d/1BaWW8G7GMf-HTf_q-NBigSJ8OCmuZh2I/preview','https://drive.google.com/file/d/1nZeSy3-ohBInsTarPvAYbDLVSgwS4xew/preview',NULL,NULL);
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `copyright` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `senderId` int(11) DEFAULT NULL,
  `submissionStatus` enum('verified','under review','rejected') NOT NULL DEFAULT 'under review',
  `title` text DEFAULT NULL,
  `author` varchar(100) DEFAULT NULL,
  `campus` text DEFAULT NULL,
  `applicationDate` date NOT NULL,
  `classOfWork` longtext DEFAULT NULL,
  `status` text NOT NULL,
  `photoWorksURL` text NOT NULL,
  `copyrightFormsURL` text NOT NULL,
  `supplementalDocumentURL` text DEFAULT NULL,
  `deedAssignmentURL` text NOT NULL,
  `affidavitOwnershipURL` text NOT NULL,
  `idAuthorURL` text NOT NULL,
  `creativeWorksURL` text NOT NULL,
  `registrationNumber` varchar(100) DEFAULT NULL,
  `registrationDate` date DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
INSERT INTO `copyright` (`id`, `senderId`, `submissionStatus`, `title`, `author`, `campus`, `applicationDate`, `classOfWork`, `status`, `photoWorksURL`, `copyrightFormsURL`, `supplementalDocumentURL`, `deedAssignmentURL`, `affidavitOwnershipURL`, `idAuthorURL`, `creativeWorksURL`, `registrationNumber`, `registrationDate`) VALUES (3,NULL,'verified','Sample Two','Michael Estorque','Main (Roxas)','2026-03-25','Class A','filed','https://drive.google.com/file/d/1CkvJ5dY75b7paEQSm-RwOfxqoIm2uSm_/preview','https://drive.google.com/file/d/1YwD1shG5mv34NP5ceMb7L6Y03iKm3mKd/preview','https://drive.google.com/file/d/1HJ1RUFQkVc2R-swgBUI5YhfjjiQy-Rn1/preview','https://drive.google.com/file/d/1JiiIJ_cP4kjykEmNDdRGz3i5rwPASfny/preview','https://drive.google.com/file/d/1F3XkbW109FQDop--HxYO6ei07LvSsj0I/preview','https://drive.google.com/file/d/1Ge0-4Vm6_TQDUUP_Mq0vM9uLYjXhUq4K/preview','https://drive.google.com/file/d/1QQZP9g7ZmBpGbztGkUkASRioKL_dfZnv/preview',NULL,NULL);
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `trademark` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `senderId` int(11) DEFAULT NULL,
  `submissionStatus` enum('verified','under review','rejected') NOT NULL DEFAULT 'under review',
  `title` text NOT NULL,
  `registrant` text NOT NULL,
  `applicationDate` text NOT NULL,
  `applicationNumber` varchar(30) NOT NULL,
  `status` text NOT NULL,
  `trademarkFormURL` text NOT NULL,
  `photoTrademarkURL` text NOT NULL,
  `registrationNumber` varchar(100) DEFAULT NULL,
  `registrationDate` date DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
INSERT INTO `trademark` (`id`, `senderId`, `submissionStatus`, `title`, `registrant`, `applicationDate`, `applicationNumber`, `status`, `trademarkFormURL`, `photoTrademarkURL`, `registrationNumber`, `registrationDate`) VALUES (3,NULL,'verified','Trial Again','Tyke Bryan','2026-03-27','123456-78','registered','https://drive.google.com/file/d/1zhb_U_YfTdop9WL7ScDggdQjlu9fcYEe/preview','https://drive.google.com/file/d/1reSognrL1DJRBl0TX9525qiyDAkxsyW4/preview','123-456','2026-03-31');
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `research_monitoring` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `research_id` bigint(20) NOT NULL,
  `project_title` text NOT NULL,
  `researchers` text NOT NULL,
  `start_date` date NOT NULL,
  `fund_source` text DEFAULT NULL,
  `location` varchar(255) NOT NULL,
  `q1_completion` float DEFAULT NULL,
  `q1_status` varchar(50) DEFAULT NULL,
  `q1_remarks` text DEFAULT NULL,
  `q1_measures` text DEFAULT NULL,
  `q2_completion` float DEFAULT NULL,
  `q2_status` varchar(50) DEFAULT NULL,
  `q2_remarks` text DEFAULT NULL,
  `q2_measures` text DEFAULT NULL,
  `q3_completion` float DEFAULT NULL,
  `q3_status` varchar(50) DEFAULT NULL,
  `q3_remarks` text DEFAULT NULL,
  `q3_measures` text DEFAULT NULL,
  `q4_completion` float DEFAULT NULL,
  `q4_status` varchar(50) DEFAULT NULL,
  `q4_remarks` text DEFAULT NULL,
  `q4_measures` text DEFAULT NULL,
  `final_completion_remarks` text DEFAULT NULL,
  `official_completion_date` date DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `research_id` (`research_id`)
) ENGINE=InnoDB AUTO_INCREMENT=19 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
INSERT INTO `research_monitoring` (`id`, `research_id`, `project_title`, `researchers`, `start_date`, `fund_source`, `location`, `q1_completion`, `q1_status`, `q1_remarks`, `q1_measures`, `q2_completion`, `q2_status`, `q2_remarks`, `q2_measures`, `q3_completion`, `q3_status`, `q3_remarks`, `q3_measures`, `q4_completion`, `q4_status`, `q4_remarks`, `q4_measures`, `final_completion_remarks`, `official_completion_date`, `created_at`, `updated_at`) VALUES (1,537,'Another Sample','Mothers Choice, Montorio Michael','2026-04-30','Campus','Matangkong',20.7,'On Track','Okay pa ','Wala lang',40.1,'On Track','mayara pero di ko bal an','hay ayos lang daw',55,'On Track','Mayara ehh','hay mamahaw anay',NULL,NULL,NULL,NULL,'Ready for Official Completion','2026-05-04','2026-04-29 08:58:17','2026-05-04 06:44:22');
INSERT INTO `research_monitoring` (`id`, `research_id`, `project_title`, `researchers`, `start_date`, `fund_source`, `location`, `q1_completion`, `q1_status`, `q1_remarks`, `q1_measures`, `q2_completion`, `q2_status`, `q2_remarks`, `q2_measures`, `q3_completion`, `q3_status`, `q3_remarks`, `q3_measures`, `q4_completion`, `q4_status`, `q4_remarks`, `q4_measures`, `final_completion_remarks`, `official_completion_date`, `created_at`, `updated_at`) VALUES (11,631,'This Is A Trial','Juan Tamad, Four Five, Mang Tomas','2026-07-01','Social Science Research & Development Center (SSRDC)','',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-07-16 07:01:21','2026-07-16 07:01:21');
INSERT INTO `research_monitoring` (`id`, `research_id`, `project_title`, `researchers`, `start_date`, `fund_source`, `location`, `q1_completion`, `q1_status`, `q1_remarks`, `q1_measures`, `q2_completion`, `q2_status`, `q2_remarks`, `q2_measures`, `q3_completion`, `q3_status`, `q3_remarks`, `q3_measures`, `q4_completion`, `q4_status`, `q4_remarks`, `q4_measures`, `final_completion_remarks`, `official_completion_date`, `created_at`, `updated_at`) VALUES (12,632,'this is a trial purpose only','Tyke Linan, One two three, Juan Tamad','2026-07-01','Campus/Satellite College','',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-07-16 07:02:59','2026-07-16 07:02:59');
INSERT INTO `research_monitoring` (`id`, `research_id`, `project_title`, `researchers`, `start_date`, `fund_source`, `location`, `q1_completion`, `q1_status`, `q1_remarks`, `q1_measures`, `q2_completion`, `q2_status`, `q2_remarks`, `q2_measures`, `q3_completion`, `q3_status`, `q3_remarks`, `q3_measures`, `q4_completion`, `q4_status`, `q4_remarks`, `q4_measures`, `final_completion_remarks`, `official_completion_date`, `created_at`, `updated_at`) VALUES (13,633,'Ang Manok Ni San Pedro','Mang Kanor, Juan Tamad, Mama Mo','2026-07-01','Social Science Research & Development Center (SSRDC)','',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-07-16 07:13:45','2026-07-16 07:13:45');
INSERT INTO `research_monitoring` (`id`, `research_id`, `project_title`, `researchers`, `start_date`, `fund_source`, `location`, `q1_completion`, `q1_status`, `q1_remarks`, `q1_measures`, `q2_completion`, `q2_status`, `q2_remarks`, `q2_measures`, `q3_completion`, `q3_status`, `q3_remarks`, `q3_measures`, `q4_completion`, `q4_status`, `q4_remarks`, `q4_measures`, `final_completion_remarks`, `official_completion_date`, `created_at`, `updated_at`) VALUES (14,634,'Pangape Ta','Mang Tomas, Mang Kanor','2026-07-01','Extension (IGF/GAA)','',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-07-16 09:08:55','2026-07-16 09:08:55');
INSERT INTO `research_monitoring` (`id`, `research_id`, `project_title`, `researchers`, `start_date`, `fund_source`, `location`, `q1_completion`, `q1_status`, `q1_remarks`, `q1_measures`, `q2_completion`, `q2_status`, `q2_remarks`, `q2_measures`, `q3_completion`, `q3_status`, `q3_remarks`, `q3_measures`, `q4_completion`, `q4_status`, `q4_remarks`, `q4_measures`, `final_completion_remarks`, `official_completion_date`, `created_at`, `updated_at`) VALUES (15,635,'New Trial Title','Trial Author, Trial Co Author, Trial Presenter','2026-06-30','Self Funded','',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-07-20 02:39:55','2026-07-20 02:39:55');
INSERT INTO `research_monitoring` (`id`, `research_id`, `project_title`, `researchers`, `start_date`, `fund_source`, `location`, `q1_completion`, `q1_status`, `q1_remarks`, `q1_measures`, `q2_completion`, `q2_status`, `q2_remarks`, `q2_measures`, `q3_completion`, `q3_status`, `q3_remarks`, `q3_measures`, `q4_completion`, `q4_status`, `q4_remarks`, `q4_measures`, `final_completion_remarks`, `official_completion_date`, `created_at`, `updated_at`) VALUES (16,707,'Ang Kalabaw At ang Baka','Ivy Bermio, Tyke Brynn Luna, Ronald Almon, Trial Presenter','2026-07-01','Crop Science Research & Developement Center (CSRDC)','',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-07-22 08:20:36','2026-07-22 08:20:36');
INSERT INTO `research_monitoring` (`id`, `research_id`, `project_title`, `researchers`, `start_date`, `fund_source`, `location`, `q1_completion`, `q1_status`, `q1_remarks`, `q1_measures`, `q2_completion`, `q2_status`, `q2_remarks`, `q2_measures`, `q3_completion`, `q3_status`, `q3_remarks`, `q3_measures`, `q4_completion`, `q4_status`, `q4_remarks`, `q4_measures`, `final_completion_remarks`, `official_completion_date`, `created_at`, `updated_at`) VALUES (17,708,'Trial Proposes Titles','Trial Co Author, Trial Author, Trial Author Two, Trial Presenter','2026-07-01','Campus/Satellite College','',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-07-23 02:58:18','2026-07-23 02:58:18');
INSERT INTO `research_monitoring` (`id`, `research_id`, `project_title`, `researchers`, `start_date`, `fund_source`, `location`, `q1_completion`, `q1_status`, `q1_remarks`, `q1_measures`, `q2_completion`, `q2_status`, `q2_remarks`, `q2_measures`, `q3_completion`, `q3_status`, `q3_remarks`, `q3_measures`, `q4_completion`, `q4_status`, `q4_remarks`, `q4_measures`, `final_completion_remarks`, `official_completion_date`, `created_at`, `updated_at`) VALUES (18,709,'Maalala Mo Kaya Ito','Mang Kanor, Juan Dela Cruz, Example Presenter','2026-07-01','Extension (IGF/GAA)','',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-07-23 03:46:27','2026-07-23 03:46:27');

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
