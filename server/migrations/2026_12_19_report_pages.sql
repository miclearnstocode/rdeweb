CREATE TABLE IF NOT EXISTS rde_report_publications (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    created_by BIGINT UNSIGNED NOT NULL,
    type ENUM('campus', 'center') NOT NULL,
    location VARCHAR(255) NOT NULL,
    title TEXT NOT NULL,
    authors MEDIUMTEXT NOT NULL,
    journal_name VARCHAR(500) NOT NULL,
    issn VARCHAR(100) NOT NULL DEFAULT '',
    volume_issue VARCHAR(100) NOT NULL DEFAULT '',
    pages VARCHAR(100) NOT NULL DEFAULT '',
    publication_date DATE NOT NULL,
    doi VARCHAR(255) NOT NULL DEFAULT '',
    publication_type ENUM('National', 'International') NOT NULL,
    referee_status ENUM('Refereed', 'Non-refereed') NOT NULL,
    indexing_body VARCHAR(255) NOT NULL DEFAULT '',
    website_links MEDIUMTEXT NOT NULL,
    photo TEXT NOT NULL,
    paper_trail_links MEDIUMTEXT NOT NULL,
    remarks TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_rde_report_publications_location (type, location),
    KEY idx_rde_report_publications_date (publication_date),
    KEY idx_rde_report_publications_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS rde_report_publication_attachments (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    publication_id BIGINT UNSIGNED NOT NULL,
    category ENUM('certificates', 'programs', 'photos') NOT NULL,
    original_name VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    file_data LONGBLOB NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_rde_publication_attachments_publication (publication_id),
    CONSTRAINT fk_rde_publication_attachments_publication
        FOREIGN KEY (publication_id) REFERENCES rde_report_publications (id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS rde_report_citations (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    created_by BIGINT UNSIGNED NOT NULL,
    type ENUM('campus', 'center') NOT NULL,
    location VARCHAR(255) NOT NULL,
    campus VARCHAR(255) NOT NULL,
    title TEXT NOT NULL,
    authors MEDIUMTEXT NOT NULL,
    citing_research MEDIUMTEXT NOT NULL,
    citations INT UNSIGNED NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_rde_report_citations_location (type, location),
    KEY idx_rde_report_citations_campus (campus),
    KEY idx_rde_report_citations_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
