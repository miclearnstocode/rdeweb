<?php

require_once __DIR__ . '/database.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function reportResponse(int $code, array $body): void {
    http_response_code($code);
    echo json_encode($body, JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}
$accountId = filter_var($_SESSION['userId'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
$role = $_SESSION['userType'] ?? '';
$isChair = ($_SESSION['isResearchChair'] ?? false) === true;
$isOffice = $role === 'RDEOFFICE' && !$isChair;
$name = trim((string) ($_SESSION['userFulname'] ?? '')) ?: (string) ($_SESSION['userName'] ?? '');
$isLoggedIn = ($_SESSION['login'] ?? false) === true;
session_write_close();

if (!$isLoggedIn || !$accountId || (!$isOffice && !$isChair && $role !== 'CAPSUUSERS')) {
    reportResponse(403, ['message' => 'Sign in with an authorized account.']);
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST' || ($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'XMLHttpRequest') {
    reportResponse(400, ['message' => 'Invalid report request.']);
}

$action = $_POST['action'] ?? '';
if (!in_array($action, ['list', 'submit', 'review', 'detail'], true)) {
    reportResponse(400, ['message' => 'Unknown report action.']);
}
if (($action === 'review' && !$isOffice) || ($action === 'submit' && $isOffice)) {
    reportResponse(403, ['message' => 'You cannot perform this action.']);
}

function reportInput(string $field, int $max): string {
    $value = $_POST[$field] ?? '';
    $length = is_string($value) ? preg_match_all('/./us', trim($value)) : false;
    if ($length === false || $length > $max) {
        reportResponse(422, ['message' => 'Check the length of the report fields.']);
    }
    return trim($value);
}

function reportPayload(): array {
    $raw = $_POST['fields'] ?? '';
    $fields = is_string($raw) && strlen($raw) <= 262144 ? json_decode($raw, true) : null;
    if (!is_array($fields) || !array_is_list($fields) || !$fields || count($fields) > 240) {
        reportResponse(422, ['message' => 'Enter the report fields and keep text within 256 KB.']);
    }
    foreach ($fields as $field) {
        if (!is_array($field) || !array_is_list($field) || count($field) !== 2 ||
            !is_string($field[0]) || !is_string($field[1]) || strlen($field[0]) > 120) {
            reportResponse(422, ['message' => 'Invalid report field.']);
        }
    }

    $attachments = [];
    $total = 0;
    $uploads = $_FILES['attachments'] ?? [];
    $errors = $uploads['error'] ?? [];
    $expectedFiles = filter_var($_POST['attachment_count'] ?? 0, FILTER_VALIDATE_INT,
        ['options' => ['min_range' => 0, 'max_range' => 20]]);
    if ($expectedFiles === false || !is_array($errors) || count($errors) !== $expectedFiles) {
        reportResponse(422, ['message' => 'One or more attachments did not upload. Submit up to 20 files.']);
    }
    foreach ($errors as $index => $error) {
        $size = $uploads['size'][$index];
        $temporaryPath = $uploads['tmp_name'][$index];
        $total += $size;
        if ($error !== UPLOAD_ERR_OK || $size > 2097152 || $total > 4194304 || !is_uploaded_file($temporaryPath)) {
            reportResponse(422, ['message' => 'Use attachments up to 2 MB each and 4 MB in total.']);
        }
        $bytes = file_get_contents($temporaryPath);
        if ($bytes === false) {
            reportResponse(422, ['message' => 'An attachment could not be read. Attach it again.']);
        }
        $attachments[] = ['name' => basename($uploads['name'][$index]), 'content' => base64_encode($bytes)];
    }
    return [$raw, json_encode($attachments, JSON_INVALID_UTF8_SUBSTITUTE | JSON_THROW_ON_ERROR)];
}

try {
    require_once __DIR__ . '/../../db.php';
    useAccomplishmentDatabase($conn);
    $conn->set_charset('utf8mb4');
    $conn->query("CREATE TABLE IF NOT EXISTS accomplishment_report_submissions (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        submitter_id BIGINT UNSIGNED NOT NULL,
        submitter_role ENUM('faculty', 'research_chair') NOT NULL,
        submitter_name VARCHAR(255) NOT NULL,
        title VARCHAR(200) NOT NULL,
        reporting_period VARCHAR(100) NOT NULL,
        details TEXT NOT NULL,
        status ENUM('pending', 'accepted', 'rejected') NOT NULL DEFAULT 'pending',
        rejection_reason TEXT NULL,
        reviewed_by BIGINT UNSIGNED NULL,
        reviewed_at DATETIME NULL,
        submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX (submitter_role, submitter_id, id),
        INDEX (status, id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

    $conn->query("CREATE TABLE IF NOT EXISTS accomplishment_report_payloads (
        submission_id BIGINT UNSIGNED PRIMARY KEY,
        category VARCHAR(32) NOT NULL,
        form_fields MEDIUMTEXT NOT NULL,
        FOREIGN KEY (submission_id) REFERENCES accomplishment_report_submissions(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

    $conn->query("CREATE TABLE IF NOT EXISTS accomplishment_report_attachment_chunks (
        submission_id BIGINT UNSIGNED NOT NULL,
        chunk_index INT UNSIGNED NOT NULL,
        content MEDIUMTEXT NOT NULL,
        PRIMARY KEY (submission_id, chunk_index),
        FOREIGN KEY (submission_id) REFERENCES accomplishment_report_payloads(submission_id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

    $submitterRole = $isChair ? 'research_chair' : 'faculty';

    if ($action === 'list') {
        $fields = 'r.id, r.submitter_name, r.submitter_role, r.title, r.reporting_period, r.details, r.status,
            r.rejection_reason, r.reviewed_at, r.submitted_at, p.category';
        $source = 'accomplishment_report_submissions r LEFT JOIN accomplishment_report_payloads p ON p.submission_id = r.id';
        if ($isOffice) {
            $reports = $conn->query("SELECT $fields FROM $source ORDER BY r.status, r.id DESC");
        } else {
            $statement = $conn->prepare("SELECT $fields FROM $source WHERE r.submitter_role = ? AND r.submitter_id = ? ORDER BY r.id DESC");
            $statement->bind_param('si', $submitterRole, $accountId);
            $statement->execute();
            $reports = $statement->get_result();
        }
        reportResponse(200, ['reports' => $reports->fetch_all(MYSQLI_ASSOC)]);
    }

    if ($action === 'detail') {
        $id = filter_var($_POST['id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        if (!$id) {
            reportResponse(422, ['message' => 'Invalid report.']);
        }
        $query = 'SELECT p.form_fields FROM accomplishment_report_payloads p
            INNER JOIN accomplishment_report_submissions r ON r.id = p.submission_id WHERE r.id = ?';
        if ($isOffice) {
            $statement = $conn->prepare($query);
            $statement->bind_param('i', $id);
        } else {
            $statement = $conn->prepare($query . ' AND r.submitter_role = ? AND r.submitter_id = ?');
            $statement->bind_param('isi', $id, $submitterRole, $accountId);
        }
        $statement->execute();
        $payload = $statement->get_result()->fetch_assoc();
        if (!$payload) {
            reportResponse(404, ['message' => 'Report details are unavailable.']);
        }
        $statement = $conn->prepare('SELECT content FROM accomplishment_report_attachment_chunks
            WHERE submission_id = ? ORDER BY chunk_index');
        $statement->bind_param('i', $id);
        $statement->execute();
        $chunks = $statement->get_result();
        $attachments = '';
        while ($chunk = $chunks->fetch_assoc()) {
            $attachments .= $chunk['content'];
        }
        reportResponse(200, [
            'fields' => json_decode($payload['form_fields'], true, 512, JSON_THROW_ON_ERROR),
            'attachments' => json_decode($attachments ?: '[]', true, 512, JSON_THROW_ON_ERROR)
        ]);
    }

    if ($action === 'submit') {
        $category = reportInput('category', 32);
        $categories = ['ongoing', 'completed', 'conducted', 'attended', 'igp', 'participation',
            'facilities', 'presentations', 'publications', 'citations', 'ip'];
        if ($category !== '' && !in_array($category, $categories, true)) {
            reportResponse(422, ['message' => 'Select a valid accomplishment category.']);
        }
        if ($category !== '') {
            [$formFields, $attachments] = reportPayload();
        }
        $title = reportInput('title', 200);
        $period = reportInput('period', 100);
        $details = reportInput('details', 12000);
        if ($title === '' || $period === '' || $details === '') {
            reportResponse(422, ['message' => 'Enter a title, reporting period, and accomplishment details.']);
        }
        $conn->begin_transaction();
        try {
            $statement = $conn->prepare('INSERT INTO accomplishment_report_submissions
                (submitter_id, submitter_role, submitter_name, title, reporting_period, details) VALUES (?, ?, ?, ?, ?, ?)');
            $statement->bind_param('isssss', $accountId, $submitterRole, $name, $title, $period, $details);
            $statement->execute();
            if ($category !== '') {
                $id = $conn->insert_id;
                $statement = $conn->prepare('INSERT INTO accomplishment_report_payloads
                    (submission_id, category, form_fields) VALUES (?, ?, ?)');
                $statement->bind_param('iss', $id, $category, $formFields);
                $statement->execute();
                if ($attachments !== '[]') {
                    $statement = $conn->prepare('INSERT INTO accomplishment_report_attachment_chunks
                        (submission_id, chunk_index, content) VALUES (?, ?, ?)');
                    foreach (str_split($attachments, 524288) as $index => $chunk) {
                        $statement->bind_param('iis', $id, $index, $chunk);
                        $statement->execute();
                    }
                }
            }
            $conn->commit();
        } catch (Throwable $error) {
            $conn->rollback();
            throw $error;
        }
        reportResponse(201, ['message' => 'Report submitted to the RDE Office.']);
    }

    $id = filter_var($_POST['id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    $decision = $_POST['decision'] ?? '';
    if (!$id || !in_array($decision, ['accepted', 'rejected'], true)) {
        reportResponse(422, ['message' => 'Select a valid report and decision.']);
    }
    $reason = $decision === 'rejected' ? reportInput('reason', 2000) : null;
    if ($reason === '') {
        reportResponse(422, ['message' => 'Enter the reason for rejection.']);
    }
    $statement = $conn->prepare("UPDATE accomplishment_report_submissions
        SET status = ?, rejection_reason = ?, reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP
        WHERE id = ? AND status = 'pending'");
    $statement->bind_param('ssii', $decision, $reason, $accountId, $id);
    $statement->execute();
    if ($statement->affected_rows !== 1) {
        reportResponse(409, ['message' => 'This report is no longer pending. Refresh the list to see its latest status.']);
    }
    reportResponse(200, ['message' => 'Decision saved.']);
} catch (Throwable $error) {
    error_log('Accomplishment report workflow: ' . $error->getMessage());
    reportResponse(500, ['message' => 'The report service is unavailable. Try again shortly.']);
}
