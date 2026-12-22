# Accomplishment database

The Summary of Accomplishment service will own the `rde_accomplishment` database. The local source database used to verify the migration is `capsued_rdesystem`. Substitute the configured source database and connection options when deploying elsewhere.

## Create the schema

From the repository root, run the following with the MySQL or MariaDB client. Add the target host and migration credentials as needed.

```powershell
mysql -e "SOURCE server/migrations/2026_12_22_accomplishment_database.sql"
mysql --database=rde_accomplishment -e "SOURCE server/migrations/2026_12_19_report_pages.sql"
```

## Tables to migrate

| Feature | Tables |
| --- | --- |
| Training | `conducted_trainings`, `attended_trainings` |
| Income-generating projects | `igp_research_projects` |
| Participation and exhibits | `participation_research` |
| Facilities | `lab_facility` |
| Faculty presentations | `faculty_presentations` |
| Report submissions and review | `accomplishment_report_submissions`, `accomplishment_report_payloads`, `accomplishment_report_attachment_chunks` |
| Report publications and attachments | `rde_report_publications`, `rde_report_publication_attachments` |
| Report citations | `rde_report_citations` |

The last three tables are created by the existing report-pages migration. They were absent from the inspected local source. If a deployment already has those tables, include them in its export after checking that their schemas match the target.

## Copy existing records

Skip this section for a fresh start or when the source contains only trial data.

Use an empty target for the first import and pause writes to the listed source tables during the final export and cutover. This command exports rows only, including attachment data and existing IDs. Run it from a secure working directory outside the web root and repository.

```powershell
mysqldump --single-transaction --quick --no-create-info --complete-insert --hex-blob --skip-triggers --skip-add-locks --skip-disable-keys --result-file=accomplishment-data.sql capsued_rdesystem conducted_trainings attended_trainings igp_research_projects participation_research lab_facility faculty_presentations accomplishment_report_submissions accomplishment_report_payloads accomplishment_report_attachment_chunks
if ($LASTEXITCODE -ne 0) { throw 'Accomplishment export failed' }
mysql --database=rde_accomplishment -e "SOURCE accomplishment-data.sql"
if ($LASTEXITCODE -ne 0) { throw 'Accomplishment import failed' }
```

Compare exact row counts per table between source and target. Check a submitted report and its attachment, plus a Drive-linked report record. The export carries database links and IDs. The files those links reference stay in their current storage. An import can partially complete if a statement fails. Restore a clean target before retrying, or reconcile the rows already imported. Keep source data in place during the cutover.

## Shared data and service cutover

| Dependency | Service boundary |
| --- | --- |
| `research_monitoring`, `researchfile`, `event_list` | Keep with the research and monitoring domain. The summary gets ongoing and completed counts from `/monitor`. The IGP report uses a schema-qualified `researchfile` join. Replace it with a research service lookup or projection if the databases later move to separate servers. |
| `publications` | Keep the legacy table in the research database. The summary currently adds its count to `rde_report_publications`. The service needs both counts until the legacy publication data is retired or migrated separately. |
| `ip_assets` | The summary queries this name, but the inspected local database has no such table and the repository has no matching DDL. Confirm the deployed IP data source and provide its count through the owning service before switching the summary endpoint. |
| Account IDs, roles, campuses and centers | Keep identity data with the existing application. Accomplishment records retain their existing IDs and scope values. The service must enforce the current submitter and reviewer permissions. |

Accomplishment endpoints select `rde_accomplishment` by default. Create the schema before deploying this code. The existing setting in `server/db.php` continues to select `capsued_rdesystem` for core endpoints. To override the accomplishment schema, set `RDE_ACCOMPLISHMENT_DB` in the PHP process environment and restart the application. Set it to `capsued_rdesystem` only if that source schema has all the report tables and you intend to return to it.

This deployment uses two schemas on the same MySQL or MariaDB server. The configured account needs access to both schemas for the IGP research lookup and the legacy publication count. The summary reports the IP asset count as unavailable when the core table is missing. Verify summary counts, report writes, and attachment access after enabling the configuration. If rolling back after new writes, reconcile those writes before returning to the source schema.
