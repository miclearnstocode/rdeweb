<?php

require_once __DIR__ . '/database.php';

function reportApiRespond(int $status, array $body): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($body, JSON_INVALID_UTF8_SUBSTITUTE);
    exit();
}

function reportApiConnection(): mysqli
{
    if (session_status() === PHP_SESSION_NONE) {
        session_start();
    }

    $authorized = ($_SESSION['login'] ?? false) === true
        && ($_SESSION['userType'] ?? '') === 'RDEOFFICE';
    $GLOBALS['reportApiUserId'] = filter_var(
        $_SESSION['userId'] ?? null,
        FILTER_VALIDATE_INT,
        ['options' => ['min_range' => 1]]
    ) ?: 0;
    session_write_close();

    if (!$authorized || $GLOBALS['reportApiUserId'] < 1) {
        reportApiRespond(403, ['success' => false, 'message' => 'Sign in with an RDE Office account.']);
    }

    global $conn;
    require_once __DIR__ . '/../../db.php';

    if (!($conn instanceof mysqli) || $conn->connect_error) {
        error_log('RDE report API database connection is unavailable.');
        reportApiRespond(503, ['success' => false, 'message' => 'The report service is unavailable.']);
    }

    try {
        useAccomplishmentDatabase($conn);
    } catch (Exception $error) {
        error_log($error->getMessage());
        reportApiRespond(503, ['success' => false, 'message' => 'The report service is unavailable.']);
    }
    $conn->set_charset('utf8mb4');
    return $conn;
}

function reportApiDecodeList(string $raw, string $field, int $maxItems = 100): array
{
    if ($raw === '') {
        return [];
    }

    $value = json_decode($raw, true);
    if (!is_array($value) || !array_is_list($value) || count($value) > $maxItems) {
        reportApiRespond(422, ['success' => false, 'message' => "Invalid {$field} data."]);
    }

    return $value;
}

function reportApiEncode(array $value): string
{
    return json_encode($value, JSON_INVALID_UTF8_SUBSTITUTE | JSON_THROW_ON_ERROR);
}

function reportApiDecodeStored(string $value): array
{
    $decoded = json_decode($value, true);
    if (!is_array($decoded) || json_last_error() !== JSON_ERROR_NONE) {
        throw new UnexpectedValueException('Stored report data is invalid.');
    }

    return $decoded;
}
