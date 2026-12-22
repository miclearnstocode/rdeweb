# Document Workflow database

The Document Workflow database owns `approval`, `userapproval`, `documenttravel`, `communication`, `systemfiles`, `doc_request`, and `shared_docs`. The schema keeps the foreign keys from `documenttravel` to `approval` and from `shared_docs` to `doc_request`.

The PHP application can route those tables to `rde_document_workflow` on the same MySQL or MariaDB server. With `RDE_DOCUMENT_WORKFLOW_DB` unset, workflow endpoints continue using the core database. Core lookups for users, research records, and events continue using `capsued_rdesystem`. Files and Drive links remain in their current storage. A separately deployed service will need an API or projection for its core lookups.

## Stage the database and switch the application

1. From the repository root, run `mysql -e "SOURCE server/migrations/2026_12_22_document_workflow_database.sql"` with the migration account and target server settings.
2. For the final copy, pause workflow writes and use an empty target. Export and import the rows using the commands below. The local staging copy is a snapshot. Refresh it if any workflow records have changed since it was copied.
3. Compare exact row counts, verify the next auto-increment values for `approval` and `doc_request`, and confirm approved-document and shared-file links still resolve. Inspect the source counters with `SHOW TABLE STATUS` and advance any lower target counters before enabling writes.
4. Set `RDE_DOCUMENT_WORKFLOW_DB=rde_document_workflow` in the PHP process environment and restart the application. Verify a document submission, approval, travel-history entry, and share request. Keep the source tables until the new database has passed those checks.

Use a secure working directory outside the repository and web root for the export. It contains existing workflow records.

```powershell
mysqldump --single-transaction --quick --no-create-info --complete-insert --hex-blob --skip-triggers --skip-add-locks --skip-disable-keys --result-file=document-workflow-data.sql capsued_rdesystem approval userapproval documenttravel communication systemfiles doc_request shared_docs
if ($LASTEXITCODE -ne 0) { throw 'Document workflow export failed' }
mysql --database=rde_document_workflow -e "SOURCE document-workflow-data.sql"
if ($LASTEXITCODE -ne 0) { throw 'Document workflow import failed' }
```

The configured database account needs access to both schemas for the existing mixed queries. If rolling back after the first new write, reconcile changes in `rde_document_workflow` before removing the environment setting.
