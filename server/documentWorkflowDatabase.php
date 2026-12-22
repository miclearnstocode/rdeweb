<?php

function documentWorkflowSchemaPrefix(): string
{
    $schema = getenv('RDE_DOCUMENT_WORKFLOW_DB');
    if ($schema === false || $schema === '') {
        return '';
    }

    return '`' . str_replace('`', '``', $schema) . '`.';
}
