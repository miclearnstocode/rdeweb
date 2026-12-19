<?php

require_once __DIR__ . '/reportApiCommon.php';

$conn = reportApiConnection();

function publicationFilters(): array
{
    $clauses = [];
    $types = '';
    $values = [];

    foreach ([
        'campus' => ['type', 'campus'],
        'center' => ['type', 'center'],
        'publicationType' => ['publication_type', null],
        'refereeStatus' => ['referee_status', null]
    ] as $field => [$column, $locationType]) {
        $value = trim((string) ($_POST[$field] ?? ''));
        if ($value === '') {
            continue;
        }

        if ($field === 'campus' || $field === 'center') {
            $clauses[] = "$column = ? AND location = ?";
            $types .= 'ss';
            $values[] = $locationType;
            $values[] = $value;
        } else {
            $clauses[] = "$column = ?";
            $types .= 's';
            $values[] = $value;
        }
    }

    return [$clauses ? ' WHERE ' . implode(' AND ', $clauses) : '', $types, $values];
}

function publicationBind(mysqli_stmt $statement, string $types, array $values): void
{
    if ($types !== '') {
        $statement->bind_param($types, ...$values);
    }
}

function publicationJsonObject(string $raw, string $field): array
{
    if ($raw === '') {
        return [];
    }

    $value = json_decode($raw, true);
    if (!is_array($value) || array_is_list($value)) {
        reportApiRespond(422, ['success' => false, 'message' => "Invalid {$field} data."]);
    }
    return $value;
}

function publicationRecordInput(): array
{
    $record = [
        'type' => trim((string) ($_POST['type'] ?? '')),
        'location' => trim((string) ($_POST['location'] ?? '')),
        'title' => trim((string) ($_POST['title'] ?? '')),
        'authors' => reportApiDecodeList((string) ($_POST['authors'] ?? ''), 'authors', 100),
        'journal_name' => trim((string) ($_POST['journalName'] ?? '')),
        'issn' => trim((string) ($_POST['issn'] ?? '')),
        'volume_issue' => trim((string) ($_POST['volumeIssue'] ?? '')),
        'pages' => trim((string) ($_POST['pages'] ?? '')),
        'publication_date' => trim((string) ($_POST['publicationDate'] ?? '')),
        'doi' => trim((string) ($_POST['doi'] ?? '')),
        'publication_type' => trim((string) ($_POST['publicationType'] ?? '')),
        'referee_status' => trim((string) ($_POST['refereeStatus'] ?? '')),
        'indexing_body' => trim((string) ($_POST['indexingBody'] ?? '')),
        'website_links' => reportApiDecodeList((string) ($_POST['websiteLinks'] ?? ''), 'website links'),
        'photo' => trim((string) ($_POST['Photo'] ?? '')),
        'paper_trail_links' => publicationJsonObject((string) ($_POST['paperTrailLinks'] ?? ''), 'paper trail links'),
        'remarks' => trim((string) ($_POST['remarks'] ?? ''))
    ];

    foreach ($record['website_links'] as $link) {
        if (!is_array($link) || !is_string($link['url'] ?? null)) {
            reportApiRespond(422, ['success' => false, 'message' => 'Enter valid publication links.']);
        }
        $scheme = strtolower((string) parse_url($link['url'], PHP_URL_SCHEME));
        if (!filter_var($link['url'], FILTER_VALIDATE_URL) || !in_array($scheme, ['http', 'https'], true)) {
            reportApiRespond(422, ['success' => false, 'message' => 'Enter valid publication links.']);
        }
    }

    $required = [
        'title' => 1000,
        'journal_name' => 500,
        'location' => 255,
        'issn' => 100,
        'volume_issue' => 100,
        'pages' => 100,
        'doi' => 255,
        'indexing_body' => 255,
        'photo' => 2048,
        'remarks' => 4000
    ];
    foreach ($required as $field => $maxLength) {
        if (mb_strlen($record[$field], 'UTF-8') > $maxLength) {
            reportApiRespond(422, ['success' => false, 'message' => 'A publication field is too long.']);
        }
    }

    if (!in_array($record['type'], ['campus', 'center'], true)
        || $record['location'] === ''
        || $record['title'] === ''
        || $record['journal_name'] === ''
        || !in_array($record['publication_type'], ['National', 'International'], true)
        || !in_array($record['referee_status'], ['Refereed', 'Non-refereed'], true)
        || !$record['authors']) {
        reportApiRespond(422, ['success' => false, 'message' => 'Complete all required publication fields.']);
    }

    $date = DateTime::createFromFormat('!Y-m-d', $record['publication_date']);
    if (!$date || $date->format('Y-m-d') !== $record['publication_date']) {
        reportApiRespond(422, ['success' => false, 'message' => 'Enter a valid publication date.']);
    }

    foreach ($record['authors'] as $author) {
        if (!is_string($author) || trim($author) === '' || mb_strlen($author, 'UTF-8') > 255) {
            reportApiRespond(422, ['success' => false, 'message' => 'Enter valid author names.']);
        }
    }

    return $record;
}

function publicationUploads(): array
{
    $allowed = [
        'pdf' => ['application/pdf'],
        'doc' => ['application/msword'],
        'docx' => ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
        'jpg' => ['image/jpeg'],
        'jpeg' => ['image/jpeg'],
        'png' => ['image/png'],
        'gif' => ['image/gif'],
        'webp' => ['image/webp']
    ];
    $uploads = [];
    $totalBytes = 0;

    foreach (['certificates', 'programs', 'photos'] as $category) {
        if (!isset($_FILES[$category])) {
            continue;
        }

        $input = $_FILES[$category];
        if (!is_array($input['name'] ?? null)) {
            reportApiRespond(422, ['success' => false, 'message' => 'Invalid attachment upload.']);
        }

        foreach ($input['name'] as $index => $originalName) {
            $error = $input['error'][$index] ?? UPLOAD_ERR_NO_FILE;
            if ($error === UPLOAD_ERR_NO_FILE) {
                continue;
            }
            if ($error !== UPLOAD_ERR_OK) {
                reportApiRespond(422, ['success' => false, 'message' => 'An attachment could not be uploaded.']);
            }

            $temporaryPath = $input['tmp_name'][$index] ?? '';
            $size = (int) ($input['size'][$index] ?? 0);
            $extension = strtolower(pathinfo((string) $originalName, PATHINFO_EXTENSION));
            if (!is_uploaded_file($temporaryPath) || $size < 1 || $size > 10485760) {
                reportApiRespond(422, ['success' => false, 'message' => 'Attachments must be no larger than 10 MB.']);
            }
            $totalBytes += $size;
            if ($totalBytes > 26214400) {
                reportApiRespond(422, ['success' => false, 'message' => 'Attachments must total no more than 25 MB.']);
            }

            $finfo = new finfo(FILEINFO_MIME_TYPE);
            $mimeType = $finfo->file($temporaryPath);
            $allowedForCategory = $category === 'photos'
                ? ['jpg', 'jpeg', 'png', 'gif', 'webp']
                : ['pdf', 'doc', 'docx'];
            if (!in_array($extension, $allowedForCategory, true)
                || !in_array($mimeType, $allowed[$extension] ?? [], true)) {
                reportApiRespond(422, ['success' => false, 'message' => 'Use PDF, DOC, DOCX, JPG, PNG, GIF or WEBP attachments.']);
            }

            $contents = file_get_contents($temporaryPath);
            if ($contents === false) {
                reportApiRespond(422, ['success' => false, 'message' => 'An attachment could not be read.']);
            }

            $name = preg_replace('/[\x00-\x1F\x7F]/', '', basename((string) $originalName));
            $uploads[] = [
                'category' => $category,
                'name' => mb_substr($name, 0, 255, 'UTF-8'),
                'mime_type' => $mimeType,
                'contents' => $contents
            ];
        }
    }

    return $uploads;
}

function publicationPaperTrailLinks(mysqli $conn, int $publicationId, array $input): array
{
    $allowedCategories = ['certificates', 'programs', 'photos'];
    $existing = [];
    if ($publicationId > 0) {
        $statement = $conn->prepare('SELECT id, category FROM rde_report_publication_attachments WHERE publication_id = ?');
        $statement->bind_param('i', $publicationId);
        $statement->execute();
        $result = $statement->get_result();
        while ($row = $result->fetch_assoc()) {
            $existing[(int) $row['id']] = $row['category'];
        }
        $statement->close();
    }

    $links = array_fill_keys($allowedCategories, []);
    $retainedIds = [];
    foreach ($allowedCategories as $category) {
        $categoryLinks = $input[$category] ?? [];
        if (!is_array($categoryLinks) || !array_is_list($categoryLinks)) {
            reportApiRespond(422, ['success' => false, 'message' => 'Invalid paper trail links.']);
        }

        foreach ($categoryLinks as $link) {
            if (!is_string($link)) {
                continue;
            }

            if (preg_match('#^/publicationFile/([1-9][0-9]*)$#', $link, $matches)) {
                $attachmentId = (int) $matches[1];
                if (($existing[$attachmentId] ?? null) === $category) {
                    $links[$category][] = $link;
                    $retainedIds[$attachmentId] = true;
                }
                continue;
            }

            $scheme = strtolower((string) parse_url($link, PHP_URL_SCHEME));
            if ($scheme === 'https' && filter_var($link, FILTER_VALIDATE_URL)) {
                $links[$category][] = $link;
            }
        }
    }

    return [$links, $retainedIds, $existing];
}

function publicationStoreUploads(mysqli $conn, int $publicationId, array $uploads, array &$links): void
{
    $statement = $conn->prepare('INSERT INTO rde_report_publication_attachments
        (publication_id, category, original_name, mime_type, file_data) VALUES (?, ?, ?, ?, ?)');
    foreach ($uploads as $upload) {
        $statement->bind_param(
            'issss',
            $publicationId,
            $upload['category'],
            $upload['name'],
            $upload['mime_type'],
            $upload['contents']
        );
        $statement->execute();
        $links[$upload['category']][] = '/publicationFile/' . $conn->insert_id;
    }
    $statement->close();
}

function publicationSave(mysqli $conn, bool $isUpdate, int $userId, int $routeId = 0): void
{
    $record = publicationRecordInput();
    $uploads = publicationUploads();
    $id = $routeId ?: (int) ($_POST['id'] ?? 0);
    if ($isUpdate && $id < 1) {
        reportApiRespond(422, ['success' => false, 'message' => 'A valid publication ID is required.']);
    }

    $conn->begin_transaction();
    try {
        if ($isUpdate) {
            $check = $conn->prepare('SELECT id FROM rde_report_publications WHERE id = ? FOR UPDATE');
            $check->bind_param('i', $id);
            $check->execute();
            if (!$check->get_result()->fetch_assoc()) {
                $check->close();
                $conn->rollback();
                reportApiRespond(404, ['success' => false, 'message' => 'Publication not found.']);
            }
            $check->close();
        }

        [$links, $retainedIds, $existingIds] = publicationPaperTrailLinks(
            $conn,
            $isUpdate ? $id : 0,
            $record['paper_trail_links']
        );
        $record['authors'] = reportApiEncode($record['authors']);
        $record['website_links'] = reportApiEncode($record['website_links']);

        if ($isUpdate) {
            $statement = $conn->prepare('UPDATE rde_report_publications SET
                type = ?, location = ?, title = ?, authors = ?, journal_name = ?, issn = ?,
                volume_issue = ?, pages = ?, publication_date = ?, doi = ?, publication_type = ?,
                referee_status = ?, indexing_body = ?, website_links = ?, photo = ?,
                paper_trail_links = ?, remarks = ? WHERE id = ?');
            $types = str_repeat('s', 17) . 'i';
            $values = [
                $record['type'], $record['location'], $record['title'], $record['authors'],
                $record['journal_name'], $record['issn'], $record['volume_issue'], $record['pages'],
                $record['publication_date'], $record['doi'], $record['publication_type'],
                $record['referee_status'], $record['indexing_body'], $record['website_links'],
                $record['photo'], reportApiEncode($links), $record['remarks'], $id
            ];
            $statement->bind_param($types, ...$values);
            $statement->execute();
            $statement->close();
        } else {
            $statement = $conn->prepare('INSERT INTO rde_report_publications
                (created_by, type, location, title, authors, journal_name, issn, volume_issue, pages,
                 publication_date, doi, publication_type, referee_status, indexing_body, website_links,
                 photo, paper_trail_links, remarks)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
            $types = 'i' . str_repeat('s', 17);
            $values = [
                $userId, $record['type'], $record['location'], $record['title'], $record['authors'],
                $record['journal_name'], $record['issn'], $record['volume_issue'], $record['pages'],
                $record['publication_date'], $record['doi'], $record['publication_type'],
                $record['referee_status'], $record['indexing_body'], $record['website_links'],
                $record['photo'], reportApiEncode($links), $record['remarks']
            ];
            $statement->bind_param($types, ...$values);
            $statement->execute();
            $id = (int) $conn->insert_id;
            $statement->close();
        }

        publicationStoreUploads($conn, $id, $uploads, $links);
        if ($isUpdate) {
            foreach ($existingIds as $attachmentId => $category) {
                if (!isset($retainedIds[$attachmentId])) {
                    $deleteAttachment = $conn->prepare('DELETE FROM rde_report_publication_attachments WHERE id = ? AND publication_id = ?');
                    $deleteAttachment->bind_param('ii', $attachmentId, $id);
                    $deleteAttachment->execute();
                    $deleteAttachment->close();
                }
            }
        }

        $serializedLinks = reportApiEncode($links);
        $updateLinks = $conn->prepare('UPDATE rde_report_publications SET paper_trail_links = ? WHERE id = ?');
        $updateLinks->bind_param('si', $serializedLinks, $id);
        $updateLinks->execute();
        $updateLinks->close();
        $conn->commit();
    } catch (Throwable $error) {
        $conn->rollback();
        error_log('RDE publication save failed: ' . $error->getMessage());
        reportApiRespond(500, ['success' => false, 'message' => 'The publication could not be saved.']);
    }

    reportApiRespond($isUpdate ? 200 : 201, [
        'success' => true,
        'message' => $isUpdate ? 'Publication updated successfully.' : 'Publication added successfully.',
        'data' => ['id' => $id]
    ]);
}

function publicationList(mysqli $conn): void
{
    [$where, $types, $values] = publicationFilters();
    $cursor = filter_var($_POST['cursor'] ?? 0, FILTER_VALIDATE_INT, ['options' => ['min_range' => 0]]);
    if ($cursor === false) {
        reportApiRespond(422, ['success' => false, 'message' => 'Invalid page cursor.']);
    }
    $limit = 25;

    $summaryStatement = $conn->prepare("SELECT
        COUNT(*) AS totalPublications,
        SUM(publication_type = 'National') AS national,
        SUM(publication_type = 'International') AS international,
        SUM(referee_status = 'Refereed') AS refereed,
        SUM(referee_status = 'Non-refereed') AS nonRefereed,
        SUM(indexing_body LIKE '%Scopus%') AS scopusIndexed,
        SUM(indexing_body LIKE '%Web of Science%' OR indexing_body LIKE '%WOS%') AS wosIndexed
        FROM rde_report_publications" . $where);
    publicationBind($summaryStatement, $types, $values);
    $summaryStatement->execute();
    $summary = $summaryStatement->get_result()->fetch_assoc() ?: [];
    $summaryStatement->close();

    $authorsStatement = $conn->prepare('SELECT authors FROM rde_report_publications' . $where);
    publicationBind($authorsStatement, $types, $values);
    $authorsStatement->execute();
    $authorsResult = $authorsStatement->get_result();
    $uniqueAuthors = [];
    while ($row = $authorsResult->fetch_assoc()) {
        foreach (reportApiDecodeStored($row['authors']) as $author) {
            if (is_string($author) && trim($author) !== '') {
                $uniqueAuthors[mb_strtolower(trim($author), 'UTF-8')] = true;
            }
        }
    }
    $authorsStatement->close();

    $listStatement = $conn->prepare('SELECT id, type, location, title, authors, journal_name, issn,
        volume_issue, pages, publication_date, doi, publication_type, referee_status, indexing_body,
        website_links, photo, paper_trail_links, remarks
        FROM rde_report_publications' . $where . ' ORDER BY id DESC LIMIT ? OFFSET ?');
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
            'title' => $row['title'],
            'authors' => array_map(
                static fn(string $author): array => ['name' => $author],
                reportApiDecodeStored($row['authors'])
            ),
            'journalName' => $row['journal_name'],
            'issn' => $row['issn'],
            'volumeIssue' => $row['volume_issue'],
            'pages' => $row['pages'],
            'publicationDate' => $row['publication_date'],
            'doi' => $row['doi'],
            'publicationType' => $row['publication_type'],
            'refereeStatus' => $row['referee_status'],
            'indexingBody' => $row['indexing_body'],
            'websiteLinks' => reportApiDecodeStored($row['website_links']),
            'Photo' => $row['photo'],
            'paperTrailLinks' => reportApiDecodeStored($row['paper_trail_links']),
            'remarks' => $row['remarks']
        ];
    }, $rows);

    $total = (int) ($summary['totalPublications'] ?? 0);
    reportApiRespond(200, [
        'success' => true,
        'data' => $data,
        'summary' => [
            'totalPublications' => $total,
            'totalAuthors' => count($uniqueAuthors),
            'national' => (int) ($summary['national'] ?? 0),
            'international' => (int) ($summary['international'] ?? 0),
            'refereed' => (int) ($summary['refereed'] ?? 0),
            'nonRefereed' => (int) ($summary['nonRefereed'] ?? 0),
            'scopusIndexed' => (int) ($summary['scopusIndexed'] ?? 0),
            'wosIndexed' => (int) ($summary['wosIndexed'] ?? 0)
        ],
        'pagination' => [
            'next_cursor' => $hasMore ? (string) ($cursor + $limit) : null,
            'has_more' => $hasMore
        ]
    ]);
}

function publicationDelete(mysqli $conn): void
{
    $id = filter_var($_POST['id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    if (!$id) {
        reportApiRespond(422, ['success' => false, 'message' => 'A valid publication ID is required.']);
    }

    $statement = $conn->prepare('DELETE FROM rde_report_publications WHERE id = ?');
    $statement->bind_param('i', $id);
    $statement->execute();
    $deleted = $statement->affected_rows === 1;
    $statement->close();

    if (!$deleted) {
        reportApiRespond(404, ['success' => false, 'message' => 'Publication not found.']);
    }
    reportApiRespond(200, ['success' => true, 'message' => 'Publication deleted successfully.']);
}

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET') {
    $attachmentId = filter_var($id ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    if (!$attachmentId) {
        reportApiRespond(404, ['success' => false, 'message' => 'Attachment not found.']);
    }

    $statement = $conn->prepare('SELECT original_name, mime_type, file_data
        FROM rde_report_publication_attachments WHERE id = ?');
    $statement->bind_param('i', $attachmentId);
    $statement->execute();
    $file = $statement->get_result()->fetch_assoc();
    $statement->close();
    if (!$file) {
        reportApiRespond(404, ['success' => false, 'message' => 'Attachment not found.']);
    }

    $safeName = preg_replace('/[^A-Za-z0-9._-]/', '_', $file['original_name']);
    header('Content-Type: ' . $file['mime_type']);
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: private, no-store');
    $disposition = strpos($file['mime_type'], 'image/') === 0 ? 'inline' : 'attachment';
    header('Content-Disposition: ' . $disposition . '; filename="' . $safeName . '"');
    header('Content-Length: ' . strlen($file['file_data']));
    echo $file['file_data'];
    exit();
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    reportApiRespond(405, ['success' => false, 'message' => 'Method not allowed.']);
}

$action = (string) ($_POST['action'] ?? '');
$routeId = filter_var($id ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]) ?: 0;

try {
    switch ($action) {
        case 'fetch_publications':
            publicationList($conn);
            break;
        case 'add_publication':
            publicationSave($conn, false, (int) $GLOBALS['reportApiUserId']);
            break;
        case 'update_publication':
            publicationSave($conn, true, (int) $GLOBALS['reportApiUserId'], $routeId);
            break;
        case 'delete_publication':
            publicationDelete($conn);
            break;
        default:
            reportApiRespond(400, ['success' => false, 'message' => 'Unknown publication action.']);
    }
} catch (Throwable $error) {
    error_log('RDE publication API failed: ' . $error->getMessage());
    reportApiRespond(500, ['success' => false, 'message' => 'The publication service is unavailable.']);
}