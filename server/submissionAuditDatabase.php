<?php

function submissionAuditSchemaPrefix(): string
{
    $schema = getenv('RDE_SUBMISSION_AUDIT_DB');
    if ($schema === false || $schema === '') {
        return '';
    }

    return '`' . str_replace('`', '``', $schema) . '`.';
}
