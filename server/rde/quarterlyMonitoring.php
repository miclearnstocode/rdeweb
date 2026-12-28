<?php
error_reporting(E_ALL);
ini_set('display_errors', 0); 
ini_set('log_errors', 1);
ini_set('error_log', __DIR__ . '/drive_errors.log');

header('Content-Type: application/json; charset=utf-8');

// Start output buffering with callback to catch errors
ob_start(function($buffer) {
    // Check if the buffer contains HTML error messages
    if (strpos($buffer, '<b>Warning</b>') !== false || 
        strpos($buffer, '<b>Notice</b>') !== false ||
        strpos($buffer, '<b>Fatal error</b>') !== false) {
        
        // Log the error
        error_log("HTML error in output buffer: " . substr($buffer, 0, 500));
        
        // Return a clean JSON error
        return json_encode([
            'status' => false,
            'message' => 'Server error occurred',
            'error_type' => 'html_error_in_response'
        ]);
    }
    return $buffer;
});

// Check if session is already started before starting it
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

require_once(__DIR__ . '/../db.php');

/** @var TYPE_NAME $host */

/** @var TYPE_NAME $username */

/** @var TYPE_NAME $pass */

/** @var TYPE_NAME $dbName */

/** @var TYPE_NAME $rdeEmail */

/** @var TYPE_NAME $emailPassword */

// Database connection is available as $conn from db.php

$action = $_POST['action'] ?? '';

if (in_array($action, ['list_submissions', 'list_research', 'submit', 'review_submission', 'fetch_user_monitoring'], true)) {
    $isLoggedIn = ($_SESSION['login'] ?? false) === true;
    $accountId = filter_var($_SESSION['userId'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    $role = $_SESSION['userType'] ?? '';
    $designation = (string)($_SESSION['userDesignation'] ?? '');
    $isExtensionChair = ($_SESSION['isExtensionChair'] ?? false) === true || $role === 'EXTENSION' || stripos($designation, 'Extension Chair') !== false;
    $isCenterDirector = stripos($designation, 'Center Director') !== false;
    $isResearchChair = (($_SESSION['isResearchChair'] ?? false) === true || stripos($designation, 'Research Chair') !== false) && !$isCenterDirector;
    $isChair = $isResearchChair || $isExtensionChair || $isCenterDirector;
    $isOffice = $role === 'RDEOFFICE' && !$isChair;
    $submitterRole = $isExtensionChair
        ? 'extension_chair'
        : ($isCenterDirector
            ? 'center_director'
            : ($isResearchChair ? 'research_chair' : 'faculty'));
    $name = trim((string)($_SESSION['userFulname'] ?? '')) ?: (string)($_SESSION['userName'] ?? '');
    $center = trim((string)($_SESSION['userCenter'] ?? ''));

    if (!$isLoggedIn || !$accountId || (!$isOffice && !$isChair && $role !== 'CAPSUUSERS')) {
        echo json_encode(['success' => false, 'message' => 'Sign in with an authorized account']);
        exit;
    }

    $conn->query("CREATE TABLE IF NOT EXISTS quarterly_monitoring_submissions (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        research_id INT NOT NULL,
        submitter_id BIGINT UNSIGNED NOT NULL,
        submitter_role VARCHAR(32) NOT NULL,
        submitter_name VARCHAR(255) NOT NULL,
        quarter ENUM('Q1','Q2','Q3','Q4') NOT NULL,
        year SMALLINT UNSIGNED NOT NULL,
        start_date DATE NULL,
        location VARCHAR(255) NULL,
        fund_source VARCHAR(255) NULL,
        completion DECIMAL(5,2) NULL,
        status_value VARCHAR(100) NULL,
        remarks TEXT NULL,
        measures TEXT NULL,
        submission_status ENUM('pending','accepted','rejected') NOT NULL DEFAULT 'pending',
        rejection_reason TEXT NULL,
        reviewed_by BIGINT UNSIGNED NULL,
        reviewed_at DATETIME NULL,
        submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX research_quarter (research_id, quarter, year),
        INDEX submission_status (submission_status, id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

    $roleColumn = $conn->query("SHOW COLUMNS FROM quarterly_monitoring_submissions LIKE 'submitter_role'")->fetch_assoc();
    if ($roleColumn && stripos((string)($roleColumn['Type'] ?? ''), 'enum(') !== false) {
        $conn->query("ALTER TABLE quarterly_monitoring_submissions MODIFY COLUMN submitter_role VARCHAR(32) NOT NULL");
    }

    if ($action === 'list_research') {
        if ($isOffice) {
            echo json_encode(['success' => false, 'message' => 'RDE staff review submissions from this page']);
            exit;
        }

        $research = [];
        if ($isChair) {
            if ($center === '') {
                echo json_encode(['success' => true, 'research' => []]);
                exit;
            }
            $statement = $conn->prepare("SELECT rf.id, rf.title, rf.author, rf.category, rf.center
                FROM researchfile rf
                INNER JOIN event_list el ON rf.event_id = el.id
                WHERE (el.name LIKE '%In-House Review%' OR el.name LIKE '%In House Review%')
                  AND (rf.center = ? OR rf.center LIKE ? OR rf.senderid = ?)
                ORDER BY rf.id DESC");
            $centerLike = '%' . $center . '%';
            $statement->bind_param('ssi', $center, $centerLike, $accountId);
        } else {
            $statement = $conn->prepare("SELECT rf.id, rf.title, rf.author, rf.category, rf.center
                FROM researchfile rf
                INNER JOIN event_list el ON rf.event_id = el.id
                WHERE (el.name LIKE '%In-House Review%' OR el.name LIKE '%In House Review%')
                  AND (rf.senderid = ? OR TRIM(LOWER(rf.author)) = TRIM(LOWER(?)))
                ORDER BY rf.id DESC");
            $statement->bind_param('is', $accountId, $name);
        }
        $statement->execute();
        $result = $statement->get_result();
        while ($row = $result->fetch_assoc()) {
            $research[] = $row;
        }
        echo json_encode(['success' => true, 'research' => $research]);
        exit;
    }

    if ($action === 'list_submissions') {
        $fields = "s.id, s.research_id, s.submitter_name, s.submitter_role, s.quarter, s.year,
            s.start_date, s.location, s.fund_source, s.completion, s.status_value, s.remarks, s.measures,
            s.submission_status, s.rejection_reason, s.reviewed_at, s.submitted_at,
            rf.title, rf.author";
        $source = "quarterly_monitoring_submissions s
            INNER JOIN researchfile rf ON rf.id = s.research_id";
        if ($isOffice) {
            $query = "SELECT $fields FROM $source ORDER BY FIELD(s.submission_status,'pending','accepted','rejected'), s.id DESC";
            $result = $conn->query($query);
        } else {
            $query = "SELECT $fields FROM $source WHERE s.submitter_role = ? AND s.submitter_id = ? ORDER BY s.id DESC";
            $statement = $conn->prepare($query);
            $statement->bind_param('si', $submitterRole, $accountId);
            $statement->execute();
            $result = $statement->get_result();
        }
        $submissions = $result->fetch_all(MYSQLI_ASSOC);
        echo json_encode(['success' => true, 'submissions' => $submissions]);
        exit;
    }

    if ($action === 'submit') {
        if ($isOffice) {
            echo json_encode(['success' => false, 'message' => 'RDE staff cannot submit monitoring data']);
            exit;
        }
        $researchId = filter_var($_POST['research_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        $quarter = $_POST['quarter'] ?? '';
        $year = filter_var($_POST['year'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 2000, 'max_range' => 2100]]);
        $completion = isset($_POST['completion']) && $_POST['completion'] !== ''
            ? filter_var($_POST['completion'], FILTER_VALIDATE_FLOAT)
            : null;
        $statusValue = trim((string)($_POST['status_value'] ?? ''));
        $remarks = trim((string)($_POST['remarks'] ?? ''));
        $measures = trim((string)($_POST['measures'] ?? ''));
        $startDate = trim((string)($_POST['start_date'] ?? ''));
        $location = trim((string)($_POST['location'] ?? ''));
        $fundSource = trim((string)($_POST['fund_source'] ?? ''));
        if (!$researchId || !in_array($quarter, ['Q1','Q2','Q3','Q4'], true) || !$year) {
            echo json_encode(['success' => false, 'message' => 'Select a project, quarter, and year']);
            exit;
        }
        if ($completion !== null && ($completion === false || $completion < 0 || $completion > 100)) {
            echo json_encode(['success' => false, 'message' => 'Completion must be from 0 to 100']);
            exit;
        }

        $ownership = $conn->prepare("SELECT rf.id
            FROM researchfile rf
            INNER JOIN event_list el ON rf.event_id = el.id
            WHERE rf.id = ?
              AND (el.name LIKE '%In-House Review%' OR el.name LIKE '%In House Review%')
              AND " . ($isChair ? "(rf.center = ? OR rf.center LIKE ? OR rf.senderid = ?)" : "(rf.senderid = ? OR TRIM(LOWER(rf.author)) = TRIM(LOWER(?)))"));
        if ($isChair) {
            $centerLike = '%' . $center . '%';
            $ownership->bind_param('issi', $researchId, $center, $centerLike, $accountId);
        } else {
            $ownership->bind_param('iis', $researchId, $accountId, $name);
        }
        $ownership->execute();
        if (!$ownership->get_result()->fetch_assoc()) {
            echo json_encode(['success' => false, 'message' => 'You cannot submit monitoring data for this project']);
            exit;
        }

        $duplicate = $conn->prepare("SELECT id FROM quarterly_monitoring_submissions
            WHERE research_id = ? AND quarter = ? AND year = ? AND submission_status = 'pending'
            LIMIT 1");
        $duplicate->bind_param('isi', $researchId, $quarter, $year);
        $duplicate->execute();
        if ($duplicate->get_result()->fetch_assoc()) {
            echo json_encode(['success' => false, 'message' => 'This quarter already has a pending submission']);
            exit;
        }

        $statement = $conn->prepare("INSERT INTO quarterly_monitoring_submissions
            (research_id, submitter_id, submitter_role, submitter_name, quarter, year,
             start_date, location, fund_source, completion, status_value, remarks, measures)
            VALUES (?, ?, ?, ?, ?, ?, NULLIF(?, ''), NULLIF(?, ''), NULLIF(?, ''), ?, NULLIF(?, ''), NULLIF(?, ''), NULLIF(?, ''))");
        $statement->bind_param('iisssisssdsss', $researchId, $accountId, $submitterRole, $name, $quarter, $year,
            $startDate, $location, $fundSource, $completion, $statusValue, $remarks, $measures);
        $res = $statement->execute();
        echo json_encode(['success' => $res, 'message' => $res ? 'Quarterly data submitted to the RDE Office' : 'Submission failed']);
        exit;
    }

    if ($action === 'review_submission') {
        if (!$isOffice) {
            echo json_encode(['success' => false, 'message' => 'Only RDE staff can review submissions']);
            exit;
        }
        $id = filter_var($_POST['id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        $decision = $_POST['decision'] ?? '';
        $reason = trim((string)($_POST['reason'] ?? ''));
        if (!$id || !in_array($decision, ['accepted','rejected'], true)) {
            echo json_encode(['success' => false, 'message' => 'Select a valid submission and decision']);
            exit;
        }
        if ($decision === 'rejected' && $reason === '') {
            echo json_encode(['success' => false, 'message' => 'Enter a rejection reason']);
            exit;
        }

        $statement = $conn->prepare("SELECT * FROM quarterly_monitoring_submissions
            WHERE id = ? AND submission_status = 'pending'");
        $statement->bind_param('i', $id);
        $statement->execute();
        $submission = $statement->get_result()->fetch_assoc();
        if (!$submission) {
            echo json_encode(['success' => false, 'message' => 'This submission is no longer pending']);
            exit;
        }

        $conn->begin_transaction();
        try {
            $review = $conn->prepare("UPDATE quarterly_monitoring_submissions
                SET submission_status = ?, rejection_reason = NULLIF(?, ''), reviewed_by = ?, reviewed_at = NOW()
                WHERE id = ? AND submission_status = 'pending'");
            $review->bind_param('ssii', $decision, $reason, $accountId, $id);
            $review->execute();
            if ($review->affected_rows !== 1) {
                throw new RuntimeException('This submission is no longer pending');
            }

            if ($decision === 'accepted') {
                $qPrefix = strtolower($submission['quarter']);
                $completionCol = $qPrefix . '_completion';
                $statusCol = $qPrefix . '_status';
                $remarksCol = $qPrefix . '_remarks';
                $measuresCol = $qPrefix . '_measures';
                $researchId = (int)$submission['research_id'];
                $meta = $conn->prepare("SELECT title, author, coauthor, date_started FROM researchfile WHERE id = ?");
                $meta->bind_param('i', $researchId);
                $meta->execute();
                $metaData = $meta->get_result()->fetch_assoc();

                $check = $conn->prepare("SELECT id FROM research_monitoring WHERE research_id = ?");
                $check->bind_param('i', $researchId);
                $check->execute();
                $exists = $check->get_result()->fetch_assoc();
                $startDate = $submission['start_date'] ?: ($metaData['date_started'] ?? date('Y-m-d'));
                $location = $submission['location'] ?: '';
                $fundSource = $submission['fund_source'] ?: '';
                $completion = $submission['completion'];
                $statusValue = $submission['status_value'];
                $remarks = $submission['remarks'];
                $measures = $submission['measures'];

                if ($exists) {
                    $update = $conn->prepare("UPDATE research_monitoring SET
                        start_date = COALESCE(NULLIF(?, ''), start_date),
                        location = COALESCE(NULLIF(?, ''), location),
                        fund_source = COALESCE(NULLIF(?, ''), fund_source),
                        $completionCol = ?, $statusCol = ?, $remarksCol = ?, $measuresCol = ?
                        WHERE research_id = ?");
                    $update->bind_param('sssdsssi', $startDate, $location, $fundSource, $completion, $statusValue, $remarks, $measures, $researchId);
                    $update->execute();
                } else {
                    $projectTitle = $metaData['title'] ?? 'Untitled Project';
                    $researcherNames = [ucwords(strtolower(trim($metaData['author'] ?? '')))];
                    $coauthors = json_decode($metaData['coauthor'] ?? '', true);
                    if (is_array($coauthors)) {
                        foreach ($coauthors as $coauthor) {
                            if (trim((string)$coauthor) !== '') {
                                $researcherNames[] = ucwords(strtolower(trim($coauthor)));
                            }
                        }
                    }
                    $researchers = implode(', ', array_filter($researcherNames));
                    $insert = $conn->prepare("INSERT INTO research_monitoring
                        (research_id, project_title, researchers, start_date, location, fund_source,
                         $completionCol, $statusCol, $remarksCol, $measuresCol)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
                    $insert->bind_param('issssdssss', $researchId, $projectTitle, $researchers, $startDate, $location,
                        $fundSource, $completion, $statusValue, $remarks, $measures);
                    $insert->execute();
                }
            }
            $conn->commit();
            echo json_encode(['success' => true, 'message' => 'Decision saved']);
        } catch (Throwable $error) {
            $conn->rollback();
            error_log('Quarterly submission review failed: ' . $error->getMessage());
            echo json_encode(['success' => false, 'message' => 'Decision could not be saved']);
        }
        exit;
    }
}

if ($action === 'fetch_user_monitoring') {
    $accountId = (int)($_SESSION['userId'] ?? 0);
    $isChair = ($_SESSION['isResearchChair'] ?? false) === true;
    if (($_SESSION['userType'] ?? '') === 'RDEOFFICE' && !$isChair) {
        echo json_encode(['success' => false, 'message' => 'RDE staff review reports from the Monitoring screen']);
        exit;
    }
    $userName = trim((string)($_SESSION['userFulname'] ?? '')) ?: (string)($_SESSION['userName'] ?? '');
    $userCenter = trim((string)($_SESSION['userCenter'] ?? ''));
    $quarter = $_POST['quarter'] ?? 'Q1';
    $year = filter_var($_POST['year'] ?? date('Y'), FILTER_VALIDATE_INT, ['options' => ['min_range' => 2000, 'max_range' => 2100]]);
    $search = trim((string)($_POST['search'] ?? ''));
    $category = trim((string)($_POST['category'] ?? ''));
    $center = trim((string)($_POST['center'] ?? ''));
    $campus = trim((string)($_POST['campus'] ?? ''));
    $cursor = filter_var($_POST['cursor'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    $direction = ($_POST['direction'] ?? 'next') === 'prev' ? 'prev' : 'next';
    $limit = 20;

    if (!$year || !in_array($quarter, ['Q1', 'Q2', 'Q3', 'Q4'], true)) {
        echo json_encode(['success' => false, 'message' => 'Select a valid quarter and year']);
        exit;
    }

    $where = ["(el.name LIKE '%In-House Review%' OR el.name LIKE '%In House Review%')", 'YEAR(el.date) = ?'];
    $params = [$year];
    $types = 'i';
    if ($isChair) {
        if ($userCenter === '') {
            $where[] = '1 = 0';
        } else {
            $where[] = '(rf.center = ? OR rf.center LIKE ?)';
            $params[] = $userCenter;
            $params[] = '%' . $userCenter . '%';
            $types .= 'ss';
        }
    } else {
        $where[] = '(rf.senderid = ? OR TRIM(LOWER(rf.author)) = TRIM(LOWER(?)))';
        $params[] = $accountId;
        $params[] = $userName;
        $types .= 'is';
    }
    if ($search !== '') {
        $where[] = '(rf.title LIKE ? OR rf.author LIKE ? OR rf.coauthor LIKE ?)';
        $searchLike = '%' . $search . '%';
        array_push($params, $searchLike, $searchLike, $searchLike);
        $types .= 'sss';
    }
    if ($category !== '' && $category !== 'All Categories') {
        $where[] = 'rf.category = ?';
        $params[] = $category;
        $types .= 's';
    }
    if ($center !== '' && $center !== 'All Centers') {
        $where[] = 'rf.center LIKE ?';
        $params[] = '%' . $center . '%';
        $types .= 's';
    }
    if ($campus !== '' && $campus !== 'All Campuses') {
        $where[] = 'rf.campus = ?';
        $params[] = $campus;
        $types .= 's';
    }
    $baseWhere = implode(' AND ', $where);
    $baseParams = $params;
    $baseTypes = $types;
    if ($cursor) {
        $where[] = $direction === 'next' ? 'rf.id < ?' : 'rf.id > ?';
        $params[] = $cursor;
        $types .= 'i';
    }
    $order = $direction === 'next' ? 'DESC' : 'ASC';
    $query = "SELECT rf.id, rf.title, rf.author, rf.coauthor, rf.date_started, rf.category, rf.center, rf.campus,
            rm.location, rm.start_date AS monitor_start_date, rm.fund_source,
            rm.q1_completion, rm.q1_status, rm.q1_remarks, rm.q1_measures,
            rm.q2_completion, rm.q2_status, rm.q2_remarks, rm.q2_measures,
            rm.q3_completion, rm.q3_status, rm.q3_remarks, rm.q3_measures,
            rm.q4_completion, rm.q4_status, rm.q4_remarks, rm.q4_measures, rm.official_completion_date
        FROM researchfile rf
        INNER JOIN event_list el ON rf.event_id = el.id
        LEFT JOIN research_monitoring rm ON rf.id = rm.research_id
        WHERE " . implode(' AND ', $where) . "
        ORDER BY rf.id $order LIMIT " . ($limit + 1);
    $statement = $conn->prepare($query);
    if ($types !== '') $statement->bind_param($types, ...$params);
    $statement->execute();
    $result = $statement->get_result();
    $rows = [];
    while ($row = $result->fetch_assoc()) $rows[] = $row;
    $hasMore = count($rows) > $limit;
    if ($hasMore) array_pop($rows);
    if ($direction === 'prev') $rows = array_reverse($rows);

    $totalStatement = $conn->prepare("SELECT COUNT(*) AS total FROM researchfile rf
        INNER JOIN event_list el ON rf.event_id = el.id WHERE $baseWhere");
    if ($baseTypes !== '') $totalStatement->bind_param($baseTypes, ...$baseParams);
    $totalStatement->execute();
    $total = (int)($totalStatement->get_result()->fetch_assoc()['total'] ?? 0);

    $submitterId = $accountId;
    $submissionStatement = $conn->prepare("SELECT research_id, start_date, location, fund_source, completion,
        status_value, remarks, measures, submission_status, rejection_reason
        FROM quarterly_monitoring_submissions
        WHERE submitter_id = ? AND quarter = ? AND year = ?
        ORDER BY id DESC");
    $submissionStatement->bind_param('isi', $submitterId, $quarter, $year);
    $submissionStatement->execute();
    $submissionResult = $submissionStatement->get_result();
    $submissions = [];
    while ($submission = $submissionResult->fetch_assoc()) {
        if (!isset($submissions[$submission['research_id']])) {
            $submissions[$submission['research_id']] = $submission;
        }
    }

    $data = [];
    foreach ($rows as $row) {
        $researchers = [ucwords(strtolower(trim($row['author'] ?? '')))];
        $coauthors = json_decode($row['coauthor'] ?? '', true);
        if (is_array($coauthors)) {
            foreach ($coauthors as $coauthor) {
                if (trim((string)$coauthor) !== '') $researchers[] = ucwords(strtolower(trim($coauthor)));
            }
        } elseif (trim((string)($row['coauthor'] ?? '')) !== '' && $row['coauthor'] !== '[]') {
            $researchers[] = ucwords(strtolower(trim($row['coauthor'])));
        }
        $item = [
            'id' => $row['id'],
            'title' => $row['title'],
            'researchers' => implode(', ', array_filter($researchers)),
            'startDate' => $row['monitor_start_date'] ?: $row['date_started'],
            'category' => $row['category'],
            'center' => $row['center'],
            'campus' => $row['campus'],
            'location' => $row['location'] ?? '—',
            'fundSource' => $row['fund_source'] ?? '—',
            'readyForSymposium' => !empty($row['official_completion_date']),
            'submissionStatus' => 'not_submitted',
            'rejectionReason' => '',
            'quarters' => []
        ];
        foreach (['q1', 'q2', 'q3', 'q4'] as $prefix) {
            $item['quarters'][$prefix] = [
                'completion' => $row[$prefix . '_completion'],
                'status' => $row[$prefix . '_status'],
                'remarks' => $row[$prefix . '_remarks'],
                'measures' => $row[$prefix . '_measures']
            ];
        }
        $submission = $submissions[$row['id']] ?? null;
        if ($submission) {
            $item['submissionStatus'] = $submission['submission_status'];
            $item['rejectionReason'] = $submission['rejection_reason'] ?? '';
            $item['startDate'] = $submission['start_date'] ?: $item['startDate'];
            $item['location'] = $submission['location'] ?: $item['location'];
            $item['fundSource'] = $submission['fund_source'] ?: $item['fundSource'];
            $item['quarters'][strtolower($quarter)] = [
                'completion' => $submission['completion'],
                'status' => $submission['status_value'],
                'remarks' => $submission['remarks'],
                'measures' => $submission['measures']
            ];
        }
        $data[] = $item;
    }
    $nextCursor = !empty($data) ? $data[count($data) - 1]['id'] : null;
    echo json_encode([
        'success' => true,
        'data' => $data,
        'pagination' => ['has_more' => $hasMore, 'next_cursor' => $nextCursor],
        'summary' => ['totalOngoing' => $total, 'completed' => 0, 'publications' => 0, 'presentations' => 0, 'assets' => 0, 'collaborations' => 0, 'activityConducted' => $total]
    ]);
    exit;
}

if (in_array($action, ['fetch', 'search_monitoring', 'save', 'markReadyForSymposium'], true)) {
    $isOfficeStaff = ($_SESSION['login'] ?? false) === true
        && ($_SESSION['userType'] ?? '') === 'RDEOFFICE'
        && ($_SESSION['isResearchChair'] ?? false) !== true;
    if (!$isOfficeStaff) {
        http_response_code(403);
        echo json_encode(['success' => false, 'message' => 'Only RDE staff can access this monitoring action']);
        exit;
    }
}

if ($action === 'fetch' || $action === 'search_monitoring') {
    $cursor = $_POST['cursor'] ?? null;
    $direction = $_POST['direction'] ?? 'next';
    $search = $_POST['search'] ?? null;
    $year = $_POST['year'] ?? null;
    $category = $_POST['category'] ?? null;
    $center = $_POST['center'] ?? null;
    $campus = $_POST['campus'] ?? null;
    $limit = 20;

    $whereClauses = ["(el.name LIKE '%In-House Review%' OR el.name LIKE '%In House Review%')"];
    $params = [];
    $types = "";

    if ($year && $year !== 'All') {
        $whereClauses[] = "YEAR(el.date) = ?";
        $params[] = $year;
        $types .= "i";
    }

    if ($search) {
        $whereClauses[] = "(rf.title LIKE ? OR rf.author LIKE ? OR rf.coauthor LIKE ?)";
        $searchParam = "%$search%";
        $params[] = $searchParam;
        $params[] = $searchParam;
        $params[] = $searchParam;
        $types .= "sss";
    }

    // Center to Category mapping
    $centerMapping = [
        "Crop Science Research & Developement Center (CSRDC)" => ["Natural / Biological"],
        "Livestock Research & Development Center (LRDC)" => ["Natural / Biological"],
        "Fisheries Research & Development Center (FRDC)" => ["Natural / Biological"],
        "Food and Industrial Technology Research & Development Center (FITRDC)" => ["Food"],
        "Social Science Research & Development Center (SSRDC)" => ["Social Science"],
        "Machinery and Agricultural Technology Engineering Center (MATEC)" => ["Industrial", "Engineering", "Information Technology", "Development", "Agricultural Machinery"],
        "Coconut Research and Development Center (Coco RDC)" => ["Natural / Biological"],
        "Extension (Extension)" => ["Extension"]
    ];

    if ($category && $category !== 'All' && $category !== 'All Categories') {
        $categoryList = explode(',', $category);
        if (count($categoryList) > 1) {
            $placeholders = implode(',', array_fill(0, count($categoryList), '?'));
            $whereClauses[] = "rf.category IN ($placeholders)";
            foreach ($categoryList as $cat) {
                $params[] = trim($cat);
                $types .= "s";
            }
        } else {
            $whereClauses[] = "rf.category = ?";
            $params[] = $category;
            $types .= "s";
        }
    }

    if ($center && $center !== 'All' && $center !== 'All Centers') {
        $centerCode = $center;
        if (preg_match('/\(([^)]+)\)/', $center, $matches)) {
            $centerCode = $matches[1];
        }

        $mappedCategories = $centerMapping[$center] ?? [];
        
        if (!empty($mappedCategories)) {
            $placeholders = implode(',', array_fill(0, count($mappedCategories), '?'));
            $whereClauses[] = "((rf.center = ? OR rf.center = ? OR rf.center LIKE ? OR rf.center IS NULL OR rf.center = '') AND rf.category IN ($placeholders))";
            $params[] = $center;
            $params[] = $centerCode;
            $params[] = "%$centerCode%";
            $types .= "sss";
            foreach ($mappedCategories as $cat) {
                $params[] = $cat;
                $types .= "s";
            }
        } else {
            if ($centerCode !== $center) {
                $whereClauses[] = "(rf.center = ? OR rf.center = ? OR rf.center LIKE ?)";
                $params[] = $center;
                $params[] = $centerCode;
                $params[] = "%$centerCode%";
                $types .= "sss";
            } else {
                $whereClauses[] = "rf.center = ?";
                $params[] = $center;
                $types .= "s";
            }
        }
    }

    if ($campus && $campus !== 'All' && $campus !== 'All Campuses') {
        $whereClauses[] = "rf.campus = ?";
        $params[] = $campus;
        $types .= "s";
    }

    $baseWhereSql = implode(" AND ", $whereClauses);
    $baseParams = $params;
    $baseTypes = $types;

    if ($cursor) {
        $whereClauses[] = $direction === 'next' ? "rf.id < ?" : "rf.id > ?";
        $params[] = $cursor;
        $types .= "i";
    }

    $whereSql = implode(" AND ", $whereClauses);
    $orderSql = $direction === 'next' ? "DESC" : "ASC";

    $query = "SELECT 
                rf.id,
                rf.title,
                rf.author,
                rf.coauthor,
                rf.date_started,
                rf.category,
                rf.center,
                rf.campus,
                rm.location,
                rm.start_date as monitor_start_date,
                rm.fund_source,
                rm.q1_completion, rm.q1_status, rm.q1_remarks, rm.q1_measures,
                rm.q2_completion, rm.q2_status, rm.q2_remarks, rm.q2_measures,
                rm.q3_completion, rm.q3_status, rm.q3_remarks, rm.q3_measures,
                rm.q4_completion, rm.q4_status, rm.q4_remarks, rm.q4_measures,
                rm.official_completion_date
            FROM researchfile rf
            INNER JOIN event_list el ON rf.event_id = el.id
            LEFT JOIN research_monitoring rm ON rf.id = rm.research_id
            WHERE $whereSql
            ORDER BY rf.id $orderSql
            LIMIT " . ($limit + 1);

    $stmt = $conn->prepare($query);
    if ($types) {
        $stmt->bind_param($types, ...$params);
    }
    $stmt->execute();
    $result = $stmt->get_result();
    $data = [];

    while ($row = $result->fetch_assoc()) {
        $researcherList = [ucwords(strtolower(trim($row['author'])))];
        $coauthorData = json_decode($row['coauthor'], true);
        if (is_array($coauthorData)) {
            foreach ($coauthorData as $ca) {
                if (!empty(trim($ca))) {
                    $researcherList[] = ucwords(strtolower(trim($ca)));
                }
            }
        } elseif (!empty(trim($row['coauthor'])) && $row['coauthor'] !== '[]') {
             $researcherList[] = ucwords(strtolower(trim($row['coauthor'])));
        }
        $researchersDisplay = implode(', ', array_filter($researcherList));

        $item = [
            'id' => $row['id'],
            'title' => $row['title'],
            'researchers' => $researchersDisplay,
            'startDate' => $row['monitor_start_date'] ?: $row['date_started'],
            'category' => $row['category'],
            'center' => $row['center'],
            'campus' => $row['campus'],
            'location' => $row['location'] ?? '—',
            'fundSource' => $row['fund_source'] ?? '—',
            'readyForSymposium' => !empty($row['official_completion_date']),
            'quarters' => [
                'q1' => [
                    'completion' => $row['q1_completion'],
                    'status' => $row['q1_status'],
                    'remarks' => $row['q1_remarks'],
                    'measures' => $row['q1_measures']
                ],
                'q2' => [
                    'completion' => $row['q2_completion'],
                    'status' => $row['q2_status'],
                    'remarks' => $row['q2_remarks'],
                    'measures' => $row['q2_measures']
                ],
                'q3' => [
                    'completion' => $row['q3_completion'],
                    'status' => $row['q3_status'],
                    'remarks' => $row['q3_remarks'],
                    'measures' => $row['q3_measures']
                ],
                'q4' => [
                    'completion' => $row['q4_completion'],
                    'status' => $row['q4_status'],
                    'remarks' => $row['q4_remarks'],
                    'measures' => $row['q4_measures']
                ]
            ]
        ];
        $data[] = $item;
    }

    $hasMore = count($data) > $limit;
    if ($hasMore) {
        array_pop($data);
    }

    if ($direction === 'prev') {
        $data = array_reverse($data);
    }

    $nextCursor = !empty($data) ? $data[count($data) - 1]['id'] : null;

    $actQuery = "SELECT COUNT(*) as total FROM researchfile rf INNER JOIN event_list el ON rf.event_id = el.id LEFT JOIN research_monitoring rm ON rf.id = rm.research_id WHERE $baseWhereSql";
    $actStmt = $conn->prepare($actQuery);
    if ($baseTypes) $actStmt->bind_param($baseTypes, ...$baseParams);
    $actStmt->execute();
    $activityCount = (int)($actStmt->get_result()->fetch_assoc()['total'] ?? 0);

    // Publications
    $pubQuery = "SELECT COUNT(id) as totalPublication FROM `rde_quarterlymonitoring`.`publications`";
    $pubStmt = $conn->prepare($pubQuery);
    $pubStmt->execute();
    $publicationsCount = (int)($pubStmt->get_result()->fetch_assoc()['totalPublication'] ?? 0);
    
    // Presentations
    // 1. University Level (Symposium + Accepted)
    $presUnivQuery = "SELECT COUNT(DISTINCT rf.id) as totalUni
                    FROM researchfile rf 
                    INNER JOIN endorsement e ON rf.endorsementid = e.id 
                    WHERE e.status = 'accepted' 
                    AND (rf.event LIKE '%Symposium%' OR rf.event LIKE '%symposium%')";
    $presUnivStmt = $conn->prepare($presUnivQuery);
    $presUnivStmt->execute();
    $univCount = (int)($presUnivStmt->get_result()->fetch_assoc()['totalUni'] ?? 0);

    // 2. External Levels (International, National, Regional)
    $presExtQuery = "SELECT COUNT(DISTINCT pr.id) as totalExt 
                     FROM `rde_quarterlymonitoring`.`presentation_research` pr
                     INNER JOIN researchfile rf ON pr.research_id = rf.id";
    $presExtStmt = $conn->prepare($presExtQuery);
    $presExtStmt->execute();
    $extCount = (int)($presExtStmt->get_result()->fetch_assoc()['totalExt'] ?? 0);
    
    $presentationsCount = $univCount + $extCount;

    // IP Assets (Aggregate from all IP tables)
    $ipAssetsCount = 0;
    $ipTables = [
        ['name' => 'patent', 'campus' => 'campus', 'date' => 'applicationDate', 'research' => 'research_id'],
        ['name' => 'utility_model', 'campus' => 'campusUM', 'date' => 'applicationDateUM', 'research' => 'research_id'],
        ['name' => 'industrial_design', 'campus' => 'campus', 'date' => 'applicationDate', 'research' => 'research_id'],
        ['name' => 'copyright', 'campus' => 'campus', 'date' => 'applicationDate', 'research' => null],
        ['name' => 'trademark', 'campus' => null, 'date' => 'applicationDate', 'research' => null]
    ];

    foreach ($ipTables as $ip) {
        $where = ["(submissionStatus = 'verified' OR submissionStatus IS NULL)"];
        $p = [];
        $t = "";

        // Apply filters manually since IP tables don't always join cleanly with rf/el
        if ($year && $year !== 'All') {
            $where[] = "YEAR({$ip['date']}) = ?";
            $p[] = $year;
            $t .= "i";
        }
        if ($campus && $campus !== 'All' && $campus !== 'All Campuses' && $ip['campus']) {
            $where[] = "{$ip['campus']} = ?";
            $p[] = $campus;
            $t .= "s";
        }

        // If it has research_id, we can also filter by category/center
        $join = "";
        if ($ip['research'] && (($category && $category !== 'All') || ($center && $center !== 'All'))) {
            $join = "INNER JOIN researchfile rf ON ip.{$ip['research']} = rf.id";
            if ($category && $category !== 'All') {
                $categoryList = explode(',', $category);
                $placeholders = implode(',', array_fill(0, count($categoryList), '?'));
                $where[] = "rf.category IN ($placeholders)";
                foreach ($categoryList as $cat) { $p[] = trim($cat); $t .= "s"; }
            }
            if ($center && $center !== 'All') {
                $where[] = "rf.center = ?";
                $p[] = $center;
                $t .= "s";
            }
        }

        $whereSqlIp = implode(" AND ", $where);
        $sql = "SELECT COUNT(*) as total FROM {$ip['name']} ip $join WHERE $whereSqlIp";
        $stmt = $conn->prepare($sql);
        if ($t) $stmt->bind_param($t, ...$p);
        $stmt->execute();
        $ipAssetsCount += (int)($stmt->get_result()->fetch_assoc()['total'] ?? 0);
    }

    // Calculate total count of research records matching filters for "X of Y records" display
    $totalQuery = "SELECT COUNT(*) as total FROM researchfile rf INNER JOIN event_list el ON rf.event_id = el.id WHERE $baseWhereSql";
    $totalStmt = $conn->prepare($totalQuery);
    if ($baseTypes) $totalStmt->bind_param($baseTypes, ...$baseParams);
    $totalStmt->execute();
    $totalOngoing = (int)($totalStmt->get_result()->fetch_assoc()['total'] ?? 0);

    $completedQuery = "SELECT COUNT(CASE WHEN final_completion_remarks = 'Ready for Official Completion' THEN 1 ELSE NULL END) as complete FROM research_monitoring";
    $completedStmt = $conn->prepare($completedQuery);
    $completedStmt->execute();
    $completed = (int)($completedStmt->get_result()->fetch_assoc()['complete'] ?? 0);

    echo json_encode([
        'success' => true,
        'data' => $data,
        'pagination' => [
            'has_more' => $hasMore,
            'next_cursor' => $nextCursor
        ],
        'summary' => [
            'totalOngoing' => $totalOngoing,
            'completed' => $completed,
            'publications' => $publicationsCount,
            'presentations' => $presentationsCount,
            'assets' => $ipAssetsCount,
            'collaborations' => 0,
            'activityConducted' => $activityCount
        ]
    ]);
} elseif ($action === 'save') {
    $researchId = $_POST['project_id'] ?? $_POST['projectId'] ?? '';
    $startDate = $_POST['startDate'] ?? null;
    $location = $_POST['location'] ?? '';
    $fundSource = $_POST['fundSource'] ?? '';
    $completion = (isset($_POST['completion']) && $_POST['completion'] !== '') ? (float)$_POST['completion'] : null;
    $status = $_POST['status'] ?? '';
    $remarks = $_POST['remarks'] ?? '';
    $measures = $_POST['measures'] ?? '';
    $quarter = $_POST['quarter'] ?? 'Q1';

    if (!$researchId) {
        echo json_encode(['success' => false, 'message' => 'Missing Project ID']);
        exit;
    }

    $qPrefix = strtolower($quarter);
    $completionCol = $qPrefix . "_completion";
    $statusCol = $qPrefix . "_status";
    $remarksCol = $qPrefix . "_remarks";
    $measuresCol = $qPrefix . "_measures";

    // Check if record exists
    $check = $conn->prepare("SELECT id, start_date, location FROM research_monitoring WHERE research_id = ?");
    $check->bind_param("i", $researchId);
    $check->execute();
    $existing = $check->get_result()->fetch_assoc();

    if ($existing) {
        $finalStartDate = $startDate ?: $existing['start_date'];
        $finalLocation = $location ?: $existing['location'];
        $finalFundSource = $fundSource ?: ($existing['fund_source'] ?? '');
        
        $update = $conn->prepare("UPDATE research_monitoring SET 
                                    start_date = ?,
                                    location = ?, 
                                    fund_source = ?,
                                    $completionCol = ?, 
                                    $statusCol = ?, 
                                    $remarksCol = ?, 
                                    $measuresCol = ? 
                                  WHERE research_id = ?");
        $update->bind_param("sssdsssi", $finalStartDate, $finalLocation, $finalFundSource, $completion, $status, $remarks, $measures, $researchId);
        $res = $update->execute();
    } else {
        // Get metadata from researchfile
        $meta = $conn->prepare("SELECT title, author, coauthor, date_started FROM researchfile WHERE id = ?");
        $meta->bind_param("i", $researchId);
        $meta->execute();
        $metaData = $meta->get_result()->fetch_assoc();
        
        $projectTitle = $metaData['title'] ?? 'Untitled Project';
        
        $researcherList = [ucwords(strtolower(trim($metaData['author'] ?? '')))];
        $coauthorData = json_decode($metaData['coauthor'] ?? '[]', true);
        if (is_array($coauthorData)) {
            foreach ($coauthorData as $ca) {
                if (!empty(trim($ca))) {
                    $researcherList[] = ucwords(strtolower(trim($ca)));
                }
            }
        }
        $researchers = implode(', ', array_filter($researcherList));
        
        $finalStartDate = $startDate ?: ($metaData['date_started'] ?? date('Y-m-d'));
        $finalLocation = $location ?: '';
        $finalFundSource = $fundSource ?: '';

        $insert = $conn->prepare("INSERT INTO research_monitoring 
                                    (research_id, project_title, researchers, start_date, location, fund_source, $completionCol, $statusCol, $remarksCol, $measuresCol) 
                                  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
        $insert->bind_param("issssdssss", $researchId, $projectTitle, $researchers, $finalStartDate, $finalLocation, $finalFundSource, $completion, $status, $remarks, $measures);
        $res = $insert->execute();
    }

    echo json_encode(['success' => $res]);
} elseif ($action === 'markReadyForSymposium') {
    $researchId = $_POST['project_id'] ?? $_POST['projectId'] ?? '';
    $isReady = $_POST['isReady'] === 'true';
    $completionDate = $isReady ? date('Y-m-d') : null;
    $remarks = $isReady ? 'Ready for Official Completion' : null;

    $update = $conn->prepare("UPDATE research_monitoring SET official_completion_date = ?, final_completion_remarks = ? WHERE research_id = ?");
    $update->bind_param("ssi", $completionDate, $remarks, $researchId);
    $res = $update->execute();

    echo json_encode(['success' => $res]);
} elseif ($action === 'fetch_years') {
    $query = "SELECT DISTINCT YEAR(date) as year 
              FROM event_list 
              WHERE name LIKE '%In-House Review%' OR name LIKE '%In House Review%' 
              ORDER BY year DESC";
    $result = $conn->query($query);
    $years = [];
    while ($row = $result->fetch_assoc()) {
        if ($row['year']) $years[] = (string)$row['year'];
    }
    echo json_encode(['success' => true, 'years' => $years]);
} else {
    echo json_encode(['success' => false, 'message' => 'Invalid Action']);
}
