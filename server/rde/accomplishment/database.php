<?php

function useAccomplishmentDatabase(mysqli $connection): mysqli
{
    $schema = getenv('RDE_ACCOMPLISHMENT_DB') ?: 'rde_accomplishment';
    if (!$connection->select_db($schema)) {
        throw new RuntimeException('The accomplishment database is unavailable.');
    }

    return $connection;
}

function accomplishmentCoreTable(string $schema, string $table): string
{
    return '`' . str_replace('`', '``', $schema) . '`.`' . str_replace('`', '``', $table) . '`';
}

function accomplishmentIpAssetCount(mysqli $connection, string $coreSchema): ?int
{
    $table = accomplishmentCoreTable($coreSchema, 'ip_assets');

    try {
        $result = $connection->query("SELECT COUNT(id) AS total FROM $table");
    } catch (mysqli_sql_exception $error) {
        if ($error->getCode() === 1146) {
            return null;
        }
        throw $error;
    }

    if (!$result) {
        if ($connection->errno === 1146) {
            return null;
        }
        throw new RuntimeException('Could not count IP assets.');
    }

    return (int) $result->fetch_assoc()['total'];
}
