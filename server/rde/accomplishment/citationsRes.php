<?php

require_once __DIR__ . '/reportApiCommon.php';

$conn = reportApiConnection();

function citationFilters(): array
{
    $clauses = [];
    $types = '';
    $values = [];

    $campus = trim((string) ($_POST['campus'] ?? ''));
    if ($campus !== '') {
        $clauses[] = 'campus = ?';
        $types .= 's';
        $values[] = $campus;
    }

    $center = trim((string) ($_POST['center'] ?? ''));
    if ($center !== '') {
        $clauses[] = 'type = ? AND location = ?';
        $types .= 'ss';
        $values[] = 'center';
        $values[] = $center;
    }

    return [$clauses ? ' WHERE ' . implode(' AND ', $clauses) : '', $types, $values];
}

function citationInput(): array
{
    $type = trim((string) ($_POST['type'] ?? ''));
    $location = trim((string) ($_POST['location'] ?? ''));
    $campus = trim((string) ($_POST['campus'] ?? ''));
    $title = trim((string) ($_POST['title'] ?? ''));
    $authors = reportApiDecodeList((string) ($_POST['authors'] ?? ''), 'authors', 100);
    $citingResearch = reportApiDecodeList((string) ($_POST['citingResearch'] ?? ''), 'citing research', 500);

    if (!in_array($type, ['campus', 'center'], true)
        || $location === ''
        || $title === ''
        || mb_strlen($location, 'UTF-8') > 255
        || mb_strlen($campus, 'UTF-8') > 255
        || mb_strlen($title, 'UTF-8') > 2000
        || !$authors) {
        reportApiRespond(422, ['success' => false, 'message' => 'Complete all required citation fields.']);
    }

    foreach ($authors as $author) {
        $authorName = is_array($author) ? ($author['name'] ?? null) : $author;
        if (!is_string($authorName) || trim($authorName) === '' || mb_strlen($authorName, 'UTF-8') > 255) {
            reportApiRespond(422, ['success' => false, 'message' => 'Enter valid author names.']);
        }
    }
    foreach ($citingResearch as $citedWork) {
        if (!is_array($citedWork)
            || !is_string($citedWork['title'] ?? null)
            || trim($citedWork['title']) === ''
            || mb_strlen($citedWork['title'], 'UTF-8') > 2000) {
            reportApiRespond(422, ['success' => false, 'message' => 'Enter a title for each citing work.']);
        }
    }

    return [
        'type' => $type,
        'location' => $location,
        'campus' => $campus,
        'title' => $title,
        'authors' => reportApiEncode($authors),
        'citing_research' => reportApiEncode($citingResearch),
        'citations' => count($citingResearch)
    ];
}

function citationList(mysqli $conn): void
{
    [$where, $types, $values] = citationFilters();
    $cursor = filter_var($_POST['cursor'] ?? 0, FILTER_VALIDATE_INT, ['options' => ['min_range' => 0]]);
    if ($cursor === false) {
        reportApiRespond(422, ['success' => false, 'message' => 'Invalid page cursor.']);
    }
    $limit = 25;

    $summaryStatement = $conn->prepare('SELECT
        COUNT(*) AS totalResearch,
        COALESCE(SUM(citations), 0) AS totalCitations,
        COALESCE(MAX(citations), 0) AS highestCitations,
        COALESCE(AVG(citations), 0) AS averageCitations,
        COALESCE(SUM(citations > 0), 0) AS withCitations,
        COALESCE(SUM(citations = 0), 0) AS withoutCitations
        FROM rde_report_citations' . $where);
    if ($types !== '') {
        $summaryStatement->bind_param($types, ...$values);
    }
    $summaryStatement->execute();
    $summary = $summaryStatement->get_result()->fetch_assoc() ?: [];
    $summaryStatement->close();

    $listStatement = $conn->prepare('SELECT id, type, location, campus, title, authors,
        citing_research, citations FROM rde_report_citations' . $where . '
        ORDER BY id DESC LIMIT ? OFFSET ?');
    $listTypes = $types . 'ii';
    $listValues = array_merge($values, [$limit + 1, $cursor]);
    $listStatement->bind_param($listTypes, ...$listValues);
    $listStatement->execute();
    $rows = $listStatement->get_result()->fetch_all(MYSQLI_ASSOC);
    $listStatement->close();

    $hasMore = count($rows) > $limit;
    if ($hasMore) {
        array_pop($rows);
    }
    $data = array_map(static function (array $row): array {
        return [
            'id' => (int) $row['id'],
            'type' => $row['type'],
            'location' => $row['location'],
            'campus' => $row['campus'],
            'center' => $row['type'] === 'center' ? $row['location'] : '',
            'title' => $row['title'],
            'authors' => reportApiDecodeStored($row['authors']),
            'citingResearch' => reportApiDecodeStored($row['citing_research']),
            'citations' => (int) $row['citations']
        ];
    }, $rows);

    reportApiRespond(200, [
        'success' => true,
        'data' => $data,
        'summary' => [
            'totalResearch' => (int) ($summary['totalResearch'] ?? 0),
            'totalCitations' => (int) ($summary['totalCitations'] ?? 0),
            'highestCitations' => (int) ($summary['highestCitations'] ?? 0),
            'averageCitations' => round((float) ($summary['averageCitations'] ?? 0), 2),
            'withCitations' => (int) ($summary['withCitations'] ?? 0),
            'withoutCitations' => (int) ($summary['withoutCitations'] ?? 0)
        ],
        'pagination' => [
            'next_cursor' => $hasMore ? (string) ($cursor + $limit) : null,
            'has_more' => $hasMore
        ]
    ]);
}

function citationSave(mysqli $conn, int $userId, bool $isUpdate): void
{
    $record = citationInput();
    $id = filter_var($_POST['id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);

    if ($isUpdate && !$id) {
        reportApiRespond(422, ['success' => false, 'message' => 'A valid citation ID is required.']);
    }

    if ($isUpdate) {
        $statement = $conn->prepare('UPDATE rde_report_citations SET
            type = ?, location = ?, campus = ?, title = ?, authors = ?, citing_research = ?, citations = ?
            WHERE id = ?');
        $statement->bind_param(
            'ssssssii',
            $record['type'],
            $record['location'],
            $record['campus'],
            $record['title'],
            $record['authors'],
            $record['citing_research'],
            $record['citations'],
            $id
        );
    } else {
        $statement = $conn->prepare('INSERT INTO rde_report_citations
            (created_by, type, location, campus, title, authors, citing_research, citations)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
        $statement->bind_param(
            'issssssi',
            $userId,
            $record['type'],
            $record['location'],
            $record['campus'],
            $record['title'],
            $record['authors'],
            $record['citing_research'],
            $record['citations']
        );
    }

    $statement->execute();
    $affectedRows = $statement->affected_rows;
    if (!$isUpdate) {
        $id = $conn->insert_id;
    }
    $statement->close();

    if ($isUpdate && $affectedRows === 0) {
        $check = $conn->prepare('SELECT id FROM rde_report_citations WHERE id = ?');
        $check->bind_param('i', $id);
        $check->execute();
        $exists = $check->get_result()->fetch_assoc();
        $check->close();
        if (!$exists) {
            reportApiRespond(404, ['success' => false, 'message' => 'Citation record not found.']);
        }
    }

    reportApiRespond($isUpdate ? 200 : 201, [
        'success' => true,
        'message' => $isUpdate ? 'Citation record updated successfully.' : 'Citation record added successfully.',
        'data' => ['id' => (int) $id]
    ]);
}

function citationDelete(mysqli $conn): void
{
    $id = filter_var($_POST['id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    if (!$id) {
        reportApiRespond(422, ['success' => false, 'message' => 'A valid citation ID is required.']);
    }

    $statement = $conn->prepare('DELETE FROM rde_report_citations WHERE id = ?');
    $statement->bind_param('i', $id);
    $statement->execute();
    $deleted = $statement->affected_rows === 1;
    $statement->close();
    if (!$deleted) {
        reportApiRespond(404, ['success' => false, 'message' => 'Citation record not found.']);
    }

    reportApiRespond(200, ['success' => true, 'message' => 'Citation record deleted successfully.']);
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    reportApiRespond(405, ['success' => false, 'message' => 'Method not allowed.']);
}

$action = (string) ($_POST['action'] ?? '');
try {
    switch ($action) {
        case 'fetch_citations':
            citationList($conn);
            break;
        case 'add_citation':
            citationSave($conn, (int) $GLOBALS['reportApiUserId'], false);
            break;
        case 'update_citation':
            citationSave($conn, (int) $GLOBALS['reportApiUserId'], true);
            break;
        case 'delete_citation':
            citationDelete($conn);
            break;
        default:
            reportApiRespond(400, ['success' => false, 'message' => 'Unknown citation action.']);
    }
} catch (Throwable $error) {
    error_log('RDE citation API failed: ' . $error->getMessage());
    reportApiRespond(500, ['success' => false, 'message' => 'The citation service is unavailable.']);
}