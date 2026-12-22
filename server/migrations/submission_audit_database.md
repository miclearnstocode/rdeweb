# Submission Audit database

`rde_submission_audit` owns `submission_logs`, `file_upload_logs`, `submission_statistics`, `error_aggregations`, and `document_log`. The schema keeps the foreign key from `file_upload_logs` to `submission_logs`. Email delivery logs stay in the core database.

Audit writes use the existing connection, so writes made inside a research submission transaction participate in that transaction. Audit reports still join staff, account, and event data in `capsued_rdesystem`. The configured database account needs access to both schemas on the same server.

## Stage and switch

1. From the repository root, run `mysql -e "SOURCE server/migrations/2026_12_22_submission_audit_database.sql"` with the target server and migration credentials.
2. Pause audit writers for the final copy and start with an empty target. Refresh any staging snapshot if the source has changed. Run the export in a secure directory outside the repository and web root because audit data can contain user identifiers, file metadata, and request details.

   ```powershell
   mysqldump --single-transaction --quick --no-create-info --complete-insert --hex-blob --skip-triggers --skip-add-locks --skip-disable-keys --result-file=submission-audit-data.sql capsued_rdesystem submission_logs file_upload_logs submission_statistics error_aggregations document_log
   if ($LASTEXITCODE -ne 0) { throw 'Submission audit export failed' }
   mysql --database=rde_submission_audit -e "SOURCE submission-audit-data.sql"
   if ($LASTEXITCODE -ne 0) { throw 'Submission audit import failed' }
   ```

3. Compare exact row counts and verify that the target's next auto-increment values are at least the source values. Check that submission details include their upload entries.
4. Set `RDE_SUBMISSION_AUDIT_DB=rde_submission_audit` in the PHP process environment and restart PHP. Verify audit entries for successful and unsuccessful submissions before retiring any source table.

With `RDE_SUBMISSION_AUDIT_DB` unset, the application uses the source audit tables. If rolling back after new writes, reconcile audit records created in the target before switching back.
