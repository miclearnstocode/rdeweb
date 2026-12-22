# Messaging database

`rde_messaging` owns `convo_pair`, `chat`, and `chat_file`. These tables store conversation membership, messages, and attachment metadata. Attachment files stay at their current paths. The user directory used by messaging still reads `rdestaff`, `account_detail`, and `evaluator` from `capsued_rdesystem`.

The local `chatall` and `convo_session` tables were empty and had no application callers, so they remain outside this migration.

## Stage and switch

1. From the repository root, run `mysql -e "SOURCE server/migrations/2026_12_22_messaging_database.sql"` with the target server and migration credentials.
2. Pause messaging writes for the final copy and start with an empty target. Refresh any staging snapshot if the source has changed. Run the data export outside the repository and web root because it contains messages and attachment metadata.

   ```powershell
   mysqldump --single-transaction --quick --no-create-info --complete-insert --hex-blob --default-character-set=utf8mb4 --skip-triggers --skip-add-locks --skip-disable-keys --result-file=messaging-data.sql capsued_rdesystem convo_pair chat chat_file
   if ($LASTEXITCODE -ne 0) { throw 'Messaging export failed' }
   mysql --default-character-set=utf8mb4 --database=rde_messaging -e "SOURCE messaging-data.sql"
   if ($LASTEXITCODE -ne 0) { throw 'Messaging import failed' }
   ```

3. Compare exact row counts and verify that the target's next conversation and message IDs are at least the source values. Check message text and attachment paths.
4. Set `RDE_MESSAGING_DB=rde_messaging` in the PHP process environment and restart PHP. Verify an existing conversation, a new conversation, sending a message, and attaching and opening a file. Keep the source tables until those checks pass.

With `RDE_MESSAGING_DB` unset, the application uses the source chat tables. The configured database account needs access to both schemas on the same server. Reconcile any new messages and attachments in the target before rolling back to the source.
