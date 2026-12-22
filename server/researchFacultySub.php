<?php
require_once __DIR__ . '/submissionAuditDatabase.php';
$auditSchema = submissionAuditSchemaPrefix();

error_reporting(E_ALL);
ini_set('display_errors', 0);
ini_set('log_errors', 1);
ini_set('error_log', __DIR__ . '/drive_errors.log');

header('Content-Type: application/json; charset=utf-8');

// Start output buffering with callback to catch errors
ob_start(function ($buffer) {
    if (
        strpos($buffer, '<b>Warning</b>') !== false ||
        strpos($buffer, '<b>Notice</b>') !== false ||
        strpos($buffer, '<b>Fatal error</b>') !== false
    ) {

        // Log the error
        error_log("HTML error in output buffer: " . substr($buffer, 0, 500));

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
require_once __DIR__ . '/SubmissionLogger.php';
require_once __DIR__ . '/../config/driver_config.php';
include(__DIR__ . '/db.php');

/** @var TYPE_NAME $host */

/** @var TYPE_NAME $username */

/** @var TYPE_NAME $pass */

/** @var TYPE_NAME $dbName */

/** @var TYPE_NAME $rdeEmail */

/** @var TYPE_NAME $emailPassword */

require_once __DIR__ . '/Mailer/mailTemplate.php';
require_once __DIR__ . '/Mailer/MailSender.php';
date_default_timezone_set('Asia/Manila');
function getCenterCode($centerName)
{

    $centerMapping = [
        'Crop Science Research & Developement Center' => 'CSRDC',
        'Livestock Research & Development Center' => 'LRDC',
        'Fisheries Research & Development Center' => 'FRDC',
        'Food and Industrial Technology Research & Development Center' => 'FITRDC',
        'Social Science Research & Development Center' => 'SSRDC',
        'Machinery and Agricultural Technology Engineering Center' => 'MATEC',
        'Coconut Research and Development Center' => 'CocoRDC',
        'Extension' => 'Extension'
    ];

    if (isset($centerMapping[$centerName])) {
        return $centerMapping[$centerName];
    }

    foreach ($centerMapping as $key => $code) {
        if (strpos($centerName, substr($key, 0, 20)) !== false) {
            return $code;
        }
    }

    if (preg_match('/\(([^)]+)\)/', $centerName, $matches)) {
        $code = preg_replace('/[^a-zA-Z]/', '', $matches[1]);
        if (!empty($code)) {
            return $code;
        }
    }

    $words = explode(' ', $centerName);
    $code = '';
    foreach ($words as $word) {
        if (ctype_upper(substr($word, 0, 1))) {
            $code .= substr($word, 0, 1);
        }
    }

    return !empty($code) ? $code : 'END';
}
//for symposium
function uploadResearchToDrive($tempFilePath, $fileName, $eventName, $centerName, $category, $author, $title, $type = 'research', $isProgram = false, $isEndorsement = false, $isCertificate = false, $isLocalInHouse = false, $paperTrailNo = null, $createPerResearchFolder = false)
{
    try {
        if (!file_exists($tempFilePath)) {
            throw new Exception("Temporary file not found: $tempFilePath");
        }

        $fileSize = filesize($tempFilePath);
        if ($fileSize > 40 * 1024 * 1024) {
            throw new Exception("File too large: " . round($fileSize / 1024 / 1024, 2) . "MB");
        }

        if (!class_exists('GoogleDriveService')) {
            throw new Exception("GoogleDriveService class not found");
        }

        $drive = new GoogleDriveService();

        $cleanEventName = cleanFolderNameForDrive($eventName);
        $cleanCenterName = cleanFolderNameForDrive($centerName);
        $cleanCategoryName = cleanFolderNameForDrive($category);

        $authorParts = explode(' ', trim($author));
        $authorLastName = end($authorParts);
        $authorLastName = cleanFolderNameForDrive($authorLastName);

        // Create base folder structure: Event -> Center -> Category
        $eventFolderId = $drive->findOrCreateFolder($cleanEventName, null);
        if (!$eventFolderId)
            throw new Exception("Failed to create event folder");

        $centerFolderId = $drive->findOrCreateFolder($cleanCenterName, $eventFolderId);
        if (!$centerFolderId)
            throw new Exception("Failed to create center folder");

        $categoryFolderId = $drive->findOrCreateFolder($cleanCategoryName, $centerFolderId);
        if (!$categoryFolderId)
            throw new Exception("Failed to create category folder");

        $targetFolderId = null;
        $prefixedFileName = '';
        $entryFolderId = null;
        $entryFolderName = null;

        if ($isLocalInHouse) {
            // ===== LOCAL IN-HOUSE: Files go directly inside Category folder =====
            $targetFolderId = $categoryFolderId;

            $fileTypeSuffix = '';
            if ($isProgram) {
                $fileTypeSuffix = 'program_file';
            } elseif ($isCertificate) {
                $fileTypeSuffix = 'certificate_file';
            } elseif ($type === 'research') {
                $fileTypeSuffix = 'research_file';
            } elseif ($isEndorsement) {
                $fileTypeSuffix = 'endorsement_file';
            }

            $prefixedFileName = 'Local In House - ' . $authorLastName . ' ' . $fileTypeSuffix . '.pdf';

        } else {
            // ===== SYMPOSIUM/UNIVERSITY: Create per-research folder inside Category =====
            if ($createPerResearchFolder) {
                // Get keywords from title for folder name (first 3 words)
                $titleWords = explode(' ', trim($title));
                $titleKeywords = implode('_', array_slice($titleWords, 0, 3));
                $titleKeywords = cleanFolderNameForDrive($titleKeywords);

                // Create entry folder name: {author last name} - {title keywords}
                $entryFolderName = $authorLastName . ' - ' . $titleKeywords;
                $entryFolderName = cleanFolderNameForDrive($entryFolderName);

                // Create entry folder inside Category
                $entryFolderId = $drive->findOrCreateFolder($entryFolderName, $categoryFolderId);
                if (!$entryFolderId)
                    throw new Exception("Failed to create entry folder: $entryFolderName");

                $targetFolderId = $entryFolderId;
            } else {
                $targetFolderId = $categoryFolderId;
            }

            // Clean title for filename
            $cleanTitle = preg_replace('/[^\w\s\-]/', '', $title);
            $cleanTitle = preg_replace('/\s+/', ' ', $cleanTitle);
            $cleanTitle = trim($cleanTitle);
            if (strlen($cleanTitle) > 50) {
                $cleanTitle = substr($cleanTitle, 0, 47) . '...';
            }
            $cleanTitle = cleanFolderNameForDrive($cleanTitle);

            // Filename format
            if ($type === 'research') {
                $prefixedFileName = $cleanTitle . ' - completed research.pdf';
            } elseif ($isEndorsement) {
                $prefixedFileName = $cleanTitle . ' - endorsement letter.pdf';
            } else {
                $prefixedFileName = $fileName;
            }
        }

        if (empty($targetFolderId)) {
            throw new Exception("Failed to determine target folder");
        }

        error_log("Uploading $type file: $prefixedFileName to folder: $targetFolderId");
        $uploadResult = $drive->uploadFile($tempFilePath, $prefixedFileName, $targetFolderId);

        if (!$uploadResult['success'] || empty($uploadResult['id'])) {
            $errorMsg = $uploadResult['error'] ?? "Upload failed: No file ID returned";
            throw new Exception($errorMsg);
        }

        $drive->makeFilePublic($uploadResult['id']);

        $fileId = $uploadResult['id'];
        $embedUrl = "https://drive.google.com/file/d/{$fileId}/preview";
        $downloadUrl = "https://drive.google.com/uc?id={$fileId}&export=download";

        // Paper Trail copy for Symposium files only
        $paperTrailCopy = null;
        if (!empty($paperTrailNo) && !$isLocalInHouse) {
            $paperTrailCopy = uploadToPaperTrail(
                $tempFilePath,
                $fileName,
                $eventName,
                $author,
                $title,
                $type,
                $isProgram,
                $isEndorsement,
                $isCertificate,
                $isLocalInHouse,
                $paperTrailNo
            );

            if ($paperTrailCopy && isset($paperTrailCopy['success']) && $paperTrailCopy['success']) {
                error_log("Paper Trail copy successful for $fileName");
            } else {
                error_log("Paper Trail copy failed for $fileName: " . ($paperTrailCopy['error'] ?? 'Unknown error'));
            }
        }

        return [
            'success' => true,
            'drive_file_id' => $uploadResult['id'],
            'drive_view_url' => $embedUrl,
            'drive_download_url' => $downloadUrl,
            'drive_folder_id' => $targetFolderId,
            'drive_event_folder_id' => $eventFolderId,
            'drive_center_folder_id' => $centerFolderId,
            'drive_category_folder_id' => $categoryFolderId,
            'drive_entry_folder_id' => $entryFolderId,
            'entry_folder_name' => $entryFolderName,
            'file_size' => $uploadResult['size'] ?? 0,
            'file_name' => $prefixedFileName,
            'author_last_name' => $authorLastName,
            'paper_trail_copy' => $paperTrailCopy
        ];

    } catch (Exception $e) {
        error_log("Google Drive upload failed for $fileName: " . $e->getMessage());
        throw new Exception("Failed to upload $fileName to Google Drive: " . $e->getMessage());
    }
}
//in house
function uploadInHouseToDrive($tempFilePath, $fileName, $eventName, $centerName, $category, $author, $title, $type = 'research', $isProgram = false, $isEndorsement = false, $isCertificate = false)
{
    try {
        if (!file_exists($tempFilePath)) {
            throw new Exception("Temporary file not found: $tempFilePath");
        }

        $fileSize = filesize($tempFilePath);
        if ($fileSize > 40 * 1024 * 1024) {
            throw new Exception("File too large: " . round($fileSize / 1024 / 1024, 2) . "MB");
        }

        if (!class_exists('GoogleDriveService')) {
            throw new Exception("GoogleDriveService class not found");
        }

        $drive = new GoogleDriveService();

        $cleanEventName = cleanFolderNameForDrive($eventName);
        $cleanCenterName = cleanFolderNameForDrive($centerName);
        $cleanCategoryName = cleanFolderNameForDrive($category);

        $authorParts = explode(' ', trim($author));
        $authorLastName = end($authorParts);
        $authorLastName = cleanFolderNameForDrive($authorLastName);

        // Create base folder structure: Event -> Center -> Category
        $eventFolderId = $drive->findOrCreateFolder($cleanEventName, null);
        if (!$eventFolderId)
            throw new Exception("Failed to create event folder");

        $centerFolderId = $drive->findOrCreateFolder($cleanCenterName, $eventFolderId);
        if (!$centerFolderId)
            throw new Exception("Failed to create center folder");

        $categoryFolderId = $drive->findOrCreateFolder($cleanCategoryName, $centerFolderId);
        if (!$categoryFolderId)
            throw new Exception("Failed to create category folder");

        // Get keywords from title for folder name (first 4 words)
        $titleWords = explode(' ', trim($title));
        $titleKeywords = implode('_', array_slice($titleWords, 0, 4));
        $titleKeywords = cleanFolderNameForDrive($titleKeywords);
        if (strlen($titleKeywords) > 100) {
            $titleKeywords = substr($titleKeywords, 0, 97) . '...';
        }

        // Create entry folder name: {Author Last Name} - {Title Keywords}
        $entryFolderName = $authorLastName . ' - ' . $titleKeywords;
        $entryFolderName = cleanFolderNameForDrive($entryFolderName);

        // Create entry folder inside Category
        $entryFolderId = $drive->findOrCreateFolder($entryFolderName, $categoryFolderId);
        if (!$entryFolderId)
            throw new Exception("Failed to create entry folder: $entryFolderName");

        $targetFolderId = $entryFolderId;

        // Clean event name for filename (remove special characters)
        $cleanEventForFilename = preg_replace('/[^\w\s\-]/', '', $eventName);
        $cleanEventForFilename = preg_replace('/\s+/', '_', $cleanEventForFilename);
        $cleanEventForFilename = cleanFolderNameForDrive($cleanEventForFilename);
        
        // Clean title for filename
        $cleanTitle = preg_replace('/[^\w\s\-]/', '', $title);
        $cleanTitle = preg_replace('/\s+/', '_', $cleanTitle);
        $cleanTitle = cleanFolderNameForDrive($cleanTitle);
        if (strlen($cleanTitle) > 80) {
            $cleanTitle = substr($cleanTitle, 0, 77) . '...';
        }

        // Determine file name format: {Event Name} - {File type}.pdf
        $prefixedFileName = '';
        if ($isProgram) {
            $prefixedFileName = $cleanEventForFilename . ' - Program File.pdf';
        } elseif ($isCertificate) {
            $prefixedFileName = $cleanEventForFilename . ' - Certificate.pdf';
        } elseif ($type === 'research') {
            $prefixedFileName = $cleanEventForFilename . ' - ' . $cleanTitle . '.pdf';
        } elseif ($isEndorsement) {
            $prefixedFileName = $cleanEventForFilename . ' - Endorsement Letter.pdf';
        } else {
            $prefixedFileName = $cleanEventForFilename . ' - Document.pdf';
        }

        error_log("Uploading In-House $type file: $prefixedFileName to folder: $targetFolderId");
        $uploadResult = $drive->uploadFile($tempFilePath, $prefixedFileName, $targetFolderId);

        if (!$uploadResult['success'] || empty($uploadResult['id'])) {
            $errorMsg = $uploadResult['error'] ?? "Upload failed: No file ID returned";
            throw new Exception($errorMsg);
        }

        $drive->makeFilePublic($uploadResult['id']);

        $fileId = $uploadResult['id'];
        $embedUrl = "https://drive.google.com/file/d/{$fileId}/preview";
        $downloadUrl = "https://drive.google.com/uc?id={$fileId}&export=download";

        return [
            'success' => true,
            'drive_file_id' => $uploadResult['id'],
            'drive_view_url' => $embedUrl,
            'drive_download_url' => $downloadUrl,
            'drive_folder_id' => $targetFolderId,
            'drive_event_folder_id' => $eventFolderId,
            'drive_center_folder_id' => $centerFolderId,
            'drive_category_folder_id' => $categoryFolderId,
            'drive_entry_folder_id' => $entryFolderId,
            'entry_folder_name' => $entryFolderName,
            'file_size' => $uploadResult['size'] ?? 0,
            'file_name' => $prefixedFileName,
            'author_last_name' => $authorLastName
        ];

    } catch (Exception $e) {
        error_log("In-House Google Drive upload failed for $fileName: " . $e->getMessage());
        throw new Exception("Failed to upload $fileName to Google Drive: " . $e->getMessage());
    }
}

function cleanFolderNameForDrive($name)
{
    if (empty($name)) {
        return 'Untitled_' . time();
    }

    $clean = preg_replace('/[^\w\s\-_.,()&]/', '', $name);

    $clean = preg_replace('/\s+/', ' ', $clean);
    $clean = trim($clean);

    $clean = rtrim($clean, '.,');

    if (strlen($clean) > 200) {
        $clean = substr($clean, 0, 197) . '...';
    }

    return $clean;
}

function getResearchFileUrl($researchRecord)
{
    if (!empty($researchRecord['drive_view_url'])) {
        return [
            'url' => $researchRecord['drive_view_url'],
            'type' => 'drive',
            'download_url' => $researchRecord['drive_download_url'] ?? null,
            'file_id' => $researchRecord['drive_file_id'] ?? null
        ];
    } elseif (!empty($researchRecord['file'])) {
        return [
            'url' => $researchRecord['file'],
            'type' => 'local',
            'download_url' => $researchRecord['file'],
            'file_id' => null
        ];
    } else {
        return [
            'url' => '',
            'type' => 'none',
            'download_url' => '',
            'file_id' => null
        ];
    }
}
function checkDuplicateResearch($con, $researchData, $fileData = [])
{
    $result = [
        'isDuplicate' => false,
        'message' => '',
        'existingRecord' => null,
        'duplicateReason' => ''
    ];

    try {
        // Build query to check for existing records with same identity fields
        $query = "SELECT 
                    rf.id,
                    rf.title,
                    rf.author,
                    rf.coauthor,
                    rf.presenter,
                    rf.event_id,
                    rf.category,
                    rf.center,
                    rf.campus,
                    rf.drive_file_id,
                    rf.program_drive_file_id,
                    rf.endorsementid,
                    e.drive_file_id as endorsement_drive_file_id,
                    el.name as event_name
                  FROM researchfile rf
                  LEFT JOIN endorsement e ON rf.endorsementid = e.id
                  LEFT JOIN event_list el ON rf.event_id = el.id
                  WHERE 1=1";

        $params = [];
        $types = "";

        // Check identity fields
        if (!empty($researchData['title'])) {
            $query .= " AND rf.title = ?";
            $params[] = $researchData['title'];
            $types .= "s";
        }

        if (!empty($researchData['author'])) {
            $query .= " AND rf.author = ?";
            $params[] = $researchData['author'];
            $types .= "s";
        }

        if (isset($researchData['coauthor'])) {
            // Normalize coauthor for comparison (sort to handle different orders)
            $coauthorInput = $researchData['coauthor'];
            if (is_string($coauthorInput)) {
                $coauthorArray = json_decode($coauthorInput, true);
                if (is_array($coauthorArray)) {
                    sort($coauthorArray);
                    $coauthorInput = json_encode($coauthorArray);
                }
            }

            $query .= " AND rf.coauthor = ?";
            $params[] = $coauthorInput;
            $types .= "s";
        }

        if (!empty($researchData['presenter'])) {
            $query .= " AND rf.presenter = ?";
            $params[] = $researchData['presenter'];
            $types .= "s";
        }

        if (!empty($researchData['event_id'])) {
            $query .= " AND rf.event_id = ?";
            $params[] = $researchData['event_id'];
            $types .= "s";
        }

        if (!empty($researchData['category'])) {
            $query .= " AND rf.category = ?";
            $params[] = $researchData['category'];
            $types .= "s";
        }

        if (!empty($researchData['center'])) {
            $query .= " AND rf.center = ?";
            $params[] = $researchData['center'];
            $types .= "s";
        }

        if (!empty($researchData['campus'])) {
            $query .= " AND rf.campus = ?";
            $params[] = $researchData['campus'];
            $types .= "s";
        }

        // If no identity fields provided, return early
        if (empty($params)) {
            $result['message'] = "No identity fields provided for duplicate check";
            return $result;
        }

        // Execute identity check
        $stmt = $con->prepare($query);
        if (!$stmt) {
            throw new Exception("Prepare failed: " . $con->error);
        }

        if (!empty($params)) {
            $stmt->bind_param($types, ...$params);
        }

        $stmt->execute();
        $identityResult = $stmt->get_result();

        // Check for exact identity matches first
        if ($identityResult->num_rows > 0) {
            $existingRecord = $identityResult->fetch_assoc();
            $result['isDuplicate'] = true;
            $result['existingRecord'] = $existingRecord;
            $result['duplicateReason'] = "A research entry with the same title, author, and event already exists";
            $result['message'] = "Duplicate research entry detected. Please check existing submissions.";
            return $result;
        }

        // If no exact match, check for file-based duplicates (if file data provided)
        if (!empty($fileData)) {
            // Check for duplicate by file hashes
            if (!empty($fileData['proposal_hash']) || !empty($fileData['program_hash']) || !empty($fileData['endorsement_hash'])) {

                $fileQuery = "SELECT 
                                fh.research_id,
                                rf.id,
                                rf.title,
                                rf.author,
                                rf.drive_file_id,
                                rf.program_drive_file_id,
                                rf.endorsementid,
                                fh.file_type,
                                fh.file_hash
                              FROM file_hashes fh
                              JOIN researchfile rf ON fh.research_id = rf.id
                              WHERE 1=1";

                $fileParams = [];
                $fileTypes = "";
                $fileConditions = [];

                // Check for duplicate research/proposal file by hash
                if (!empty($fileData['proposal_hash'])) {
                    $fileConditions[] = "(fh.file_hash = ? AND fh.file_type = 'proposal')";
                    $fileParams[] = $fileData['proposal_hash'];
                    $fileTypes .= "s";
                }

                // Check for duplicate program file by hash
                if (!empty($fileData['program_hash'])) {
                    $fileConditions[] = "(fh.file_hash = ? AND fh.file_type = 'program')";
                    $fileParams[] = $fileData['program_hash'];
                    $fileTypes .= "s";
                }

                // Check for duplicate endorsement file by hash
                if (!empty($fileData['endorsement_hash'])) {
                    $fileConditions[] = "(fh.file_hash = ? AND fh.file_type = 'endorsement')";
                    $fileParams[] = $fileData['endorsement_hash'];
                    $fileTypes .= "s";
                }

                if (!empty($fileConditions)) {
                    $fileQuery .= " AND (" . implode(" OR ", $fileConditions) . ")";
                    $fileQuery .= " ORDER BY fh.created_at DESC LIMIT 1";

                    $fileStmt = $con->prepare($fileQuery);
                    if (!$fileStmt) {
                        throw new Exception("Prepare failed for file hash check: " . $con->error);
                    }

                    if (!empty($fileParams)) {
                        $fileStmt->bind_param($fileTypes, ...$fileParams);
                    }

                    $fileStmt->execute();
                    $fileResult = $fileStmt->get_result();

                    if ($fileResult->num_rows > 0) {
                        $existingFileRecord = $fileResult->fetch_assoc();
                        $result['isDuplicate'] = true;
                        $result['existingRecord'] = $existingFileRecord;

                        // Determine which file caused the duplicate
                        $fileTypeNames = [
                            'proposal' => 'research file',
                            'program' => 'program file',
                            'endorsement' => 'endorsement letter'
                        ];

                        $fileTypeName = $fileTypeNames[$existingFileRecord['file_type']] ?? 'file';
                        $status = $existingFileRecord['status'] ?? 'pending';

                        $statusMessage = '';
                        if ($status === 'pending') {
                            $statusMessage = " Your submission is still pending review.";
                        } elseif ($status === 'rejected') {
                            $statusMessage = " This entry was rejected. Please check your email for feedback before resubmitting.";
                        }

                        $result['duplicateReason'] = "Duplicate {$fileTypeName} detected for '{$existingFileRecord['title']}' by {$existingFileRecord['author']}." . $statusMessage . " Please use a different file or wait for your pending submission to be processed.";

                        $result['message'] = "Duplicate file detected. This file has been uploaded before.";
                        return $result;
                    }
                }
            }

            // Also check for endorsement ID duplicate (legacy check)
            if (!empty($fileData['endorsement_id'])) {
                $endorsementQuery = "SELECT 
                                        rf.id,
                                        rf.title,
                                        rf.author
                                     FROM researchfile rf
                                     WHERE rf.endorsementid = ?
                                     LIMIT 1";

                $endStmt = $con->prepare($endorsementQuery);
                if ($endStmt) {
                    $endStmt->bind_param("i", $fileData['endorsement_id']);
                    $endStmt->execute();
                    $endResult = $endStmt->get_result();

                    if ($endResult->num_rows > 0) {
                        $existingEndRecord = $endResult->fetch_assoc();
                        $result['isDuplicate'] = true;
                        $result['existingRecord'] = $existingEndRecord;
                        $result['duplicateReason'] = "This endorsement letter has already been used for research ID {$existingEndRecord['id']}: '{$existingEndRecord['title']}' by {$existingEndRecord['author']}";
                        $result['message'] = "Duplicate endorsement detected.";
                        return $result;
                    }
                }
            }
        }

        return $result;

    } catch (Exception $e) {
        error_log("Error in checkDuplicateResearch: " . $e->getMessage());
        $result['message'] = "Error checking for duplicates: " . $e->getMessage();
        return $result;
    }
}

function generateFileHash($filePath)
{
    if (!file_exists($filePath)) {
        return false;
    }

    // Use SHA256 for better collision resistance
    // Only hash first 1MB + last 1MB for performance with large files
    $handle = fopen($filePath, 'rb');
    if (!$handle) {
        return false;
    }

    $hashContext = hash_init('sha256');
    $fileSize = filesize($filePath);

    if ($fileSize > 2 * 1024 * 1024) { // If file > 2MB
        // Hash first 1MB
        $firstChunk = fread($handle, 1024 * 1024);
        hash_update($hashContext, $firstChunk);

        // Seek to last 1MB
        fseek($handle, -1024 * 1024, SEEK_END);
        $lastChunk = fread($handle, 1024 * 1024);
        hash_update($hashContext, $lastChunk);
    } else {
        // Hash entire file
        while (!feof($handle)) {
            $chunk = fread($handle, 8192);
            hash_update($hashContext, $chunk);
        }
    }

    fclose($handle);
    return hash_final($hashContext);
}
function getEventScopedFileHash($fileHash, $eventId)
{
    if (empty($eventId) || empty($fileHash)) {
        return $fileHash;
    }

    return hash('sha256', $eventId . '::' . $fileHash);
}
function storeFileHash($con, $researchId, $fileType, $fileHash, $eventId = null)
{
    $scopedHash = getEventScopedFileHash($fileHash, $eventId);

    $query = "INSERT IGNORE INTO file_hashes (research_id, file_type, file_hash, created_at) 
              VALUES (?, ?, ?, NOW())";

    $stmt = $con->prepare($query);
    if ($stmt) {
        $stmt->bind_param("iss", $researchId, $fileType, $scopedHash);
        $stmt->execute();
        $stmt->close();
    }
}
function checkDuplicateByFileHashAndEvent($con, $fileHash, $fileType, $eventId = null, $eventType = null)
{
    if ($eventId !== null) {
        $scopedHash = getEventScopedFileHash($fileHash, $eventId);
        $query = "SELECT rf.id as research_id, rf.title, rf.author, rf.event_id, rf.event 
                  FROM file_hashes fh 
                  JOIN researchfile rf ON fh.research_id = rf.id 
                  WHERE fh.file_type = ?
                  AND rf.event_id = ?
                  AND (fh.file_hash = ? OR fh.file_hash = ?)
                  LIMIT 1";

        $stmt = $con->prepare($query);
        if (!$stmt) {
            return null;
        }

        $stmt->bind_param("siss", $fileType, $eventId, $scopedHash, $fileHash);
    } else {
        $query = "SELECT rf.id as research_id, rf.title, rf.author, rf.event 
                  FROM file_hashes fh 
                  JOIN researchfile rf ON fh.research_id = rf.id 
                  WHERE fh.file_hash = ? 
                  AND fh.file_type = ?
                  AND rf.event = ?
                  LIMIT 1";

        $stmt = $con->prepare($query);
        if (!$stmt) {
            return null;
        }

        $stmt->bind_param("sss", $fileHash, $fileType, $eventType);
    }

    $stmt->execute();
    $result = $stmt->get_result();
    $existing = $result->fetch_assoc();
    $stmt->close();

    return $existing;
}
function checkLocalInhouseDuplicate($con, $localTitle, $mainAuthor, $eventId, $senderId) {
    $result = [
        'isDuplicate' => false,
        'existingRecord' => null,
        'message' => ''
    ];

    if (empty($localTitle) || empty($mainAuthor) || empty($eventId)) {
        $result['message'] = 'Missing required fields for duplicate check';
        return $result;
    }

    $query = "SELECT 
                li.id as local_inhouse_id,
                li.document_title,
                li.main_author,
                li.campus,
                li.category,
                li.center,
                rf.id as research_id,
                rf.senderid,
                rf.event_id,
                rf.status,
                rf.symposium_submitted
            FROM local_inhouse li
            INNER JOIN researchfile rf ON li.research_id = rf.id
            WHERE TRIM(LOWER(li.document_title)) = TRIM(LOWER(?)) 
            AND TRIM(LOWER(li.main_author)) = TRIM(LOWER(?))
            AND rf.event_id = ?
            ORDER BY rf.id DESC
            LIMIT 1";

    $stmt = $con->prepare($query);
    if (!$stmt) {
        $result['message'] = 'Prepare failed: ' . $con->error;
        return $result;
    }

    $stmt->bind_param("ssi", $localTitle, $mainAuthor, $eventId);
    $stmt->execute();
    $queryResult = $stmt->get_result();

    if ($queryResult->num_rows > 0) {
        $existing = $queryResult->fetch_assoc();
        
        // Check if it's the same user
        if ($existing['senderid'] == $senderId) {
            // Same user - check if already submitted to symposium
            if ($existing['symposium_submitted'] == 1) {
                $result['isDuplicate'] = true;
                $result['existingRecord'] = $existing;
                $result['message'] = "You already have a Local In-House submission for '{$existing['document_title']}' that has been submitted to the symposium.";
            } else {
                // Same user, same title/author, but not yet submitted to symposium
                // This might be a resubmission attempt - allow it but warn
                $result['isDuplicate'] = false;
                $result['existingRecord'] = $existing;
                $result['message'] = "You have an existing Local In-House record with this title. Continuing will update it.";
            }
        } else {
            // Different user - block the duplicate
            $result['isDuplicate'] = true;
            $result['existingRecord'] = $existing;
            $result['message'] = "A Local In-House submission with title '{$existing['document_title']}' already exists for this event.";
        }
    }

    $stmt->close();
    return $result;
}
function generatePaperTrailNumber($con, $eventId, $center, $title, $author)
{

    $centerCodes = [
        'Crop Science Research & Developement Center (CSRDC)' => 'A',
        'Livestock Research & Development Center (LRDC)' => 'B',
        'Fisheries Research & Development Center (FRDC)' => 'C',
        'Food and Industrial Technology Research & Development Center (FITRDC)' => 'D',
        'Social Science Research & Development Center (SSRDC)' => 'E',
        'Machinery and Agricultural Technology Engineering Center (MATEC)' => 'F',
        'Coconut Research and Development Center (Coco RDC)' => 'G',
        'Extension (Extension)' => 'H'
    ];

    // Get center code
    $centerCode = $centerCodes[$center];

    // FIRST: Check if this research already has a paper trail number from a previous submission
    // Match by title and author (case-insensitive, trimmed)
    $checkExistingQuery = "SELECT paper_trail_no, center, event_id 
                          FROM researchfile 
                          WHERE TRIM(LOWER(title)) = TRIM(LOWER(?)) 
                          AND TRIM(LOWER(author)) = TRIM(LOWER(?))
                          AND paper_trail_no IS NOT NULL 
                          AND paper_trail_no != ''
                          LIMIT 1";

    $checkStmt = $con->prepare($checkExistingQuery);
    if (!$checkStmt) {
        throw new Exception("Failed to prepare existing check query: " . $con->error);
    }

    $checkStmt->bind_param("ss", $title, $author);
    $checkStmt->execute();
    $existingResult = $checkStmt->get_result();
    $existingPaper = $existingResult->fetch_assoc();

    // If existing paper trail number found, return it (maintain consistency)
    if ($existingPaper && !empty($existingPaper['paper_trail_no'])) {
        return $existingPaper['paper_trail_no'];
    }

    // SECOND: If no existing paper trail number, check for duplicate submissions
    // (same title and author but no paper trail number yet - should use same center logic)
    $checkDuplicateQuery = "SELECT id, center, event_id 
                           FROM researchfile 
                           WHERE TRIM(LOWER(title)) = TRIM(LOWER(?)) 
                           AND TRIM(LOWER(author)) = TRIM(LOWER(?))
                           LIMIT 1";

    $dupStmt = $con->prepare($checkDuplicateQuery);
    if (!$dupStmt) {
        throw new Exception("Failed to prepare duplicate check query: " . $con->error);
    }

    $dupStmt->bind_param("ss", $title, $author);
    $dupStmt->execute();
    $dupResult = $dupStmt->get_result();
    $duplicate = $dupResult->fetch_assoc();

    // If duplicate found but no paper trail number, we need to generate one
    // Use the original submission's center (not the current one) for consistency
    if ($duplicate) {
        // Use the center from the original submission
        $originalCenter = $duplicate['center'];
        $centerCode = $centerCodes[$originalCenter] ?? 'X';

        // Get the original submission's event year
        $originalEventId = $duplicate['event_id'];
        $yearQuery = "SELECT YEAR(date) as year FROM event_list WHERE id = ? LIMIT 1";
        $yearStmt = $con->prepare($yearQuery);
        if ($yearStmt) {
            $yearStmt->bind_param("i", $originalEventId);
            $yearStmt->execute();
            $yearResult = $yearStmt->get_result();
            $yearRow = $yearResult->fetch_assoc();
            $eventYear = $yearRow['year'] ?? date('Y');
            $yearStmt->close();
        } else {
            $eventYear = date('Y');
        }
    } else {
        // THIRD: No existing paper trail number and no duplicate - generate new one
        // Get event year from event_list for the current submission
        $yearQuery = "SELECT YEAR(date) as year FROM event_list WHERE id = ? LIMIT 1";
        $yearStmt = $con->prepare($yearQuery);
        if (!$yearStmt) {
            throw new Exception("Failed to prepare year query: " . $con->error);
        }

        $yearStmt->bind_param("i", $eventId);
        $yearStmt->execute();
        $yearResult = $yearStmt->get_result();
        $yearRow = $yearResult->fetch_assoc();

        if (!$yearRow || !$yearRow['year']) {
            throw new Exception("Could not determine event year for event ID: $eventId");
        }

        $eventYear = $yearRow['year'];
        $yearStmt->close();
    }

    // Get the next sequence number for this year and center
    $pattern = $eventYear . '-' . $centerCode . '-%';

    $seqQuery = "SELECT MAX(CAST(SUBSTRING_INDEX(paper_trail_no, '-', -1) AS UNSIGNED)) as max_seq 
                 FROM researchfile 
                 WHERE paper_trail_no LIKE ?";

    $seqStmt = $con->prepare($seqQuery);
    if (!$seqStmt) {
        throw new Exception("Failed to prepare sequence query: " . $con->error);
    }

    $seqStmt->bind_param("s", $pattern);
    $seqStmt->execute();
    $seqResult = $seqStmt->get_result();
    $seqRow = $seqResult->fetch_assoc();

    $nextSeq = ($seqRow['max_seq'] ?? 0) + 1;

    // Format with leading zeros (3 digits)
    $formattedSeq = str_pad($nextSeq, 3, '0', STR_PAD_LEFT);

    // Generate the paper trail number
    $paperTrailNo = $eventYear . '-' . $centerCode . '-' . $formattedSeq;

    // Clean up statements
    $checkStmt->close();
    if (isset($dupStmt))
        $dupStmt->close();
    if (isset($seqStmt))
        $seqStmt->close();

    return $paperTrailNo;
}
function getResearchFilesForRevision($con, $userId)
{
    $query = "SELECT 
        rf.id,
        rf.title as original_title,
        rf.event,
        rf.event_id,
        -- Revision information
        rf.revision_status,
        rf.revision_count,
        rf.last_revision_date,
        rf.revised_file_id,
        -- Revised file information (if exists)
        rf.revised_file_id as revised_drive_file_id,
        -- Get revised file URL if revision exists
        CASE 
            WHEN rf.revised_file_id IS NOT NULL 
            THEN CONCAT('https://drive.google.com/file/d/', rf.revised_file_id, '/preview')
            ELSE NULL
        END as revised_drive_view_url,
        -- Event information
        el.name as event_name,
        el.date_of_presentation,
        -- Get the acceptance status
        e.status as endorsement_status
    FROM researchfile rf
    LEFT JOIN event_list el ON rf.event_id = el.id
    LEFT JOIN endorsement e ON rf.endorsementid = e.id
    WHERE rf.senderid = ? 
    AND rf.revision_status IN ('revision_pending', 'revision_rejected')
    ORDER BY rf.last_revision_date DESC, rf.id DESC";

    $stmt = $con->prepare($query);
    $stmt->bind_param("i", $userId);
    $stmt->execute();
    $result = $stmt->get_result();

    // Process the result to include both original and revised files
    $processedResults = [];
    while ($row = $result->fetch_assoc()) {
        $row['revised_file'] = [
            'url' => $row['revised_drive_view_url'],
            'file_id' => $row['revised_drive_file_id'],
            'exists' => !empty($row['revised_drive_file_id'])
        ];

        $processedResults[] = $row;
    }

    return $processedResults;
}
//symposium
function uploadToPaperTrail($tempFilePath, $fileName, $eventName, $author, $title, $type, $isProgram, $isEndorsement, $isCertificate, $isLocalInHouse, $paperTrailNo = null, $existingResearchFolderId = null)
{
    try {
        if (!file_exists($tempFilePath)) {
            return ['success' => false, 'error' => "Temporary file not found: $tempFilePath"];
        }

        if (!class_exists('GoogleDriveService')) {
            return ['success' => false, 'error' => "GoogleDriveService class not found"];
        }

        $drive = new GoogleDriveService();
        $year = date('Y');

        $authorParts = explode(' ', trim($author));
        $authorLastName = end($authorParts);
        $authorLastName = cleanFolderNameForDrive($authorLastName);

        $cleanTitle = preg_replace('/[^\w\s\-]/', '', $title);
        $cleanTitle = preg_replace('/\s+/', ' ', $cleanTitle);
        $cleanTitle = trim($cleanTitle);
        if (strlen($cleanTitle) > 80) {
            $cleanTitle = substr($cleanTitle, 0, 77) . '...';
        }
        $cleanTitle = cleanFolderNameForDrive($cleanTitle);

        // Determine Paper Trail root folder based on submission type
        $paperTrailRootName = $isLocalInHouse ? 'Local In-House Review' : 'Symposium';

        // Paper Trail -> {Symposium|Local In-House Review} -> Year -> {paper_trail_no} - {title}
        $paperTrailRootId = $drive->findOrCreateFolder('Paper Trail', null);
        if (!$paperTrailRootId) {
            return ['success' => false, 'error' => "Failed to create Paper Trail root folder"];
        }

        $subTypeFolderId = $drive->findOrCreateFolder($paperTrailRootName, $paperTrailRootId);
        if (!$subTypeFolderId) {
            return ['success' => false, 'error' => "Failed to create $paperTrailRootName folder"];
        }

        $yearFolderId = $drive->findOrCreateFolder($year, $subTypeFolderId);
        if (!$yearFolderId) {
            return ['success' => false, 'error' => "Failed to create Year folder: $year"];
        }

        // ===== USE EXISTING RESEARCH FOLDER IF PROVIDED =====
        $researchFolderId = null;
        $researchFolderName = '';

        if (!empty($existingResearchFolderId)) {
            // Use the existing research folder
            $researchFolderId = $existingResearchFolderId;
            $researchFolderName = 'Existing folder';
            error_log("Using existing research folder for title certificate: $researchFolderId");
        } else {
            // Create research folder only if not provided (for research and endorsement files)
            if (!empty($paperTrailNo)) {
                $researchFolderName = $paperTrailNo . ' - ' . $cleanTitle;
            } else {
                $researchFolderName = $authorLastName . '_' . preg_replace('/[^a-zA-Z0-9]/', '_', substr($cleanTitle, 0, 30));
            }
            $researchFolderName = cleanFolderNameForDrive($researchFolderName);

            $researchFolderId = $drive->findOrCreateFolder($researchFolderName, $yearFolderId);
            error_log("Created new research folder: $researchFolderName with ID: $researchFolderId");
        }

        if (!$researchFolderId) {
            return ['success' => false, 'error' => "Failed to get research folder"];
        }

        // ALL files go directly into the research folder (no subfolders)
        $targetFolderId = $researchFolderId;

        // Determine file name for Paper Trail
        $paperTrailFileName = '';

        if ($isLocalInHouse) {
            if ($isProgram) {
                $paperTrailFileName = 'program_file.pdf';
            } elseif ($isCertificate) {
                $paperTrailFileName = 'certificate_file.pdf';
            } elseif ($type === 'research') {
                $paperTrailFileName = 'research_file.pdf';
            } elseif ($isEndorsement) {
                $paperTrailFileName = 'endorsement_letter.pdf';
            } else {
                $paperTrailFileName = 'document.pdf';
            }
        } else {
            // Symposium files
            if ($type === 'research') {
                $paperTrailFileName = 'completed_research.pdf';
            } elseif ($isEndorsement) {
                $paperTrailFileName = 'endorsement_letter.pdf';
            } elseif ($type === 'title_certificate') {
                $paperTrailFileName = 'certificate_of_title_change.pdf';
            } elseif ($type === 'certificate') {
                $paperTrailFileName = 'certificate_file.pdf';
            } else {
                $paperTrailFileName = basename($fileName);
            }
        }

        $uploadResult = $drive->uploadFile($tempFilePath, $paperTrailFileName, $targetFolderId);

        if (!$uploadResult['success'] || empty($uploadResult['id'])) {
            $errorMsg = $uploadResult['error'] ?? 'Unknown error';
            return ['success' => false, 'error' => $errorMsg];
        }

        $drive->makeFilePublic($uploadResult['id']);

        $fileId = $uploadResult['id'];
        $embedUrl = "https://drive.google.com/file/d/{$fileId}/preview";
        $downloadUrl = "https://drive.google.com/uc?id={$fileId}&export=download";

        // ===== BUILD RESULT WITH ALL NECESSARY FIELDS =====
        $result = [
            'success' => true,
            'drive_file_id' => $fileId,
            'drive_view_url' => $embedUrl,
            'drive_download_url' => $downloadUrl,
            'paper_trail_root_id' => $paperTrailRootId,
            'sub_type_folder_id' => $subTypeFolderId,
            'year_folder_id' => $yearFolderId,
            'research_folder_id' => $researchFolderId,
            'research_folder_name' => $researchFolderName,
            'year' => $year,
            'submission_type' => $paperTrailRootName,
            'file_name' => $paperTrailFileName,
            'paper_trail_no' => $paperTrailNo,
            'author_last_name' => $authorLastName,
            'file_type' => $type
        ];

        // ===== ADD TYPE-SPECIFIC FIELDS =====
        if ($type === 'research') {
            $result['researchfile_drive_view_url'] = $embedUrl;
            $result['researchfile_drive_download_url'] = $downloadUrl;
            $result['researchfile_drive_file_id'] = $fileId;
        } elseif ($isEndorsement) {
            $result['endorsement_drive_view_url'] = $embedUrl;
            $result['endorsement_drive_download_url'] = $downloadUrl;
            $result['endorsement_drive_file_id'] = $fileId;
        } elseif ($type === 'program') {
            $result['program_drive_view_url'] = $embedUrl;
            $result['program_drive_download_url'] = $downloadUrl;
            $result['program_drive_file_id'] = $fileId;
        } elseif ($type === 'certificate') {
            $result['certificate_drive_view_url'] = $embedUrl;
            $result['certificate_drive_download_url'] = $downloadUrl;
            $result['certificate_drive_file_id'] = $fileId;
        } elseif ($type === 'title_certificate') {
            $result['title_certificate_view_url'] = $embedUrl;
            $result['title_certificate_download_url'] = $downloadUrl;
            $result['title_certificate_file_id'] = $fileId;
        }

        return $result;

    } catch (Exception $e) {
        error_log("Paper Trail upload failed: " . $e->getMessage());
        return ['success' => false, 'error' => $e->getMessage()];
    }
}
//in house
function uploadInHouseToPaperTrail($tempFilePath, $fileName, $eventName, $author, $title, $type, $isProgram, $isEndorsement, $isCertificate, $paperTrailNo = null)
{
    try {
        if (!file_exists($tempFilePath)) {
            return ['success' => false, 'error' => "Temporary file not found: $tempFilePath"];
        }

        if (!class_exists('GoogleDriveService')) {
            return ['success' => false, 'error' => "GoogleDriveService class not found"];
        }

        $drive = new GoogleDriveService();
        $year = date('Y');

        $authorParts = explode(' ', trim($author));
        $authorLastName = end($authorParts);
        $authorLastName = cleanFolderNameForDrive($authorLastName);

        $cleanTitle = preg_replace('/[^\w\s\-]/', '', $title);
        $cleanTitle = preg_replace('/\s+/', ' ', $cleanTitle);
        $cleanTitle = trim($cleanTitle);
        if (strlen($cleanTitle) > 80) {
            $cleanTitle = substr($cleanTitle, 0, 77) . '...';
        }
        $cleanTitle = cleanFolderNameForDrive($cleanTitle);

        // In-House Paper Trail structure: Paper Trail -> In-House Review -> Year -> {paper_trail_no} - {Title}
        $paperTrailRootId = $drive->findOrCreateFolder('Paper Trail', null);
        if (!$paperTrailRootId) {
            return ['success' => false, 'error' => "Failed to create Paper Trail root folder"];
        }

        $inHouseFolderId = $drive->findOrCreateFolder('In-House Review', $paperTrailRootId);
        if (!$inHouseFolderId) {
            return ['success' => false, 'error' => "Failed to create In-House Review folder"];
        }

        $yearFolderId = $drive->findOrCreateFolder($year, $inHouseFolderId);
        if (!$yearFolderId) {
            return ['success' => false, 'error' => "Failed to create Year folder: $year"];
        }

        // Create research folder: {paper_trail_no} - {title}
        $researchFolderName = '';
        if (!empty($paperTrailNo)) {
            $researchFolderName = $paperTrailNo . ' - ' . $cleanTitle;
        } else {
            $researchFolderName = $authorLastName . '_' . preg_replace('/[^a-zA-Z0-9]/', '_', substr($cleanTitle, 0, 30));
        }
        $researchFolderName = cleanFolderNameForDrive($researchFolderName);

        $researchFolderId = $drive->findOrCreateFolder($researchFolderName, $yearFolderId);
        if (!$researchFolderId) {
            return ['success' => false, 'error' => "Failed to create research folder: $researchFolderName"];
        }

        // Determine file name for In-House Paper Trail
        $paperTrailFileName = '';
        if ($isProgram) {
            $paperTrailFileName = 'program_file.pdf';
        } elseif ($isCertificate) {
            $paperTrailFileName = 'certificate_file.pdf';
        } elseif ($type === 'research') {
            $paperTrailFileName = 'research_file.pdf';
        } elseif ($isEndorsement) {
            $paperTrailFileName = 'endorsement_letter.pdf';
        } else {
            $paperTrailFileName = 'document.pdf';
        }

        $uploadResult = $drive->uploadFile($tempFilePath, $paperTrailFileName, $researchFolderId);

        if (!$uploadResult['success'] || empty($uploadResult['id'])) {
            $errorMsg = $uploadResult['error'] ?? 'Unknown error';
            return ['success' => false, 'error' => $errorMsg];
        }

        $drive->makeFilePublic($uploadResult['id']);

        $fileId = $uploadResult['id'];
        $embedUrl = "https://drive.google.com/file/d/{$fileId}/preview";
        $downloadUrl = "https://drive.google.com/uc?id={$fileId}&export=download";

        return [
            'success' => true,
            'drive_file_id' => $fileId,
            'drive_view_url' => $embedUrl,
            'drive_download_url' => $downloadUrl,
            'paper_trail_root_id' => $paperTrailRootId,
            'sub_type_folder_id' => $inHouseFolderId,
            'year_folder_id' => $yearFolderId,
            'research_folder_id' => $researchFolderId,
            'research_folder_name' => $researchFolderName,
            'year' => $year,
            'submission_type' => 'In-House Review',
            'file_name' => $paperTrailFileName,
            'paper_trail_no' => $paperTrailNo,
            'author_last_name' => $authorLastName
        ];

    } catch (Exception $e) {
        error_log("In-House Paper Trail upload failed: " . $e->getMessage());
        return ['success' => false, 'error' => $e->getMessage()];
    }
}
//in house
if (isset($_POST['uploadResearch'])) {
    ob_end_clean();
    ob_start();
    error_reporting(E_ALL);
    ini_set('display_errors', 0);
    
    $center = $_POST['center'] ?? '';
    $senderId = $_SESSION['userId'];
    $response = new stdClass();
    $response->message = '';
    $response->serverMessage = "";
    $response->status = false;
    $response->debug = [];
    $response->duplicate_field = null;
    
    try {
        if ($con = new mysqli($host, $username, $pass, $dbName)) {
            if ($con->connect_error) {
                throw new Exception("Database connection failed: " . $con->connect_error);
            }
            
            $eventType = $_POST['eventType'];
            $checkQuery = "SELECT COUNT(*) FROM event_list WHERE event_list.name=? AND event_list.dead_line>CURRENT_TIMESTAMP";
            $checkStatement = $con->prepare($checkQuery);
            if (!$checkStatement) {
                throw new Exception("Prepare failed: " . $con->error);
            }
            
            $checkStatement->bind_param("s", $eventType);
            $checkStatement->execute();
            $resss = $checkStatement->get_result()->fetch_row();

            if ($resss[0] !== 0) {
                $userDisignation = $_SESSION['userDesignation'];
                
                // Get research data from POST
                $title = $_POST['title'];
                $author = $_POST['author'];
                $category = $_POST['category'];
                $center = $_POST['center'];
                $campus = $_POST['campus'];
                $coAuthor = $_POST['coAuthor'] ?? '[]';
                $presenter = $_POST['presenter'];
                
                // Get event_id
                $eventId = null;
                $eventIdQuery = "SELECT id FROM event_list WHERE name = ? LIMIT 1";
                $eventStmt = $con->prepare($eventIdQuery);
                $eventStmt->bind_param("s", $eventType);
                $eventStmt->execute();
                $eventResult = $eventStmt->get_result();
                $eventRow = $eventResult->fetch_assoc();
                $eventId = $eventRow ? $eventRow['id'] : null;
                
                // ===== CHECK FOR TITLE/AUTHOR DUPLICATE FIRST =====
                $duplicateCheckQuery = "SELECT COUNT(*) as count, id, title, author, event_id, event 
                                       FROM researchfile 
                                       WHERE TRIM(LOWER(title)) = TRIM(LOWER(?)) 
                                       AND TRIM(LOWER(author)) = TRIM(LOWER(?))
                                       AND event_id = ?
                                       LIMIT 1";
                
                $dupStmt = $con->prepare($duplicateCheckQuery);
                if (!$dupStmt) {
                    throw new Exception("Prepare failed for duplicate check: " . $con->error);
                }
                
                $dupStmt->bind_param("ssi", $title, $author, $eventId);
                $dupStmt->execute();
                $dupResult = $dupStmt->get_result();
                $existingRecord = $dupResult->fetch_assoc();
                $dupStmt->close();
                
                if ($existingRecord && $existingRecord['count'] > 0) {
                    $response->message = "A research with the title '{$title}' and author '{$author}' already exists for this event.";
                    $response->status = false;
                    $response->duplicate_field = 'title_author';
                    
                    ob_clean();
                    header('Content-Type: application/json; charset=utf-8');
                    echo json_encode($response);
                    exit();
                }
                
                // CHECK REVISION STATUS BEFORE ALLOWING UPLOAD
                if (isset($_POST['is_revision']) && $_POST['is_revision'] === 'true') {
                    $originalResearchId = $_POST['original_research_id'] ?? 0;
                    
                    $checkRevisionQuery = "SELECT revision_status, revision_count FROM researchfile WHERE id = ? AND senderid = ?";
                    $checkStmt = $con->prepare($checkRevisionQuery);
                    $checkStmt->bind_param("ii", $originalResearchId, $senderId);
                    $checkStmt->execute();
                    $checkResult = $checkStmt->get_result();
                    $revisionData = $checkResult->fetch_assoc();
                    
                    if (!$revisionData || !in_array($revisionData['revision_status'], ['revision_pending', 'revision_rejected'])) {
                        throw new Exception("This document is not eligible for revision submission");
                    }
                }
                
                // ===== CHECK RESEARCH FILE DUPLICATE =====
                $researchFileHash = null;
                if (isset($_FILES['researchDoc']) && $_FILES['researchDoc']['error'] === UPLOAD_ERR_OK) {
                    $tempResearchPath = $_FILES['researchDoc']['tmp_name'];
                    $researchFileHash = generateFileHash($tempResearchPath);
                    
                    if ($researchFileHash) {
                        $existingResearch = checkDuplicateByFileHashAndEvent($con, $researchFileHash, 'proposal', $eventId, $eventType);
                        if ($existingResearch) {
                            $response->message = "RESEARCH FILE DUPLICATE: This file has already been used for '" . $existingResearch['title'] . "' by " . $existingResearch['author'];
                            $response->status = false;
                            $response->duplicate_field = 'researchFile';
                            
                            ob_clean();
                            header('Content-Type: application/json; charset=utf-8');
                            echo json_encode($response);
                            exit();
                        }
                    }
                }
                
                // ===== CHECK ENDORSEMENT FILE DUPLICATE =====
                $endorsementFileHash = null;
                if (isset($_FILES['uploadedFileEndorsement']) && $_FILES['uploadedFileEndorsement']['error'] === UPLOAD_ERR_OK) {
                    $tempEndorsementPath = $_FILES['uploadedFileEndorsement']['tmp_name'];
                    $endorsementFileHash = generateFileHash($tempEndorsementPath);
                    
                    if ($endorsementFileHash) {
                        $existingEndorsement = checkDuplicateByFileHashAndEvent($con, $endorsementFileHash, 'endorsement', $eventId, $eventType);
                        if ($existingEndorsement) {
                            $response->message = "ENDORSEMENT LETTER DUPLICATE: This file has already been used for '" . $existingEndorsement['title'] . "' by " . $existingEndorsement['author'];
                            $response->status = false;
                            $response->duplicate_field = 'endorsementFile';
                            
                            ob_clean();
                            header('Content-Type: application/json; charset=utf-8');
                            echo json_encode($response);
                            exit();
                        }
                    }
                }
                
                // ===== CHECK PROGRAM FILE DUPLICATE =====
                $programFileHash = null;
                if (isset($_FILES['programFile']) && $_FILES['programFile']['error'] === UPLOAD_ERR_OK) {
                    $tempProgramPath = $_FILES['programFile']['tmp_name'];
                    $programFileHash = generateFileHash($tempProgramPath);
                    
                    if ($programFileHash) {
                        $existingProgram = checkDuplicateByFileHashAndEvent($con, $programFileHash, 'program', $eventId, $eventType);
                        if ($existingProgram) {
                            $response->message = "PROGRAM FILE DUPLICATE: This file has already been used for '" . $existingProgram['title'] . "' by " . $existingProgram['author'];
                            $response->status = false;
                            $response->duplicate_field = 'programFile';
                            
                            ob_clean();
                            header('Content-Type: application/json; charset=utf-8');
                            echo json_encode($response);
                            exit();
                        }
                    }
                }
                
                $certificateFileHash = null;
                if (isset($_FILES['certificateFile']) && $_FILES['certificateFile']['error'] === UPLOAD_ERR_OK) {
                    $tempCertificatePath = $_FILES['certificateFile']['tmp_name'];
                    $certificateFileHash = generateFileHash($tempCertificatePath);
                    
                    if ($certificateFileHash) {
                        $existingCertificate = checkDuplicateByFileHashAndEvent($con, $certificateFileHash, 'certificate', $eventId, $eventType);
                        if ($existingCertificate) {
                            $response->message = "CERTIFICATE FILE DUPLICATE: This file has already been used for '" . $existingCertificate['title'] . "' by " . $existingCertificate['author'];
                            $response->status = false;
                            $response->duplicate_field = 'certificateFile';
                            
                            ob_clean();
                            header('Content-Type: application/json; charset=utf-8');
                            echo json_encode($response);
                            exit();
                        }
                    }
                }
                
                // ===== PROCEED WITH UPLOADS =====
                
                // 1. Upload Endorsement Letter to Google Drive
                if (!isset($_FILES['uploadedFileEndorsement']) || $_FILES['uploadedFileEndorsement']['error'] !== UPLOAD_ERR_OK) {
                    throw new Exception('Endorsement letter upload failed. Error code: ' . ($_FILES['uploadedFileEndorsement']['error'] ?? 'NO_FILE'));
                }
                
                $tempEndorsementPath = $_FILES['uploadedFileEndorsement']['tmp_name'];
                $endorsementFileName = $_FILES['uploadedFileEndorsement']['name'];
                
                $endorsementDriveResult = uploadInHouseToDrive(
                    $tempEndorsementPath,
                    $endorsementFileName,
                    $eventType,
                    $center,
                    $category,
                    $author,
                    $title,
                    'endorsement',
                    false,
                    true,
                    false
                );
                
                if (!$endorsementDriveResult['success']) {
                    throw new Exception("Endorsement upload failed: " . ($endorsementDriveResult['error'] ?? 'Unknown error'));
                }
                
                error_log("Endorsement uploaded successfully: " . $endorsementDriveResult['drive_file_id']);
                
                $defaultTime = date('Y-m-d H:i:s');
                
                $query2 = "INSERT INTO endorsement (
                    endorsement.senderid,
                    endorsement.center,
                    endorsement.file, 
                    endorsement.drive_file_id,
                    endorsement.drive_view_url,
                    endorsement.drive_download_url,
                    endorsement.drive_event_folder_id,
                    endorsement.drive_center_folder_id,
                    endorsement.drive_category_folder_id,
                    endorsement.drive_entry_folder_id,
                    endorsement.event,
                    endorsement.status,
                    endorsement.date) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)";

                $stateM = $con->prepare($query2);
                if (!$stateM) {
                    throw new Exception("Prepare failed for endorsement: " . $con->error);
                }
                
                $sta = NULL;
                $endorsementFileJson = json_encode($endorsementDriveResult);
                
                $drive_event_folder_id = $endorsementDriveResult['drive_event_folder_id'] ?? null;
                $drive_center_folder_id = $endorsementDriveResult['drive_center_folder_id'] ?? null;
                $drive_category_folder_id = $endorsementDriveResult['drive_category_folder_id'] ?? null;
                $drive_entry_folder_id = $endorsementDriveResult['drive_entry_folder_id'] ?? null;
                
                $stateM->bind_param(
                    'sssssssssssss',
                    $senderId, 
                    $center,
                    $endorsementFileJson,
                    $endorsementDriveResult['drive_file_id'],
                    $endorsementDriveResult['drive_view_url'],
                    $endorsementDriveResult['drive_download_url'],
                    $drive_event_folder_id,
                    $drive_center_folder_id,
                    $drive_category_folder_id,
                    $drive_entry_folder_id,
                    $eventType, 
                    $sta,
                    $defaultTime);
                
                $st = $stateM->execute();
                
                if (!$st) {
                    throw new Exception("Failed to execute endorsement insert: " . $stateM->error);
                }
                
                $endorsementId = $con->insert_id;
                error_log("Endorsement saved to DB with ID: $endorsementId");
                
                // 2. Upload Research File
                if (!isset($_FILES['researchDoc']) || $_FILES['researchDoc']['error'] !== UPLOAD_ERR_OK) {
                    $errorCode = $_FILES['researchDoc']['error'] ?? 'NO_FILE';
                    $errorMsg = "Research file upload failed. Error code: $errorCode";
                    if ($errorCode == 1 || $errorCode == 2) {
                        $errorMsg .= " (File too large)";
                    } elseif ($errorCode == 3) {
                        $errorMsg .= " (File only partially uploaded)";
                    } elseif ($errorCode == 4) {
                        $errorMsg .= " (No file selected)";
                    }
                    throw new Exception($errorMsg);
                }
                
                $tempResearchPath = $_FILES['researchDoc']['tmp_name'];
                $researchFileName = $_FILES['researchDoc']['name'];
                
                error_log("Uploading research: $researchFileName");
                
                if (!file_exists($tempResearchPath)) {
                    throw new Exception("Research file not found on server. Temp path: $tempResearchPath");
                }
                
                $researchDriveResult = uploadInHouseToDrive(
                    $tempResearchPath,
                    $researchFileName,
                    $eventType,
                    $center,
                    $category,
                    $author,
                    $title,
                    'research',
                    false,
                    false,
                    false
                );
                
                if (!$researchDriveResult['success']) {
                    throw new Exception("Research upload failed: " . ($researchDriveResult['error'] ?? 'Unknown error'));
                }
                
                error_log("Research uploaded successfully: " . $researchDriveResult['drive_file_id']);
                
                // 3. Upload Program File (Required for In-House)
                $programDriveResult = null;
                $programFile = null;
                $programDriveFileId = null;
                $programDriveViewUrl = null;
                
                if (!isset($_FILES['programFile']) || $_FILES['programFile']['error'] !== UPLOAD_ERR_OK) {
                    throw new Exception("Program file is required for In-House Review events");
                }
                
                $tempProgramPath = $_FILES['programFile']['tmp_name'];
                $programFileName = $_FILES['programFile']['name'];
                
                error_log("Uploading program file for In-House: $programFileName");
                
                if (file_exists($tempProgramPath)) {
                    $programDriveResult = uploadInHouseToDrive(
                        $tempProgramPath,
                        $programFileName,
                        $eventType,
                        $center,
                        $category,
                        $author,
                        $title,
                        'program',
                        true,
                        false,
                        false
                    );
                    
                    if ($programDriveResult && $programDriveResult['success']) {
                        $programFile = json_encode($programDriveResult);
                        $programDriveFileId = $programDriveResult['drive_file_id'] ?? null;
                        $programDriveViewUrl = $programDriveResult['drive_view_url'] ?? null;
                        error_log("Program uploaded successfully: " . $programDriveFileId);
                    } else {
                        throw new Exception("Program file upload failed: " . ($programDriveResult['error'] ?? 'Unknown error'));
                    }
                }
                
                // 4. Upload Certificate File (Optional for In-House)
                $certificateDriveResult = null;
                $certificateDriveFileId = null;
                $certificateDriveViewUrl = null;
                
                if (isset($_FILES['certificateFile']) && $_FILES['certificateFile']['error'] === UPLOAD_ERR_OK) {
                    $tempCertificatePath = $_FILES['certificateFile']['tmp_name'];
                    $certificateFileName = $_FILES['certificateFile']['name'];
                    
                    error_log("Uploading certificate for In-House: $certificateFileName");
                    
                    if (file_exists($tempCertificatePath)) {
                        $certificateDriveResult = uploadInHouseToDrive(
                            $tempCertificatePath,
                            $certificateFileName,
                            $eventType,
                            $center,
                            $category,
                            $author,
                            $title,
                            'certificate',
                            false,
                            false,
                            true
                        );
                        
                        if ($certificateDriveResult && $certificateDriveResult['success']) {
                            $certificateDriveFileId = $certificateDriveResult['drive_file_id'] ?? null;
                            $certificateDriveViewUrl = $certificateDriveResult['drive_view_url'] ?? null;
                            error_log("Certificate uploaded successfully: " . $certificateDriveFileId);
                        }
                    }
                }
                
                // Generate Paper Trail Number
                $paperTrailNo = generatePaperTrailNumber($con, $eventId, $center, $title, $author);
                
                // Insert into researchfile table
                $querV2 = "INSERT INTO researchfile(
                    researchfile.paper_trail_no,
                    researchfile.senderid,
                    researchfile.endorsementid,
                    researchfile.author,
                    researchfile.title,
                    researchfile.center,
                    researchfile.category,
                    researchfile.drive_file_id,
                    researchfile.drive_view_url,
                    researchfile.drive_download_url,
                    researchfile.drive_folder_id,
                    researchfile.drive_event_folder_id,
                    researchfile.drive_center_folder_id,
                    researchfile.drive_category_folder_id,
                    researchfile.drive_entry_folder_id,
                    researchfile.program,
                    researchfile.program_drive_file_id,
                    researchfile.program_drive_view_url,
                    researchfile.certificate_drive_file_id,
                    researchfile.certificate_drive_view_url,
                    researchfile.event,
                    researchfile.event_id,
                    researchfile.campus,
                    researchfile.coauthor,
                    researchfile.presenter,
                    researchfile.status
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
                
                $rev = 'pending';
                
                $stementResNew = $con->prepare($querV2);
                if (!$stementResNew) {
                    throw new Exception("Prepare failed for researchfile: " . $con->error);
                }
                
                $drive_folder_id = $researchDriveResult['drive_folder_id'] ?? null;
                $drive_event_folder_id = $researchDriveResult['drive_event_folder_id'] ?? null;
                $drive_center_folder_id = $researchDriveResult['drive_center_folder_id'] ?? null;
                $drive_category_folder_id = $researchDriveResult['drive_category_folder_id'] ?? null;
                $drive_entry_folder_id = $researchDriveResult['drive_entry_folder_id'] ?? null;
                
                $bound = $stementResNew->bind_param(
                    'ssssssssssssssssssssssssss',
                    $paperTrailNo, $senderId, $endorsementId,
                    $author, $title, $center, $category,
                    $researchDriveResult['drive_file_id'],
                    $researchDriveResult['drive_view_url'],
                    $researchDriveResult['drive_download_url'],
                    $drive_folder_id,
                    $drive_event_folder_id,
                    $drive_center_folder_id,
                    $drive_category_folder_id,
                    $drive_entry_folder_id,
                    $programFile,
                    $programDriveFileId,
                    $programDriveViewUrl,
                    $certificateDriveFileId,     
                    $certificateDriveViewUrl,      
                    $eventType, $eventId, $campus,
                    $coAuthor, $presenter, $rev);
                    
                if (!$bound) {
                    throw new Exception("Bind failed for researchfile: " . $stementResNew->error);
                }
                
                $state = $stementResNew->execute();
                
                if (!$state) {
                    throw new Exception("Database error for $researchFileName: " . $stementResNew->error);
                }
                
                $researchFileId = $con->insert_id;
                $response->paper_trail_no = $paperTrailNo;
                
                // Store File Hashes for Future Duplicate Detection
                if ($researchFileId) {
                    if (isset($researchFileHash) && $researchFileHash) {
                        storeFileHash($con, $researchFileId, 'proposal', $researchFileHash, $eventId);
                    }
                    
                    if (isset($programFileHash) && $programFileHash) {
                        storeFileHash($con, $researchFileId, 'program', $programFileHash, $eventId);
                    }
                    
                    if (isset($endorsementFileHash) && $endorsementFileHash) {
                        storeFileHash($con, $researchFileId, 'endorsement', $endorsementFileHash, $eventId);
                    }
                    
                    if (isset($certificateFileHash) && $certificateFileHash) {
                        storeFileHash($con, $researchFileId, 'certificate', $certificateFileHash, $eventId);
                    }
                }
                
                $paperTrailResults = [];
                
                // Upload Research File to Paper Trail
                if (isset($_FILES['researchDoc']) && $_FILES['researchDoc']['error'] === UPLOAD_ERR_OK && $researchFileId) {
                    $tempResearchPath = $_FILES['researchDoc']['tmp_name'];
                    $researchFileName = $_FILES['researchDoc']['name'];
                    
                    $paperTrailResearchResult = uploadInHouseToPaperTrail(
                        $tempResearchPath,
                        $researchFileName,
                        $eventType,
                        $author,
                        $title,
                        'research',
                        false,
                        false,
                        false,
                        $paperTrailNo
                    );
                    
                    if ($paperTrailResearchResult && $paperTrailResearchResult['success']) {
                        $paperTrailResults['research'] = $paperTrailResearchResult;
                        $response->message .= "\nResearch file saved to Paper Trail.";
                    } else {
                        error_log("Paper Trail copy failed for research file: " . ($paperTrailResearchResult['error'] ?? 'Unknown error'));
                    }
                }
                
                // Upload Program File to Paper Trail
                if (isset($_FILES['programFile']) && $_FILES['programFile']['error'] === UPLOAD_ERR_OK && $researchFileId) {
                    $tempProgramPath = $_FILES['programFile']['tmp_name'];
                    $programFileName = $_FILES['programFile']['name'];
                    
                    $paperTrailProgramResult = uploadInHouseToPaperTrail(
                        $tempProgramPath,
                        $programFileName,
                        $eventType,
                        $author,
                        $title,
                        'program',
                        true,
                        false,
                        false,
                        $paperTrailNo
                    );
                    
                    if ($paperTrailProgramResult && $paperTrailProgramResult['success']) {
                        $paperTrailResults['program'] = $paperTrailProgramResult;
                        $response->message .= "\nProgram file saved to Paper Trail.";
                    } else {
                        error_log("Paper Trail copy failed for program file: " . ($paperTrailProgramResult['error'] ?? 'Unknown error'));
                    }
                }
                
                // Upload Certificate File to Paper Trail (if provided)
                if (isset($_FILES['certificateFile']) && $_FILES['certificateFile']['error'] === UPLOAD_ERR_OK && $researchFileId) {
                    $tempCertificatePath = $_FILES['certificateFile']['tmp_name'];
                    $certificateFileName = $_FILES['certificateFile']['name'];
                    
                    $paperTrailCertificateResult = uploadInHouseToPaperTrail(
                        $tempCertificatePath,
                        $certificateFileName,
                        $eventType,
                        $author,
                        $title,
                        'certificate',
                        false,
                        false,
                        true,
                        $paperTrailNo
                    );
                    
                    if ($paperTrailCertificateResult && $paperTrailCertificateResult['success']) {
                        $paperTrailResults['certificate'] = $paperTrailCertificateResult;
                        $response->message .= "\nCertificate file saved to Paper Trail.";
                    } else {
                        error_log("Paper Trail copy failed for certificate file: " . ($paperTrailCertificateResult['error'] ?? 'Unknown error'));
                    }
                }
                
                // Upload Endorsement File to Paper Trail
                if (isset($_FILES['uploadedFileEndorsement']) && $_FILES['uploadedFileEndorsement']['error'] === UPLOAD_ERR_OK && $researchFileId) {
                    $tempEndorsementPath = $_FILES['uploadedFileEndorsement']['tmp_name'];
                    $endorsementFileName = $_FILES['uploadedFileEndorsement']['name'];
                    
                    $paperTrailEndorsementResult = uploadInHouseToPaperTrail(
                        $tempEndorsementPath,
                        $endorsementFileName,
                        $eventType,
                        $author,
                        $title,
                        'endorsement',
                        false,
                        true,
                        false,
                        $paperTrailNo
                    );
                    
                    if ($paperTrailEndorsementResult && $paperTrailEndorsementResult['success']) {
                        $paperTrailResults['endorsement'] = $paperTrailEndorsementResult;
                        $response->message .= "\nEndorsement file saved to Paper Trail.";
                    } else {
                        error_log("Paper Trail copy failed for endorsement file: " . ($paperTrailEndorsementResult['error'] ?? 'Unknown error'));
                    }
                }
                
                // Save Paper Trail records to database
                if ($researchFileId && !empty($paperTrailResults)) {
                    $paperTrailQuery = "INSERT INTO paper_trail_files (
                        research_id, paper_trail_no, submission_type, year,
                        paper_trail_root_id, submission_folder_id, year_folder_id,
                        research_folder_id, research_folder_name,
                        drive_file_id, drive_view_url, drive_download_url,
                        created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())";
                    
                    $paperTrailStmt = $con->prepare($paperTrailQuery);
                    $currentYear = date('Y');
                    $inHouseReviewType = 'In-House Review';
                    foreach ($paperTrailResults as $fileType => $result) {
                        
                        $paperTrailStmt->bind_param(
                            'isssssssssss',
                            $researchFileId,
                            $paperTrailNo,
                            $inHouseReviewType,
                            $currentYear,
                            $result['paper_trail_root_id'],
                            $result['sub_type_folder_id'],
                            $result['year_folder_id'],
                            $result['research_folder_id'],
                            $result['research_folder_name'],
                            $result['drive_file_id'],
                            $result['drive_view_url'],
                            $result['drive_download_url']
                        );
                        $paperTrailStmt->execute();
                    }
                    $paperTrailStmt->close();
                    
                    $response->message .= "\nAll files saved to Paper Trail archive.";
                }
                
                $response->message = "$researchFileName uploaded to Google Drive successfully.\n";
                if ($programDriveResult && $programDriveResult['success']) {
                    $response->message .= "Program attachment uploaded successfully.\n";
                }
                if ($certificateDriveResult && $certificateDriveResult['success']) {
                    $response->message .= "Certificate attachment uploaded successfully.\n";
                }
                $response->status = true;
                
            } else {
                $response->message = "Sorry..., The event has closed.";
            }
        } else {
            throw new Exception("Database connection failed: " . $con->error);
        }
    } catch (Exception $e) {
        error_log("Exception in uploadResearch: " . $e->getMessage());
        $response->message = $e->getMessage();
        $response->status = false;
    }
    
    ob_clean();
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($response);
    exit();
}
// symposium
if (isset($_POST['saveLocalInhouse'])) {
    $response = new stdClass();
    $response->status = false;
    $response->success = false;
    $response->message = '';
    $response->saved_id = null;
    $response->paper_trail_no = null;
    $response->research_id = null;

    try {
        $con = new mysqli($host, $username, $pass, $dbName);
        if ($con->connect_error) {
            throw new Exception("Database connection failed: " . $con->connect_error);
        }

        $senderId = isset($_SESSION['userId']) ? $_SESSION['userId'] : 0;
        $eventId = isset($_POST['eventId']) ? (int) $_POST['eventId'] : 0;
        $eventName = isset($_POST['eventName']) ? trim($_POST['eventName']) : '';

        // Get form data
        $localEventName = trim($_POST['local_eventname'] ?? '');
        $documentTitle = trim($_POST['document_title'] ?? '');
        $campus = trim($_POST['campus'] ?? '');
        $category = trim($_POST['category'] ?? '');
        $center = trim($_POST['center'] ?? '');
        $mainAuthor = trim($_POST['main_author'] ?? '');
        $coAuthors = $_POST['co_authors'] ?? '[]';
        $date_started = isset($_POST['date_started']) && !empty($_POST['date_started']) ? $_POST['date_started'] : null;
        $date_completed = isset($_POST['date_completed']) && !empty($_POST['date_completed']) ? $_POST['date_completed'] : null;
        $final_symposium_title = isset($_POST['final_symposium_title']) && !empty($_POST['final_symposium_title']) ? $_POST['final_symposium_title'] : null;
        $title_changed = isset($_POST['title_changed']) ? (int) $_POST['title_changed'] : 0;

        // Validate required fields
        if (empty($documentTitle) || empty($mainAuthor) || empty($category) || empty($center) || empty($campus)) {
            throw new Exception("Missing required fields for Local In-House Review");
        }

        // Generate paper trail number for Local In-House
        $paperTrailNo = generatePaperTrailNumber($con, $eventId, $center, $documentTitle, $mainAuthor);

        $drive = new GoogleDriveService();

        $cleanTitle = cleanFolderNameForDrive($documentTitle);
        $year = date('Y');

        // Get author last name for folder naming
        $authorParts = explode(' ', trim($mainAuthor));
        $authorLastName = end($authorParts);
        $authorLastName = cleanFolderNameForDrive($authorLastName);

        // ===== LOCATION 1: Event -> Center -> Category (for event storage) =====
        $cleanEventName = cleanFolderNameForDrive($eventName);
        $cleanCenterName = cleanFolderNameForDrive($center);
        $cleanCategoryName = cleanFolderNameForDrive($category);

        $eventFolderId = $drive->findOrCreateFolder($cleanEventName, null);
        if (!$eventFolderId)
            throw new Exception("Failed to create event folder");

        $centerFolderId = $drive->findOrCreateFolder($cleanCenterName, $eventFolderId);
        if (!$centerFolderId)
            throw new Exception("Failed to create center folder");

        $categoryFolderId = $drive->findOrCreateFolder($cleanCategoryName, $centerFolderId);
        if (!$categoryFolderId)
            throw new Exception("Failed to create category folder");

        // For Local In-House, files go directly in Category folder (NO per-research folder)
        $eventStorageFolderId = $categoryFolderId;

        // ===== LOCATION 2: Paper Trail -> Local In-House Review -> Year -> {Paper_Trail_No} - {Title} =====
        $paperTrailRootId = $drive->findOrCreateFolder('Paper Trail', null);
        $localInHouseFolderId = $drive->findOrCreateFolder('Local In-House Review', $paperTrailRootId);
        $yearFolderId = $drive->findOrCreateFolder($year, $localInHouseFolderId);
        $researchFolderName = $paperTrailNo . ' - ' . $cleanTitle;
        $paperTrailFolderId = $drive->findOrCreateFolder($researchFolderName, $yearFolderId);

        // Upload Program File to BOTH locations
        $programDriveFileId = null;
        $programDriveViewUrl = null;
        $programDriveDownloadUrl = null;
        $programEventFileId = null;
        $programEventViewUrl = null;

        if (isset($_FILES['programFile']) && $_FILES['programFile']['error'] === UPLOAD_ERR_OK) {
            $tempProgramPath = $_FILES['programFile']['tmp_name'];
            $programFileName = 'program_file.pdf';
            $programEventFileName = 'Local In House - ' . $authorLastName . ' program_file.pdf';

            // Upload to Paper Trail
            $programPaperTrailResult = $drive->uploadFile($tempProgramPath, $programFileName, $paperTrailFolderId);
            if ($programPaperTrailResult['success']) {
                $drive->makeFilePublic($programPaperTrailResult['id']);
                $programDriveFileId = $programPaperTrailResult['id'];
                $programDriveViewUrl = "https://drive.google.com/file/d/{$programDriveFileId}/preview";
                $programDriveDownloadUrl = "https://drive.google.com/uc?id={$programDriveFileId}&export=download";
                error_log("Program file uploaded to Paper Trail: ID = $programDriveFileId");
            } else {
                throw new Exception("Program file upload to Paper Trail failed: " . ($programPaperTrailResult['error'] ?? 'Unknown error'));
            }

            // Upload to Event folder
            $programEventResult = $drive->uploadFile($tempProgramPath, $programEventFileName, $eventStorageFolderId);
            if ($programEventResult['success']) {
                $drive->makeFilePublic($programEventResult['id']);
                $programEventFileId = $programEventResult['id'];
                $programEventViewUrl = "https://drive.google.com/file/d/{$programEventFileId}/preview";
                error_log("Program file uploaded to Event folder: ID = $programEventFileId");
            } else {
                error_log("Program file upload to Event folder failed: " . ($programEventResult['error'] ?? 'Unknown error'));
                // Don't throw, continue with Paper Trail copy at least
            }
        }

        // Upload Certificate File to BOTH locations
        $certificateDriveFileId = null;
        $certificateDriveViewUrl = null;
        $certificateDriveDownloadUrl = null;
        $certificateEventFileId = null;
        $certificateEventViewUrl = null;

        if (isset($_FILES['certificateFile']) && $_FILES['certificateFile']['error'] === UPLOAD_ERR_OK) {
            $tempCertificatePath = $_FILES['certificateFile']['tmp_name'];
            $certificateFileName = 'certificate_file.pdf';
            $certificateEventFileName = 'Local In House - ' . $authorLastName . ' certificate_file.pdf';

            // Upload to Paper Trail
            $certificatePaperTrailResult = $drive->uploadFile($tempCertificatePath, $certificateFileName, $paperTrailFolderId);
            if ($certificatePaperTrailResult['success']) {
                $drive->makeFilePublic($certificatePaperTrailResult['id']);
                $certificateDriveFileId = $certificatePaperTrailResult['id'];
                $certificateDriveViewUrl = "https://drive.google.com/file/d/{$certificateDriveFileId}/preview";
                $certificateDriveDownloadUrl = "https://drive.google.com/uc?id={$certificateDriveFileId}&export=download";
                error_log("Certificate file uploaded to Paper Trail: ID = $certificateDriveFileId");
            } else {
                throw new Exception("Certificate file upload to Paper Trail failed: " . ($certificatePaperTrailResult['error'] ?? 'Unknown error'));
            }

            // Upload to Event folder
            $certificateEventResult = $drive->uploadFile($tempCertificatePath, $certificateEventFileName, $eventStorageFolderId);
            if ($certificateEventResult['success']) {
                $drive->makeFilePublic($certificateEventResult['id']);
                $certificateEventFileId = $certificateEventResult['id'];
                $certificateEventViewUrl = "https://drive.google.com/file/d/{$certificateEventFileId}/preview";
                error_log("Certificate file uploaded to Event folder: ID = $certificateEventFileId");
            } else {
                error_log("Certificate file upload to Event folder failed: " . ($certificateEventResult['error'] ?? 'Unknown error'));
                // Don't throw, continue with Paper Trail copy at least
            }
        }

        $rev = 'pending';
        $nullEndorsement = null;
        $insertResearchQuery = "INSERT INTO researchfile(
            paper_trail_no, senderid, endorsementid, event_id, author, coauthor, presenter,
            date_started, date_completed, title, final_symposium_title, event, status,
            category, center, campus, title_changed,
            drive_file_id, drive_view_url, drive_download_url,
            drive_event_folder_id, drive_center_folder_id, drive_category_folder_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

        $insertResearchStmt = $con->prepare($insertResearchQuery);
        if (!$insertResearchStmt) {
            throw new Exception("Prepare failed for researchfile: " . $con->error);
        }

        // For Local In-House, store the Event folder program file as the primary file
        $insertResearchStmt->bind_param(
            'siiissssssssssssissssss',
            $paperTrailNo,
            $senderId,
            $nullEndorsement,
            $eventId,
            $mainAuthor,
            $coAuthors,
            $presenter,
            $date_started,        
            $date_completed,      
            $documentTitle,
            $final_symposium_title, 
            $eventName,
            $rev,
            $category,
            $center,
            $campus,
            $title_changed,       
            $programEventFileId,
            $programEventViewUrl,
            $programDriveDownloadUrl,
            $eventFolderId,
            $centerFolderId,
            $categoryFolderId
        );

        if (!$insertResearchStmt->execute()) {
            throw new Exception("Failed to insert researchfile: " . $insertResearchStmt->error);
        }

        $researchId = $con->insert_id;
        $insertResearchStmt->close();

        error_log("Researchfile created with ID: $researchId for Local In-House");
        $query = "INSERT INTO local_inhouse (
            research_id,
            local_eventname,
            document_title, 
            campus, 
            category, 
            center,
            main_author, 
            co_authors,
            program_file_view_url, 
            program_file_download_url,
            certificate_file_view_url, 
            certificate_file_download_url,
            program_event_file_id,
            program_event_view_url,
            certificate_event_file_id,
            certificate_event_view_url,
            paper_trail_folder_id,
            event_folder_id,
            created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())";

        $stmt = $con->prepare($query);
        if (!$stmt) {
            throw new Exception("Prepare failed for local_inhouse: " . $con->error);
        }

        $stmt->bind_param(
            'isssssssssssssssss',
            $researchId,
            $localEventName,
            $documentTitle,
            $campus,
            $category,
            $center,
            $mainAuthor,
            $coAuthors,
            $programDriveViewUrl,
            $programDriveDownloadUrl,
            $certificateDriveViewUrl,
            $certificateDriveDownloadUrl,
            $programEventFileId,
            $programEventViewUrl,
            $certificateEventFileId,
            $certificateEventViewUrl,
            $paperTrailFolderId,
            $categoryFolderId
        );

        if (!$stmt->execute()) {
            throw new Exception("Failed to insert into local_inhouse: " . $stmt->error);
        }

        $localId = $con->insert_id;

        $response->saved_id = $localId;
        $response->research_id = $researchId;
        $response->paper_trail_no = $paperTrailNo;
        $response->status = true;
        $response->success = true;
        $response->message = "Local In-House Review saved successfully";

        $stmt->close();
        $con->close();

    } catch (Exception $e) {
        error_log("saveLocalInhouse error: " . $e->getMessage());
        $response->message = $e->getMessage();
        $response->status = false;
        $response->success = false;
    }

    ob_clean();
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($response);
    exit();
}
// symposium connected to local in house
if (isset($_POST['uploadSymposium'])) {
    $response = new stdClass();
    $response->status = false;
    $response->message = '';
    $response->success = false;
    $response->research_id = null;
    $response->local_inhouse_id = null;
    $response->paper_trail_no = null;
    $response->paper_trail_record_id = null;

    try {
        $con = new mysqli($host, $username, $pass, $dbName);
        if ($con->connect_error) {
            throw new Exception("Database connection failed: " . $con->connect_error);
        }
        $logger = new SubmissionLogger($con);
        // Start the log
        $logId = $logger->startLog($_SESSION['userId'] ?? 0, 'symposium', $presentationType ?? 'local', $eventId ?? null );

        $senderId = isset($_SESSION['userId']) ? $_SESSION['userId'] : 0;
        $eventType = isset($_POST['eventType']) ? trim($_POST['eventType']) : '';
        $eventId = isset($_POST['eventId']) ? (int) $_POST['eventId'] : 0;
        $presentationType = isset($_POST['presentation_type']) ? $_POST['presentation_type'] : 'university';
        
        // Common symposium fields
        $category = isset($_POST['category']) ? trim($_POST['category']) : '';
        $center = isset($_POST['center']) && $_POST['center'] !== 'null' && $_POST['center'] !== '' ? trim($_POST['center']) : null;
        $author = isset($_POST['author']) ? trim($_POST['author']) : '';
        $presenter = isset($_POST['presenter']) ? trim($_POST['presenter']) : '';
        $campus = isset($_POST['campus']) && $_POST['campus'] !== 'null' && $_POST['campus'] !== '' ? trim($_POST['campus']) : null;
        $coAuthor = isset($_POST['coAuthor']) ? $_POST['coAuthor'] : '[]';
        $date_started = isset($_POST['date_started']) && !empty($_POST['date_started']) ? $_POST['date_started'] : null;
        $date_completed = isset($_POST['date_completed']) && !empty($_POST['date_completed']) ? $_POST['date_completed'] : null;
        $finalSymposiumTitle = isset($_POST['final_symposium_title']) && !empty($_POST['final_symposium_title']) ? $_POST['final_symposium_title'] : null;
        $title_changed = isset($_POST['title_changed']) ? (int) $_POST['title_changed'] : 0;
        $fundSource = isset($_POST['fundSource']) ? trim($_POST['fundSource']) : '';

        $drive = new GoogleDriveService();

        function buildResearchersString($author, $coAuthor, $presenter) {
            $researchersParts = [];
            
            if (!empty($author)) {
                $researchersParts[] = trim($author);
            }
            
            $coAuthorsArray = json_decode($coAuthor, true) ?? [];
            if (!empty($coAuthorsArray) && is_array($coAuthorsArray)) {
                foreach ($coAuthorsArray as $coAuthorName) {
                    $coAuthorName = trim($coAuthorName);
                    if (!empty($coAuthorName) && !in_array($coAuthorName, $researchersParts)) {
                        $researchersParts[] = $coAuthorName;
                    }
                }
            }
            
            // Add presenter (if different from author and co-authors)
            if (!empty($presenter)) {
                $presenter = trim($presenter);
                if (!in_array($presenter, $researchersParts)) {
                    $researchersParts[] = $presenter;
                }
            }
            
            return implode(', ', $researchersParts);
        }

        if ($presentationType === 'local') {
            // ===== LOCAL IN-HOUSE SYMPOSIUM SUBMISSION =====
            $localEventName = isset($_POST['local_eventname']) ? trim($_POST['local_eventname']) : '';
            $localTitle = isset($_POST['local_title']) ? trim($_POST['local_title']) : '';
            $localCampus = isset($_POST['local_campus']) ? trim($_POST['local_campus']) : '';
            $localCategory = isset($_POST['local_category']) ? trim($_POST['local_category']) : '';
            $localCenter = isset($_POST['local_center']) ? trim($_POST['local_center']) : '';
            $localAuthor = isset($_POST['local_author']) ? trim($_POST['local_author']) : '';
            $localCoAuthors = isset($_POST['local_coAuthors']) ? $_POST['local_coAuthors'] : '[]';

            if (empty($localTitle) || empty($localAuthor)) {
                throw new Exception("Local In-House title and author are required");
            }
            
            // ===== GENERATE PAPER TRAIL NUMBER FOR LOCAL IN-HOUSE =====
            $paperTrailNo = generatePaperTrailNumber($con, $eventId, $localCenter, $localTitle, $localAuthor);
            
            $localDuplicateQuery = "SELECT 
                rf.id, 
                rf.title, 
                rf.author, 
                rf.event_id,
                rf.status,
                rf.symposium_submitted
            FROM researchfile rf
            WHERE rf.event_id = ? 
            AND TRIM(LOWER(rf.title)) = TRIM(LOWER(?))
            AND TRIM(LOWER(rf.author)) = TRIM(LOWER(?))
            AND rf.local_inhouse = 0
            AND rf.symposium_submitted = 1
            LIMIT 1";
            
            $symposiumStmt = $con->prepare($localDuplicateQuery);
            $symposiumStmt->bind_param("iss", $eventId, $localTitle, $localAuthor);
            $symposiumStmt->execute();
            $symposiumResult = $symposiumStmt->get_result();
            
            if ($symposiumResult->num_rows > 0) {
                $existing = $symposiumResult->fetch_assoc();
                
                // Check if it's the same user
                $userCheckQuery = "SELECT senderid FROM researchfile WHERE id = ?";
                $userStmt = $con->prepare($userCheckQuery);
                $userStmt->bind_param("i", $existing['id']);
                $userStmt->execute();
                $userResult = $userStmt->get_result();
                $userRow = $userResult->fetch_assoc();
                
                if ($userRow && $userRow['senderid'] == $senderId) {
                    // Same user - warn but allow
                    $response->duplicate_warning = true;
                    $response->message = "You have already submitted this paper to the symposium. Continuing will update your submission.";
                    $response->allow_continue = true;
                } else {
                    // Different user - block
                    throw new Exception("This paper has already been submitted to the symposium by another user.");
                }
            }

            $localDuplicateCheck = checkLocalInhouseDuplicate(
                $con, $localTitle, $localAuthor, $eventId, $senderId );

            if ($localDuplicateCheck['isDuplicate'] && is_array($localDuplicateCheck['existingRecord'])) {
                $localRecord = $localDuplicateCheck['existingRecord'];
                $logger->logDuplicate( 'local_inhouse', $localRecord['local_inhouse_id'] ?? null, $localRecord['senderid'] ?? null, true, $localDuplicateCheck['message'] );
                $response->message = $localDuplicateCheck['message'];
                $response->duplicate_warning = true;
                $response->existing_record = $localRecord;
                $response->allow_continue = false;
                $response->status = false;
                echo json_encode($response);
                exit();
            }

            // If same user has existing record but not submitted, warn but allow
            if (is_array($localDuplicateCheck['existingRecord'])) {
                $localRecord = $localDuplicateCheck['existingRecord'];
                if ($localRecord['senderid'] == $senderId) {
                    $response->duplicate_warning = true;
                    $response->message = "You have an existing Local In-House record with this title. Continuing will update it.";
                    // Allow continuation
                }
            }

            $researchData = [ 'title' => $localTitle, 'author' => $localAuthor, 'coauthor' => $localCoAuthors, 'presenter' => $presenter, 'event_id' => $eventId, 'category' => $localCategory, 'center' => $localCenter, 'campus' => $localCampus ];

            $fileData = [];
            if (isset($_FILES['researchDoc']) && $_FILES['researchDoc']['error'] === UPLOAD_ERR_OK) {
                $fileData['proposal_hash'] = generateFileHash($_FILES['researchDoc']['tmp_name']);
            }
            if (isset($_FILES['endorsementFile']) && $_FILES['endorsementFile']['error'] === UPLOAD_ERR_OK) {
                $fileData['endorsement_hash'] = generateFileHash($_FILES['endorsementFile']['tmp_name']);
            }
            if (isset($_FILES['programFile']) && $_FILES['programFile']['error'] === UPLOAD_ERR_OK) {
                $fileData['program_hash'] = generateFileHash($_FILES['programFile']['tmp_name']);
            }

            $fileDuplicateResult = checkDuplicateResearch($con, $researchData, $fileData);
            
            if ($fileDuplicateResult['isDuplicate'] && is_array($fileDuplicateResult['existingRecord'])) {
                $fileRecord = $fileDuplicateResult['existingRecord'];
                $existingSenderId = $fileRecord['senderid'] ?? null;
                
                if ($existingSenderId !== null && $existingSenderId == $senderId) {
                    // Same user - log as warning (not blocked)
                    $logger->logDuplicate(
                        'file_hash',
                        $fileRecord['id'] ?? null,
                        $existingSenderId,
                        false,  // not blocked, just warning
                        $fileDuplicateResult['duplicateReason'] ?? 'Duplicate file detected - same user'
                    );
                    $response->duplicate_warning = true;
                } else {
                    // Different user - block
                    $logger->logDuplicate(
                        'file_hash',
                        $fileRecord['id'] ?? null,
                        $existingSenderId,
                        true,  // blocked
                        $fileDuplicateResult['duplicateReason'] ?? 'Duplicate file detected - different user'
                    );
                    throw new Exception($fileDuplicateResult['duplicateReason'] ?? 'Duplicate submission detected');
                }
            }

            $currentYear = date('Y');

            // Clean names for folder creation
            $cleanEventName = cleanFolderNameForDrive($eventType);
            $cleanCategoryName = cleanFolderNameForDrive($localCategory);
            $cleanLocalTitle = cleanFolderNameForDrive($localTitle);
            $authorParts = explode(' ', trim($localAuthor));
            $authorLastName = end($authorParts);
            $authorLastName = cleanFolderNameForDrive($authorLastName);

            // Create folder structure: Event -> Category
            $eventFolderId = $drive->findOrCreateFolder($cleanEventName, null);
            if (!$eventFolderId) throw new Exception("Failed to create event folder");

            $categoryFolderId = $drive->findOrCreateFolder($cleanCategoryName, $eventFolderId);
            if (!$categoryFolderId) throw new Exception("Failed to create category folder");

            // Create entry folder for symposium files: {author last name} - {title keywords}
            $titleWords = explode(' ', trim($localTitle));
            $titleKeywords = implode('_', array_slice($titleWords, 0, 3));
            $titleKeywords = cleanFolderNameForDrive($titleKeywords);
            $entryFolderName = $authorLastName . ' - ' . $titleKeywords;
            $entryFolderId = $drive->findOrCreateFolder($entryFolderName, $categoryFolderId);
            
            // ===== STEP 1: UPLOAD SYMPOSIUM FILES TO ENTRY FOLDER =====
            $researchDriveFileId = null;
            $researchDriveViewUrl = null;
            $researchPaperTrailResult = null;
            
            if (isset($_FILES['researchDoc']) && $_FILES['researchDoc']['error'] === UPLOAD_ERR_OK) {
                $tempResearchPath = $_FILES['researchDoc']['tmp_name'];
                $finalTitle = $title_changed && !empty($finalSymposiumTitle) ? $finalSymposiumTitle : $localTitle;
                $cleanFinalTitle = cleanFolderNameForDrive($finalTitle);
                $researchFileName = $cleanFinalTitle . ' - completed research.pdf';
                
                $researchUploadResult = $drive->uploadFile($tempResearchPath, $researchFileName, $entryFolderId);
                if ($researchUploadResult['success']) {
                    $drive->makeFilePublic($researchUploadResult['id']);
                    $researchDriveFileId = $researchUploadResult['id'];
                    $researchDriveViewUrl = "https://drive.google.com/file/d/{$researchDriveFileId}/preview";
                    
                    $researchPaperTrailResult = uploadToPaperTrail(
                        $tempResearchPath,
                        $researchFileName,
                        $eventType,
                        $author,
                        $finalTitle,
                        'research',
                        false,
                        false,
                        false,
                        false,
                        $paperTrailNo
                    );
                } else {
                    throw new Exception("Failed to upload research file: " . ($researchUploadResult['error'] ?? 'Unknown error'));
                }
            } else {
                throw new Exception('Research file is required for symposium submission');
            }
            
            // Upload Endorsement File
            $endorsementDriveFileId = null;
            $endorsementDriveViewUrl = null;
            $endorsementPaperTrailResult = null;
            
            if (isset($_FILES['endorsementFile']) && $_FILES['endorsementFile']['error'] === UPLOAD_ERR_OK) {
                $tempEndorsementPath = $_FILES['endorsementFile']['tmp_name'];
                $finalTitle = $title_changed && !empty($finalSymposiumTitle) ? $finalSymposiumTitle : $localTitle;
                $cleanFinalTitle = cleanFolderNameForDrive($finalTitle);
                $endorsementFileName = $cleanFinalTitle . ' - endorsement letter.pdf';
                
                $endorsementUploadResult = $drive->uploadFile($tempEndorsementPath, $endorsementFileName, $entryFolderId);
                if ($endorsementUploadResult['success']) {
                    $drive->makeFilePublic($endorsementUploadResult['id']);
                    $endorsementDriveFileId = $endorsementUploadResult['id'];
                    $endorsementDriveViewUrl = "https://drive.google.com/file/d/{$endorsementDriveFileId}/preview";
                    
                    $endorsementPaperTrailResult = uploadToPaperTrail(
                        $tempEndorsementPath,
                        $endorsementFileName,
                        $eventType,
                        $author,
                        $finalTitle,
                        'endorsement',
                        false,
                        true,
                        false,
                        false,
                        $paperTrailNo
                    );
                } else {
                    throw new Exception("Failed to upload endorsement file: " . ($endorsementUploadResult['error'] ?? 'Unknown error'));
                }
            } else {
                throw new Exception('Endorsement file is required for symposium submission');
            }
            
            // Create endorsement record
            $defaultTime = date('Y-m-d H:i:s');
            $endorsementQuery = "INSERT INTO endorsement (
                senderid, center, campus, drive_file_id, drive_view_url, 
                drive_download_url, drive_event_folder_id, drive_center_folder_id, 
                drive_category_folder_id, drive_entry_folder_id, event, status, date
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
            
            $endorsementStmt = $con->prepare($endorsementQuery);
            $endorsementStatus = 'pending';
            $endorsementDriveDownloadUrl = "https://drive.google.com/uc?id={$endorsementDriveFileId}&export=download";
            $centerFolderId = null;
            $endorsementStmt->bind_param(
                'issssssssssss',
                $senderId,
                $center,
                $campus,
                $endorsementDriveFileId,
                $endorsementDriveViewUrl,
                $endorsementDriveDownloadUrl,
                $eventFolderId,
                $centerFolderId,
                $categoryFolderId,
                $entryFolderId,
                $eventType,
                $endorsementStatus,
                $defaultTime
            );
            
            if (!$endorsementStmt->execute()) {
                throw new Exception("Failed to save endorsement: " . $endorsementStmt->error);
            }
            
            $endorsementId = $con->insert_id;
            
            // ===== STEP 2: TITLE CHANGE CERTIFICATE LOCAL =====
            $titleCertificateViewUrl = null;
            $titleCertificateDownloadUrl = null;
            $titleCertificatePaperTrailResult = null;
            $titleCertificateDriveFileId = null;

            if ($title_changed && isset($_FILES['titleCertificateFile']) && $_FILES['titleCertificateFile']['error'] === UPLOAD_ERR_OK) {
                $tempCertificatePath = $_FILES['titleCertificateFile']['tmp_name'];
                $cleanLocalTitle = cleanFolderNameForDrive($localTitle);
                $titleCertificateName = $cleanLocalTitle . ' - certificate of title change.pdf';
                
                // ===== UPLOAD TO EVENT FOLDER (entry folder) =====
                $certificateUploadResult = $drive->uploadFile($tempCertificatePath, $titleCertificateName, $entryFolderId);
                if ($certificateUploadResult['success']) {
                    $drive->makeFilePublic($certificateUploadResult['id']);
                    $titleCertificateDriveFileId = $certificateUploadResult['id'];
                    $titleCertificateViewUrl = "https://drive.google.com/file/d/{$titleCertificateDriveFileId}/preview";
                    $titleCertificateDownloadUrl = "https://drive.google.com/uc?id={$titleCertificateDriveFileId}&export=download";
                    error_log("Title certificate uploaded to event folder: ID = $titleCertificateDriveFileId using original title: $localTitle");
                } else {
                    error_log("Failed to upload title certificate to event folder: " . ($certificateUploadResult['error'] ?? 'Unknown error'));
                }
                
                // ===== GET THE EXISTING RESEARCH FOLDER ID FROM PAPER TRAIL =====
                $existingResearchFolderId = null;
                if (isset($researchPaperTrailResult['research_folder_id']) && !empty($researchPaperTrailResult['research_folder_id'])) {
                    $existingResearchFolderId = $researchPaperTrailResult['research_folder_id'];
                    error_log("Using research folder ID from research file: $existingResearchFolderId");
                } elseif (isset($endorsementPaperTrailResult['research_folder_id']) && !empty($endorsementPaperTrailResult['research_folder_id'])) {
                    $existingResearchFolderId = $endorsementPaperTrailResult['research_folder_id'];
                    error_log("Using research folder ID from endorsement file: $existingResearchFolderId");
                } else {
                    error_log("No existing research folder ID found, will create new folder");
                }
                
                // ===== UPLOAD TO PAPER TRAIL - PASS EXISTING FOLDER ID =====
                $titleCertificatePaperTrailResult = uploadToPaperTrail(
                    $tempCertificatePath,
                    $titleCertificateName,
                    $eventType,
                    $author,
                    $localTitle,
                    'title_certificate',
                    false,
                    false,
                    true,
                    false,
                    $paperTrailNo,
                    $existingResearchFolderId
                );
                
                if ($titleCertificatePaperTrailResult && $titleCertificatePaperTrailResult['success']) {
                    error_log("Title certificate uploaded to Paper Trail successfully using original title: $localTitle");
                } else {
                    error_log("Failed to upload title certificate to Paper Trail: " . ($titleCertificatePaperTrailResult['error'] ?? 'Unknown error'));
                }
            }
            
            // ===== STEP 3: INSERT INTO researchfile TABLE =====
            $rev = 'pending';
            $originalTitle = isset($_POST['original_title']) ? trim($_POST['original_title']) : $localTitle;
            $localInhouseFlag = 1;
            $researchDriveDownloadUrl = "https://drive.google.com/uc?id={$researchDriveFileId}&export=download";
            $titleChanged = isset($_POST['title_changed']) ? (int)$_POST['title_changed'] : 0;
            $researchQuery = "INSERT INTO researchfile(
                paper_trail_no, senderid, endorsementid, event_id, author, coauthor, presenter,
                date_started, date_completed, title, final_symposium_title, event, status,
                category, center, campus, title_changed, local_inhouse,
                drive_file_id, drive_view_url, drive_download_url,
                drive_folder_id, drive_event_folder_id, drive_center_folder_id, 
                drive_category_folder_id, drive_entry_folder_id,
                title_certificate_view_url, title_certificate_download_url
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
            
            $researchStmt = $con->prepare($researchQuery);
            $centerFolderId = null;
            $researchStmt->bind_param(
                'siiissssssssssssisssssssssss',
                $paperTrailNo,
                $senderId,
                $endorsementId,
                $eventId,
                $author,
                $coAuthor,
                $presenter,
                $date_started,
                $date_completed,
                $originalTitle,
                $finalSymposiumTitle,
                $eventType,
                $rev,
                $category,
                $center,
                $campus,
                $title_changed,
                $localInhouseFlag,
                $researchDriveFileId,
                $researchDriveViewUrl,
                $researchDriveDownloadUrl,
                $entryFolderId,
                $eventFolderId,
                $centerFolderId,
                $categoryFolderId,
                $entryFolderId,
                $titleCertificateViewUrl,
                $titleCertificateDownloadUrl
            );
            
            if (!$researchStmt->execute()) {
                throw new Exception("Failed to insert researchfile: " . $researchStmt->error);
            }
            
            $researchId = $con->insert_id;
            $response->research_id = $researchId;
            
            // ===== INSERT INTO research_monitoring TABLE (LOCAL PATH) =====
            $projectTitle = !empty($finalSymposiumTitle) ? $finalSymposiumTitle : $originalTitle;
            $researchersString = buildResearchersString($author, $coAuthor, $presenter);

            $monitoringQuery = "INSERT INTO research_monitoring (
                research_id, project_title, researchers, start_date, fund_source, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, NOW(), NOW())";
            
            $monitoringStmt = $con->prepare($monitoringQuery);
            if ($monitoringStmt) {
                $monitoringStmt->bind_param('issss', $researchId, $projectTitle, $researchersString, $date_started, $fundSource);
                if ($monitoringStmt->execute()) {
                    error_log("Research monitoring record created for research_id: $researchId (Local)");
                } else {
                    error_log("Failed to insert research_monitoring (Local): " . $monitoringStmt->error);
                }
                $monitoringStmt->close();
            }
            
            // ===== STEP 4: UPLOAD LOCAL IN-HOUSE PROGRAM FILE =====
            $programDriveFileId = null;
            $programDriveViewUrl = null;
            $programPaperTrailResult = null;
            
            if (isset($_FILES['programFile']) && $_FILES['programFile']['error'] === UPLOAD_ERR_OK) {
                $tempProgramPath = $_FILES['programFile']['tmp_name'];
                $programFileName = 'Local In-House Program - ' . $cleanLocalTitle . '.pdf';
                
                $programUploadResult = $drive->uploadFile($tempProgramPath, $programFileName, $categoryFolderId);
                if ($programUploadResult['success']) {
                    $drive->makeFilePublic($programUploadResult['id']);
                    $programDriveFileId = $programUploadResult['id'];
                    $programDriveViewUrl = "https://drive.google.com/file/d/{$programDriveFileId}/preview";
                    
                    $programPaperTrailResult = uploadToPaperTrail(
                        $tempProgramPath,
                        $programFileName,
                        $eventType,
                        $localAuthor,
                        $localTitle,
                        'program',
                        true,
                        false,
                        false,
                        true,
                        $paperTrailNo
                    );
                }
            }

            // ===== STEP 5: LOCAL IN-HOUSE CERTIFICATE FILE =====
            $certificateDriveFileId = null;
            $certificateDriveViewUrl = null;
            $certificateDriveDownloadUrl = null;
            $localCertificatePaperTrailResult = null;
            
            if (isset($_FILES['local_certificateFile']) && $_FILES['local_certificateFile']['error'] === UPLOAD_ERR_OK) {
                $tempCertificatePath = $_FILES['local_certificateFile']['tmp_name'];
                $localCertificateFileName = 'Local In-House Certificate - ' . $cleanLocalTitle . '.pdf';
                
                $certificateUploadResult = $drive->uploadFile($tempCertificatePath, $localCertificateFileName, $categoryFolderId);
                if ($certificateUploadResult['success']) {
                    $drive->makeFilePublic($certificateUploadResult['id']);
                    $certificateDriveFileId = $certificateUploadResult['id'];
                    $certificateDriveViewUrl = "https://drive.google.com/file/d/{$certificateDriveFileId}/preview";
                    $certificateDriveDownloadUrl = "https://drive.google.com/uc?id={$certificateDriveFileId}&export=download";
                    
                    $localCertificatePaperTrailResult = uploadToPaperTrail(
                        $tempCertificatePath,
                        $localCertificateFileName,
                        $eventType,
                        $localAuthor,
                        $localTitle,
                        'certificate',
                        false,
                        false,
                        true,
                        true,
                        $paperTrailNo
                    );
                }
            }

            // ===== STEP 6: INSERT INTO local_inhouse TABLE =====
            // NOW WITH paper_trail_no column
            $localQuery = "INSERT INTO local_inhouse (
                paper_trail_no, research_id, local_eventname, document_title, campus, category, center, main_author, co_authors,
                program_file_view_url, program_file_download_url,
                certificate_file_view_url, certificate_file_download_url,
                created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())";

            $localStmt = $con->prepare($localQuery);
            $programDownloadUrl = $programDriveFileId ? "https://drive.google.com/uc?id={$programDriveFileId}&export=download" : null;
            
            $localStmt->bind_param(
                'sisssssssssss',
                $paperTrailNo,
                $researchId,
                $localEventName,
                $localTitle,
                $localCampus,
                $localCategory,
                $localCenter,
                $localAuthor,
                $localCoAuthors,
                $programDriveViewUrl,
                $programDownloadUrl,
                $certificateDriveViewUrl,
                $certificateDriveDownloadUrl
            );
            
            if (!$localStmt->execute()) {
                throw new Exception("Failed to insert local_inhouse: " . $localStmt->error);
            }
            
            $localInhouseId = $con->insert_id;
            $response->local_inhouse_id = $localInhouseId;
            $response->paper_trail_no = $paperTrailNo;
            
            // ===== STEP 7: UPDATE researchfile WITH CERTIFICATE FILE IDs =====
            if ($certificateDriveFileId) {
                $updateResearchQuery = "UPDATE researchfile SET 
                    certificate_drive_file_id = ?,
                    certificate_drive_view_url = ?
                WHERE id = ?";
                
                $updateStmt = $con->prepare($updateResearchQuery);
                $updateStmt->bind_param('ssi', $certificateDriveFileId, $certificateDriveViewUrl, $researchId);
                $updateStmt->execute();
                $updateStmt->close();
            }
            
            // ===== STEP 8: SAVE PAPER TRAIL RECORDS =====
            if ($researchPaperTrailResult && $researchPaperTrailResult['success']) {
                savePaperTrailRecord($con, $researchId, $paperTrailNo, $currentYear, 'Symposium', $researchPaperTrailResult);
            }
            
            if ($endorsementPaperTrailResult && $endorsementPaperTrailResult['success']) {
                savePaperTrailRecord($con, $researchId, $paperTrailNo, $currentYear, 'Symposium', $endorsementPaperTrailResult);
            }
            
            if ($titleCertificatePaperTrailResult && $titleCertificatePaperTrailResult['success']) {
                savePaperTrailRecord($con, $researchId, $paperTrailNo, $currentYear, 'Symposium', $titleCertificatePaperTrailResult);
            }
            
            if ($programPaperTrailResult && $programPaperTrailResult['success']) {
                savePaperTrailRecord($con, $researchId, $paperTrailNo, $currentYear, 'Local In-House Review', $programPaperTrailResult);
            }
            
            if ($localCertificatePaperTrailResult && $localCertificatePaperTrailResult['success']) {
                savePaperTrailRecord($con, $researchId, $paperTrailNo, $currentYear, 'Local In-House Review', $localCertificatePaperTrailResult);
            }
            
            // ===== SET $localInhouseId for logging =====
            // Already set above, but ensure it exists
            if (!isset($localInhouseId)) {
                $localInhouseId = null;
            }
            
        } else {
            // ===== UNIVERSITY SYMPOSIUM SUBMISSION =====
            $originalTitle = isset($_POST['original_title']) ? trim($_POST['original_title']) : '';
            $originalAuthor = isset($_POST['original_author']) ? trim($_POST['original_author']) : '';
            $originalCategory = isset($_POST['original_category']) ? trim($_POST['original_category']) : null;
            $originalCenter = isset($_POST['original_center']) ? trim($_POST['original_center']) : null;
            $originalCoauthors = isset($_POST['original_coauthors']) ? $_POST['original_coauthors'] : '[]';

            $selectedInhouseId = isset($_POST['selected_inhouse_id']) ? (int) $_POST['selected_inhouse_id'] : null;
            $currentYear = date('Y');
            
            if (empty($originalTitle) || empty($originalAuthor)) {
                throw new Exception("Missing required fields for Symposium submission");
            }
            
            // ===== GET THE PAPER TRAIL NUMBER FROM THE SELECTED IN-HOUSE REVIEW =====
            // This is REQUIRED - no fallback to generate new number
            if (!$selectedInhouseId) {
                throw new Exception("Please select an accepted in-house review for this symposium submission.");
            }
            
            $paperTrailQuery = "SELECT paper_trail_no FROM researchfile WHERE id = ?";
            $paperTrailStmt = $con->prepare($paperTrailQuery);
            $paperTrailStmt->bind_param("i", $selectedInhouseId);
            $paperTrailStmt->execute();
            $paperTrailResult = $paperTrailStmt->get_result();
            $paperTrailRow = $paperTrailResult->fetch_assoc();
            $paperTrailStmt->close();
            
            // ===== PAPER TRAIL NUMBER IS MANDATORY - NO FALLBACK =====
            if (!$paperTrailRow || empty($paperTrailRow['paper_trail_no'])) {
                throw new Exception("The selected in-house review does not have a paper trail number. This is a required field for symposium submission.");
            }
            
            $paperTrailNo = $paperTrailRow['paper_trail_no'];
            error_log("Using paper trail number from in-house review ID $selectedInhouseId: $paperTrailNo");
            
            $symposiumDuplicateQuery = "SELECT 
                rf.id, 
                rf.title, 
                rf.author, 
                rf.event_id,
                rf.status,
                rf.symposium_submitted,
                rf.senderid
            FROM researchfile rf
            WHERE rf.event_id = ? 
            AND TRIM(LOWER(rf.title)) = TRIM(LOWER(?))
            AND TRIM(LOWER(rf.author)) = TRIM(LOWER(?))
            AND rf.local_inhouse = 0
            AND (rf.symposium_submitted = 1 OR rf.status = 'pending' OR rf.status = 'accepted' OR rf.status IS NULL)
            ORDER BY rf.id DESC
            LIMIT 1";

            $symposiumStmt = $con->prepare($symposiumDuplicateQuery);
            $symposiumStmt->bind_param("iss", $eventId, $originalTitle, $author);
            $symposiumStmt->execute();
            $symposiumResult = $symposiumStmt->get_result();

            if ($symposiumResult->num_rows > 0) {
                $existing = $symposiumResult->fetch_assoc();
                
                // Check if it's the same user
                if ($existing['senderid'] == $senderId) {
                    // Same user - warn but allow
                    $response->duplicate_warning = true;
                    $response->message = "You have already submitted this paper to the symposium. Continuing will update your submission.";
                    $response->allow_continue = true;
                    $response->existing_id = $existing['id'];
                } else {
                    // Different user - block
                    throw new Exception("This paper has already been submitted to the symposium by another user.");
                }
            }

            $researchData = [
                'title' => $originalTitle,
                'author' => $author,
                'coauthor' => $coAuthor,
                'presenter' => $presenter,
                'event_id' => $eventId,
                'category' => $category,
                'center' => $center,
                'campus' => $campus
            ];
            
            $existingResearch = checkDuplicateResearch($con, $researchData, []);
            if ($existingResearch['isDuplicate'] && is_array($existingResearch['existingRecord'])) {
                $existingRecord = $existingResearch['existingRecord'];
                $existingSenderId = $existingRecord['senderid'] ?? null;
                
                if ($existingSenderId !== null && $existingSenderId == $senderId) {
                    $response->duplicate_warning = true;
                    $response->message = "You already have a symposium submission with this title and author. Continuing will update it.";
                    $response->allow_continue = true;
                    $response->existing_id = $existingRecord['id'];
                } else {
                    throw new Exception("A symposium submission with this title and author already exists.");
                }
            }

            $fileData = [];
            if (isset($_FILES['researchDoc']) && $_FILES['researchDoc']['error'] === UPLOAD_ERR_OK) {
                $fileData['proposal_hash'] = generateFileHash($_FILES['researchDoc']['tmp_name']);
            }
            if (isset($_FILES['endorsementFile']) && $_FILES['endorsementFile']['error'] === UPLOAD_ERR_OK) {
                $fileData['endorsement_hash'] = generateFileHash($_FILES['endorsementFile']['tmp_name']);
            }

            // Only run file duplicate check if we have file hashes
            if (!empty($fileData)) {
                $fileDuplicateResult = checkDuplicateResearch($con, $researchData, $fileData);
                
                if ($fileDuplicateResult['isDuplicate'] && is_array($fileDuplicateResult['existingRecord'])) {
                    $fileRecord = $fileDuplicateResult['existingRecord'];
                    $existingSenderId = $fileRecord['senderid'] ?? null;
                    
                    if ($existingSenderId !== null && $existingSenderId == $senderId) {
                        $response->duplicate_warning = true;
                        $response->message .= " You already have a symposium submission with these files. Continuing will update it.";
                    } else {
                        throw new Exception($fileDuplicateResult['duplicateReason'] ?? 'Duplicate file detected');
                    }
                }
            }

            $cleanEventName = cleanFolderNameForDrive($eventType);
            $cleanCategoryName = cleanFolderNameForDrive($category);
            $authorParts = explode(' ', trim($author));
            $authorLastName = end($authorParts);
            $authorLastName = cleanFolderNameForDrive($authorLastName);
            
            // Get keywords from title for folder name
            $titleWords = explode(' ', trim($originalTitle));
            $titleKeywords = implode('_', array_slice($titleWords, 0, 3));
            $titleKeywords = cleanFolderNameForDrive($titleKeywords);
            $entryFolderName = $authorLastName . ' - ' . $titleKeywords;
            //folder structure
            $eventFolderId = $drive->findOrCreateFolder($cleanEventName, null);
            if (!$eventFolderId) throw new Exception("Failed to create event folder");
            
            $categoryFolderId = $drive->findOrCreateFolder($cleanCategoryName, $eventFolderId);
            if (!$categoryFolderId) throw new Exception("Failed to create category folder");
            
            $entryFolderId = $drive->findOrCreateFolder($entryFolderName, $categoryFolderId);
            if (!$entryFolderId) throw new Exception("Failed to create entry folder");
            
            // Upload Research File
            $researchDriveFileId = null;
            $researchDriveViewUrl = null;
            $researchPaperTrailResult = null;
            
            if (isset($_FILES['researchDoc']) && $_FILES['researchDoc']['error'] === UPLOAD_ERR_OK) {
                $tempResearchPath = $_FILES['researchDoc']['tmp_name'];
                $cleanTitle = cleanFolderNameForDrive($originalTitle);
                $researchFileName = $cleanTitle . ' - completed research.pdf';
                
                $researchUploadResult = $drive->uploadFile($tempResearchPath, $researchFileName, $entryFolderId);
                if ($researchUploadResult['success']) {
                    $drive->makeFilePublic($researchUploadResult['id']);
                    $researchDriveFileId = $researchUploadResult['id'];
                    $researchDriveViewUrl = "https://drive.google.com/file/d/{$researchDriveFileId}/preview";
                    
                    $researchPaperTrailResult = uploadToPaperTrail(
                        $tempResearchPath,
                        $researchFileName,
                        $eventType,
                        $author,
                        $originalTitle,
                        'research',
                        false,
                        false,
                        false,
                        false,
                        $paperTrailNo
                    );
                }
            }
            
            // Upload Endorsement File
            $endorsementDriveFileId = null;
            $endorsementDriveViewUrl = null;
            $endorsementPaperTrailResult = null;
            
            if (isset($_FILES['endorsementFile']) && $_FILES['endorsementFile']['error'] === UPLOAD_ERR_OK) {
                $tempEndorsementPath = $_FILES['endorsementFile']['tmp_name'];
                $cleanTitle = cleanFolderNameForDrive($originalTitle);
                $endorsementFileName = $cleanTitle . ' - endorsement letter.pdf';
                
                $endorsementUploadResult = $drive->uploadFile($tempEndorsementPath, $endorsementFileName, $entryFolderId);
                if ($endorsementUploadResult['success']) {
                    $drive->makeFilePublic($endorsementUploadResult['id']);
                    $endorsementDriveFileId = $endorsementUploadResult['id'];
                    $endorsementDriveViewUrl = "https://drive.google.com/file/d/{$endorsementDriveFileId}/preview";
                    
                    $endorsementPaperTrailResult = uploadToPaperTrail(
                        $tempEndorsementPath,
                        $endorsementFileName,
                        $eventType,
                        $author,
                        $originalTitle,
                        'endorsement',
                        false,
                        true,
                        false,
                        false,
                        $paperTrailNo
                    );
                }
            }
            
            // Create endorsement record
            $defaultTime = date('Y-m-d H:i:s');
            $endorsementQuery = "INSERT INTO endorsement (
                senderid, center, campus, drive_file_id, drive_view_url, 
                drive_download_url, drive_event_folder_id, drive_center_folder_id, 
                drive_category_folder_id, drive_entry_folder_id, event, status, date
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
            
            $endorsementStmt = $con->prepare($endorsementQuery);
            $endorsementStatus = 'pending';
            $endorsementDriveDownloadUrl = "https://drive.google.com/uc?id={$endorsementDriveFileId}&export=download";
            $centerFolderId = null;
            $endorsementStmt->bind_param(
                'issssssssssss',
                $senderId,
                $center,
                $campus,
                $endorsementDriveFileId,
                $endorsementDriveViewUrl,
                $endorsementDriveDownloadUrl,
                $eventFolderId,
                $centerFolderId,
                $categoryFolderId,
                $entryFolderId,
                $eventType,
                $endorsementStatus,
                $defaultTime
            );
            
            if (!$endorsementStmt->execute()) {
                throw new Exception("Failed to save endorsement: " . $endorsementStmt->error);
            }
            
            $endorsementId = $con->insert_id;
            
            $titleCertificateViewUrl = null;
            $titleCertificateDownloadUrl = null;
            $titleCertificatePaperTrailResult = null;
            $titleCertificateDriveFileId = null;

            if ($title_changed && isset($_FILES['titleCertificateFile']) && $_FILES['titleCertificateFile']['error'] === UPLOAD_ERR_OK) {
                $tempCertificatePath = $_FILES['titleCertificateFile']['tmp_name'];
                $cleanOriginalTitle = cleanFolderNameForDrive($originalTitle);
                $titleCertificateName = $cleanOriginalTitle . ' - certificate of title change.pdf';
                
                $certificateUploadResult = $drive->uploadFile($tempCertificatePath, $titleCertificateName, $entryFolderId);
                if ($certificateUploadResult['success']) {
                    $drive->makeFilePublic($certificateUploadResult['id']);
                    $titleCertificateDriveFileId = $certificateUploadResult['id'];
                    $titleCertificateViewUrl = "https://drive.google.com/file/d/{$titleCertificateDriveFileId}/preview";
                    $titleCertificateDownloadUrl = "https://drive.google.com/uc?id={$titleCertificateDriveFileId}&export=download";
                    error_log("University title certificate uploaded to entry folder: ID = $titleCertificateDriveFileId using original title: $originalTitle");
                } else {
                    error_log("Failed to upload title certificate to entry folder: " . ($certificateUploadResult['error'] ?? 'Unknown error'));
                }
                
                $existingResearchFolderId = null;
                if (isset($researchPaperTrailResult['research_folder_id']) && !empty($researchPaperTrailResult['research_folder_id'])) {
                    $existingResearchFolderId = $researchPaperTrailResult['research_folder_id'];
                    error_log("Using research folder ID from research file: $existingResearchFolderId");
                } elseif (isset($endorsementPaperTrailResult['research_folder_id']) && !empty($endorsementPaperTrailResult['research_folder_id'])) {
                    $existingResearchFolderId = $endorsementPaperTrailResult['research_folder_id'];
                    error_log("Using research folder ID from endorsement file: $existingResearchFolderId");
                } else {
                    error_log("No existing research folder ID found, will create new folder");
                }
                
                $titleCertificatePaperTrailResult = uploadToPaperTrail(
                    $tempCertificatePath,
                    $titleCertificateName, 
                    $eventType,
                    $author,
                    $originalTitle, 
                    'title_certificate',
                    false,
                    false,
                    true,
                    false,
                    $paperTrailNo,
                    $existingResearchFolderId 
                );
                
                if ($titleCertificatePaperTrailResult && $titleCertificatePaperTrailResult['success']) {
                    error_log("University title certificate uploaded to Paper Trail successfully using original title: $originalTitle");
                } else {
                    error_log("Failed to upload title certificate to Paper Trail: " . ($titleCertificatePaperTrailResult['error'] ?? 'Unknown error'));
                }
            }
            
            $rev = 'pending';
            $titleChanged = isset($_POST['title_changed']) ? (int)$_POST['title_changed'] : 0;
            $researchQuery = "INSERT INTO researchfile(
                paper_trail_no, senderid, endorsementid, event_id, author, coauthor, presenter,
                date_started, date_completed, title, final_symposium_title, event, status,
                category, center, campus, drive_file_id, drive_view_url, drive_download_url,
                drive_folder_id, drive_event_folder_id, drive_center_folder_id, 
                drive_category_folder_id, drive_entry_folder_id, title_changed,
                title_certificate_view_url, title_certificate_download_url
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

            $researchStmt = $con->prepare($researchQuery);
            $researchDriveDownloadUrl = "https://drive.google.com/uc?id={$researchDriveFileId}&export=download";
            $centerFolderId = null;
            $researchStmt->bind_param(
                'siiissssssssssssssssssssiss',
                $paperTrailNo,
                $senderId,
                $endorsementId,
                $eventId,
                $author,
                $coAuthor,
                $presenter,
                $date_started,
                $date_completed,
                $originalTitle,
                $finalSymposiumTitle,
                $eventType,
                $rev,
                $category,
                $center,
                $campus,
                $researchDriveFileId,
                $researchDriveViewUrl,
                $researchDriveDownloadUrl,
                $entryFolderId,
                $eventFolderId,
                $centerFolderId,
                $categoryFolderId,
                $entryFolderId,
                $title_changed,
                $titleCertificateViewUrl,
                $titleCertificateDownloadUrl
            );
            
            if (!$researchStmt->execute()) {
                throw new Exception("Failed to insert researchfile: " . $researchStmt->error);
            }
            
            $researchId = $con->insert_id;
            $response->research_id = $researchId;
            $response->paper_trail_no = $paperTrailNo;

            // ===== INSERT INTO research_monitoring TABLE (UNIVERSITY PATH) =====
            $projectTitle = !empty($finalSymposiumTitle) ? $finalSymposiumTitle : $originalTitle;
            $researchersString = buildResearchersString($author, $coAuthor, $presenter);

            $monitoringQuery = "INSERT INTO research_monitoring (
                research_id, project_title, researchers, start_date, fund_source, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, NOW(), NOW())";
            
            $monitoringStmt = $con->prepare($monitoringQuery);
            if ($monitoringStmt) {
                $monitoringStmt->bind_param('issss', $researchId, $projectTitle, $researchersString, $date_started, $fundSource);
                if ($monitoringStmt->execute()) {
                    error_log("Research monitoring record created for research_id: $researchId (University)");
                } else {
                    error_log("Failed to insert research_monitoring (University): " . $monitoringStmt->error);
                }
                $monitoringStmt->close();
            }

            // ===== MARK THE ORIGINAL IN-HOUSE RESEARCH AS SUBMITTED =====
            if ($selectedInhouseId) {
                $updateSubmittedQuery = "UPDATE researchfile SET symposium_submitted = 1 WHERE id = ?";
                $updateSubmittedStmt = $con->prepare($updateSubmittedQuery);
                $updateSubmittedStmt->bind_param("i", $selectedInhouseId);
                $updateSubmittedStmt->execute();
                $updateSubmittedStmt->close();
                error_log("Marked research ID $selectedInhouseId as symposium_submitted");
            }
    
            // Save Paper Trail records for university symposium
            if ($researchPaperTrailResult && $researchPaperTrailResult['success']) {
                savePaperTrailRecord($con, $researchId, $paperTrailNo, $currentYear, 'Symposium', $researchPaperTrailResult);
            }
            
            if ($endorsementPaperTrailResult && $endorsementPaperTrailResult['success']) {
                savePaperTrailRecord($con, $researchId, $paperTrailNo, $currentYear, 'Symposium', $endorsementPaperTrailResult);
            }
            
            if ($titleCertificatePaperTrailResult && $titleCertificatePaperTrailResult['success']) {
                savePaperTrailRecord($con, $researchId, $paperTrailNo, $currentYear, 'Symposium', $titleCertificatePaperTrailResult);
            }
            
            // ===== SET $localInhouseId TO NULL FOR UNIVERSITY SUBMISSIONS =====
            $localInhouseId = null;
            $response->local_inhouse_id = null;
        }

        // ===== COMMIT TRANSACTION =====
        $con->commit();

        // ===== SET RESPONSE =====
        $response->status = true;
        $response->success = true;
        $response->message = "Symposium submission successful! Files have been saved to both event folder and Paper Trail.";

        // ===== LOG SUCCESS BEFORE CLOSING CONNECTION =====
        if (isset($logger) && $logger) {
            $logger->logSuccess(
                $researchId ?? null, 
                $endorsementId ?? null, 
                $localInhouseId ?? null,
                [
                    'paper_trail_no' => $paperTrailNo ?? null,
                    'event_type' => $eventType ?? null
                ]
            );

            // Log file uploads
            if (isset($researchDriveFileId) && isset($_FILES['researchDoc']) && $_FILES['researchDoc']['error'] === UPLOAD_ERR_OK) {
                $logger->logFileUpload(
                    'research',
                    $_FILES['researchDoc']['name'],
                    $_FILES['researchDoc']['size'],
                    'success',
                    $researchDriveFileId,
                    $entryFolderId ?? null,
                    $researchDriveViewUrl ?? null
                );
            }

            if (isset($endorsementDriveFileId) && isset($_FILES['endorsementFile']) && $_FILES['endorsementFile']['error'] === UPLOAD_ERR_OK) {
                $logger->logFileUpload(
                    'endorsement',
                    $_FILES['endorsementFile']['name'],
                    $_FILES['endorsementFile']['size'], 
                    'success', 
                    $endorsementDriveFileId, 
                    $entryFolderId ?? null, 
                    $endorsementDriveViewUrl ?? null
                );
            }
        }

        // ===== NOW CLOSE THE CONNECTION =====
        if (isset($con) && $con) {
            $con->close();
        }

        // ===== RETURN RESPONSE =====
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($response);
        exit();

    } catch (Exception $e) {
        if (isset($con) && $con) {
            $con->rollback();
        }
        error_log("uploadSymposium error: " . $e->getMessage());
        $response->message = $e->getMessage();
        $response->status = false;
        $response->success = false;
        
        // On failure - check if logger exists
        if (isset($logger) && $logger) {
            $logger->logFailure($e->getMessage(), get_class($e), null, [
                'exception_type' => get_class($e),
                'presentation_type' => $presentationType ?? 'unknown'
            ]);

            // Log any failed file uploads using a helper function instead of $this
            if (isset($_FILES['researchDoc']) && $_FILES['researchDoc']['error'] !== UPLOAD_ERR_OK) {
                $errorMsg = getUploadErrorMessage($_FILES['researchDoc']['error'] ?? UPLOAD_ERR_NO_FILE);
                $logger->logFileUpload(
                    'research',
                    $_FILES['researchDoc']['name'] ?? 'unknown',
                    0,
                    'failed',
                    null,
                    null,
                    null,
                    $errorMsg
                );
            }
        }

        // Return error response
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($response);
        exit();
    }
}

function savePaperTrailRecord($con, $researchId, $paperTrailNo, $year, $submissionType, $paperTrailResult) {
    // Check if this is a title certificate
    $isTitleCertificate = isset($paperTrailResult['file_type']) && $paperTrailResult['file_type'] === 'title_certificate';
    
    $paperTrailQuery = "INSERT INTO paper_trail_files (
        research_id, 
        paper_trail_no, 
        submission_type, 
        year,
        paper_trail_root_id, 
        submission_folder_id, 
        year_folder_id,
        research_folder_id, 
        research_folder_name,
        researchfile_drive_view_url,
        researchfile_drive_download_url,
        endorsement_drive_view_url,
        endorsement_drive_download_url,
        program_drive_view_url,
        program_drive_download_url,
        certificate_drive_view_url,
        certificate_drive_download_url,
        title_certificate_view_url,
        title_certificate_download_url,
        created_at
    ) VALUES (
        ?, ?, ?, ?,
        ?, ?, ?,
        ?, ?,
        ?, ?,
        ?, ?,
        ?, ?,
        ?, ?,
        ?, ?,
        NOW()
    )";
    
    $paperTrailStmt = $con->prepare($paperTrailQuery);
    
    // Extract values from paperTrailResult
    $researchfileViewUrl = isset($paperTrailResult['researchfile_drive_view_url']) ? $paperTrailResult['researchfile_drive_view_url'] : (isset($paperTrailResult['drive_view_url']) && $paperTrailResult['file_type'] === 'research' ? $paperTrailResult['drive_view_url'] : null);
    $researchfileDownloadUrl = isset($paperTrailResult['researchfile_drive_download_url']) ? $paperTrailResult['researchfile_drive_download_url'] : (isset($paperTrailResult['drive_download_url']) && $paperTrailResult['file_type'] === 'research' ? $paperTrailResult['drive_download_url'] : null);
    
    $endorsementViewUrl = isset($paperTrailResult['endorsement_drive_view_url']) ? $paperTrailResult['endorsement_drive_view_url'] : (isset($paperTrailResult['drive_view_url']) && isset($paperTrailResult['file_type']) && $paperTrailResult['file_type'] === 'endorsement' ? $paperTrailResult['drive_view_url'] : null);
    $endorsementDownloadUrl = isset($paperTrailResult['endorsement_drive_download_url']) ? $paperTrailResult['endorsement_drive_download_url'] : (isset($paperTrailResult['drive_download_url']) && isset($paperTrailResult['file_type']) && $paperTrailResult['file_type'] === 'endorsement' ? $paperTrailResult['drive_download_url'] : null);
    
    $programViewUrl = isset($paperTrailResult['program_drive_view_url']) ? $paperTrailResult['program_drive_view_url'] : null;
    $programDownloadUrl = isset($paperTrailResult['program_drive_download_url']) ? $paperTrailResult['program_drive_download_url'] : null;
    
    $certificateViewUrl = isset($paperTrailResult['certificate_drive_view_url']) ? $paperTrailResult['certificate_drive_view_url'] : (isset($paperTrailResult['drive_view_url']) && isset($paperTrailResult['file_type']) && $paperTrailResult['file_type'] === 'certificate' ? $paperTrailResult['drive_view_url'] : null);
    $certificateDownloadUrl = isset($paperTrailResult['certificate_drive_download_url']) ? $paperTrailResult['certificate_drive_download_url'] : (isset($paperTrailResult['drive_download_url']) && isset($paperTrailResult['file_type']) && $paperTrailResult['file_type'] === 'certificate' ? $paperTrailResult['drive_download_url'] : null);
    
    // Title certificate - always use the title_certificate specific fields
    $titleCertificateViewUrl = isset($paperTrailResult['title_certificate_view_url']) ? $paperTrailResult['title_certificate_view_url'] : (isset($paperTrailResult['drive_view_url']) && $isTitleCertificate ? $paperTrailResult['drive_view_url'] : null);
    $titleCertificateDownloadUrl = isset($paperTrailResult['title_certificate_download_url']) ? $paperTrailResult['title_certificate_download_url'] : (isset($paperTrailResult['drive_download_url']) && $isTitleCertificate ? $paperTrailResult['drive_download_url'] : null);
    
    // Get folder values
    $paperTrailRootId = isset($paperTrailResult['paper_trail_root_id']) ? $paperTrailResult['paper_trail_root_id'] : null;
    $subTypeFolderId = isset($paperTrailResult['sub_type_folder_id']) ? $paperTrailResult['sub_type_folder_id'] : null;
    $yearFolderId = isset($paperTrailResult['year_folder_id']) ? $paperTrailResult['year_folder_id'] : null;
    $researchFolderId = isset($paperTrailResult['research_folder_id']) ? $paperTrailResult['research_folder_id'] : null;
    $researchFolderName = isset($paperTrailResult['research_folder_name']) ? $paperTrailResult['research_folder_name'] : null;
    
    $paperTrailStmt->bind_param(
        'issssssssssssssssss',
        $researchId,
        $paperTrailNo,
        $submissionType,
        $year,
        $paperTrailRootId,
        $subTypeFolderId,
        $yearFolderId,
        $researchFolderId,
        $researchFolderName,
        $researchfileViewUrl,
        $researchfileDownloadUrl,
        $endorsementViewUrl,
        $endorsementDownloadUrl,
        $programViewUrl,
        $programDownloadUrl,
        $certificateViewUrl,
        $certificateDownloadUrl,
        $titleCertificateViewUrl,
        $titleCertificateDownloadUrl
    );
    
    $paperTrailStmt->execute();
    $paperTrailStmt->close();
}

if (isset($_POST['searchInhouseTitles'])) {
    while (ob_get_level())
        ob_end_clean();
    ob_start();

    $response = new stdClass();
    $response->status = false;
    $response->list = [];
    $response->message = '';

    try {
        if ($con = new mysqli($host, $username, $pass, $dbName)) {

            $searchTerm = isset($_POST['search']) ? trim($_POST['search']) : '';
            $searchPattern = '%' . $con->real_escape_string($searchTerm) . '%';

            $query = "SELECT DISTINCT rf.title, rf.author, rf.presenter, rf.drive_view_url, rf.id
                      FROM researchfile rf
                      INNER JOIN endorsement e ON rf.endorsementid = e.id
                      WHERE e.status = 'accepted'
                      AND (rf.event LIKE '%In House Review%' OR rf.event LIKE '%In-House Review%')
                      AND (rf.title LIKE ? OR rf.author LIKE ? OR rf.presenter LIKE ?)
                      ORDER BY rf.title ASC
                      LIMIT 20";

            $stmt = $con->prepare($query);
            if (!$stmt) {
                throw new Exception("Prepare failed: " . $con->error);
            }

            $stmt->bind_param("sss", $searchPattern, $searchPattern, $searchPattern);
            $stmt->execute();
            $result = $stmt->get_result();

            while ($row = $result->fetch_assoc()) {
                $item = new stdClass();
                $item->title = $row['title'];
                $item->author = $row['author'];
                $item->presenter = $row['presenter'];
                $item->drive_view_url = $row['drive_view_url'];
                $item->id = $row['id'];
                $response->list[] = $item;
            }

            $response->status = true;
            $response->message = 'Found ' . count($response->list) . ' results';
            $stmt->close();
            $con->close();
        } else {
            throw new Exception("Database connection failed");
        }
    } catch (Exception $e) {
        error_log("searchInhouseTitles error: " . $e->getMessage());
        $response->status = false;
        $response->message = $e->getMessage();
        $response->list = [];
    }

    // Clear any output buffers and send clean JSON
    ob_clean();
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($response);
    exit();
}
if (isset($_POST['getAcceptedInhouseReviews'])) {
    // Clean any previous output
    while (ob_get_level()) ob_end_clean();
    ob_start();
    
    $response = new stdClass();
    $response->status = false;
    $response->message = '';
    $response->data = [];

    try {
        // Check database connection
        $con = new mysqli($host, $username, $pass, $dbName);
        if ($con->connect_error) {
            throw new Exception("Database connection failed: " . $con->connect_error);
        }

        // Get optional filters from POST
        $searchTerm = isset($_POST['search']) ? trim($_POST['search']) : '';
        $center = isset($_POST['center']) ? trim($_POST['center']) : '';
        $category = isset($_POST['category']) ? trim($_POST['category']) : '';
        $paperTrailNo = isset($_POST['paper_trail_no']) ? trim($_POST['paper_trail_no']) : '';

        // Build the base query - include paper_trail_no for tracing
        $query = "SELECT 
                    rf.id,
                    rf.title,
                    rf.author,
                    rf.coauthor,
                    rf.category,
                    rf.center,
                    rf.campus,
                    rf.event,
                    rf.event_id,
                    rf.symposium_submitted,
                    rf.senderid,
                    rf.date_started,
                    rf.date_completed,
                    rf.drive_view_url,
                    rf.paper_trail_no,
                    rf.status as research_status,
                    e.status as endorsement_status,
                    e.id as endorsement_id,
                    el.name as event_name,
                    el.date as event_date
                  FROM researchfile rf
                  LEFT JOIN endorsement e ON rf.endorsementid = e.id
                  LEFT JOIN event_list el ON rf.event_id = el.id
                  WHERE (rf.event LIKE '%In-House Review%' 
                         OR rf.event LIKE '%in-house review%'
                         OR rf.event LIKE '%In-House Review%'
                         OR rf.event LIKE '%In House Review%')
                  AND (e.status = 'accepted' OR rf.status = 'accepted') ";

        // Build parameter array and types
        $params = [];
        $types = "";
        $whereConditions = [];

        // If paper_trail_no is provided, use it to trace the original in-house review
        if (!empty($paperTrailNo)) {
            $whereConditions[] = "rf.paper_trail_no = ?";
            $params[] = $paperTrailNo;
            $types .= "s";
            error_log("Tracing in-house review by paper_trail_no: $paperTrailNo");
        } else {
            // Only filter by symposium_submitted if no paper_trail_no is provided
            $whereConditions[] = "rf.symposium_submitted = 0";
        }

        // Add search filter if provided
        if (!empty($searchTerm)) {
            $searchPattern = '%' . $searchTerm . '%';
            $whereConditions[] = "(rf.title LIKE ? OR rf.author LIKE ? OR rf.presenter LIKE ? OR rf.paper_trail_no LIKE ?)";
            $params = array_merge($params, [$searchPattern, $searchPattern, $searchPattern, $searchPattern]);
            $types .= "ssss";
        }

        // Add center filter if provided
        if (!empty($center)) {
            $whereConditions[] = "rf.center = ?";
            $params[] = $center;
            $types .= "s";
        }

        // Add category filter if provided
        if (!empty($category)) {
            $whereConditions[] = "rf.category = ?";
            $params[] = $category;
            $types .= "s";
        }

        // Append WHERE conditions if any
        if (!empty($whereConditions)) {
            $query .= " AND " . implode(" AND ", $whereConditions);
        }

        // Add ORDER BY
        $query .= " ORDER BY el.date DESC, rf.id DESC";

        $stmt = $con->prepare($query);
        if (!$stmt) {
            throw new Exception("Prepare failed: " . $con->error);
        }

        // Bind parameters if any
        if (!empty($params)) {
            $stmt->bind_param($types, ...$params);
        }
        
        if (!$stmt->execute()) {
            throw new Exception("Execute failed: " . $stmt->error);
        }
        
        $result = $stmt->get_result();

        $totalCount = 0;
        while ($row = $result->fetch_assoc()) {
            $data = new stdClass();
            $data->id = (int)$row['id'];
            $data->title = $row['title'] ?? '';
            $data->author = $row['author'] ?? '';
            $data->category = $row['category'] ?? '';
            $data->center = $row['center'] ?? '';
            $data->campus = $row['campus'] ?? '';
            $data->event_name = $row['event_name'] ?? $row['event'] ?? '';
            $data->event_date = $row['event_date'] ?? '';
            $data->endorsement_status = $row['endorsement_status'] ?? '';
            $data->symposium_submitted = (int)($row['symposium_submitted'] ?? 0);
            $data->senderid = (int)($row['senderid'] ?? 0);
            $data->date_started = $row['date_started'] ?? null;
            $data->date_completed = $row['date_completed'] ?? null;
            $data->drive_view_url = $row['drive_view_url'] ?? null;
            $data->endorsement_id = (int)($row['endorsement_id'] ?? 0);
            $data->paper_trail_no = $row['paper_trail_no'] ?? '';
            $data->research_status = $row['research_status'] ?? '';

            // Parse coauthors
            if (!empty($row['coauthor'])) {
                $coauthors = json_decode($row['coauthor'], true);
                $data->coauthors = is_array($coauthors) ? $coauthors : [];
            } else {
                $data->coauthors = [];
            }

            $response->data[] = $data;
            $totalCount++;
        }

        $response->status = true;
        $response->message = $totalCount . ' accepted in-house review(s) found';
        $response->total = $totalCount;

        // Include filter info in response
        $response->filters = [
            'search' => $searchTerm,
            'center' => $center,
            'category' => $category,
            'paper_trail_no' => $paperTrailNo
        ];

        $stmt->close();
        $con->close();
        
    } catch (Exception $e) {
        error_log("Error fetching accepted in-house reviews: " . $e->getMessage());
        $response->message = $e->getMessage();
        $response->status = false;
        $response->data = [];
    }

    ob_clean();
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($response);
    ob_end_flush();
    exit();
}
if (isset($_POST['getResearchByPaperTrail'])) {
    while (ob_get_level()) ob_end_clean();
    ob_start();
    
    $response = new stdClass();
    $response->status = false;
    $response->message = '';
    $response->data = null;

    try {
        if (!isset($_SESSION['userId']) || empty($_SESSION['userId'])) {
            throw new Exception("User not logged in");
        }

        $userId = $_SESSION['userId'];
        $paperTrailNo = isset($_POST['paper_trail_no']) ? trim($_POST['paper_trail_no']) : '';

        if (empty($paperTrailNo)) {
            throw new Exception("Paper trail number is required");
        }

        $con = new mysqli($host, $username, $pass, $dbName);
        if ($con->connect_error) {
            throw new Exception("Database connection failed: " . $con->connect_error);
        }

        // ===== FIND THE SYMPOSIUM PAPER =====
        $query = "SELECT 
            rf.id,
            rf.author,
            rf.coauthor,
            rf.presenter,
            rf.title,
            rf.category,
            rf.center,
            rf.campus,
            rf.date_started,
            rf.date_completed,
            rf.drive_view_url as researchFile,
            rf.drive_file_id,
            rf.drive_download_url as research_download_url,
            rf.program_drive_view_url,
            rf.certificate_drive_view_url,
            rf.title_certificate_view_url,
            rf.title_certificate_download_url,
            rf.status,
            rf.paper_trail_no,
            rf.event,
            rf.event_id,
            rf.local_inhouse,
            rf.title_changed,
            rf.final_symposium_title,
            e.drive_view_url as endorsementFile,
            e.drive_file_id as endorsement_file_id,
            e.drive_download_url as endorsement_download_url,
            rm.fund_source as fundSource,
            rm.researchers,
            rm.start_date
        FROM researchfile rf
        LEFT JOIN endorsement e ON rf.endorsementid = e.id
        LEFT JOIN research_monitoring rm ON rf.id = rm.research_id
        WHERE rf.paper_trail_no = ? 
        AND rf.senderid = ?
        AND (rf.event NOT LIKE '%In-House Review%' 
             AND rf.event NOT LIKE '%in-house review%'
             AND rf.event NOT LIKE '%In House Review%')
        ORDER BY rf.id DESC
        LIMIT 1";

        $stmt = $con->prepare($query);
        $stmt->bind_param("si", $paperTrailNo, $userId);
        $stmt->execute();
        $result = $stmt->get_result();

        if ($result && $result->num_rows > 0) {
            $row = $result->fetch_assoc();
            
            // ===== BUILD THE RESPONSE WITH ALL ATTACHMENT URLs =====
            $data = new stdClass();
            $data->id = (int)$row['id'];
            $data->author = $row['author'] ?? '';
            $data->presenter = $row['presenter'] ?? '';
            $data->title = $row['title'] ?? '';
            $data->category = $row['category'] ?? '';
            $data->center = $row['center'] ?? '';
            $data->campus = $row['campus'] ?? '';
            $data->date_started = $row['date_started'] ?? '';
            $data->date_completed = $row['date_completed'] ?? '';
            
            // ===== ALL ATTACHMENT URLs =====
            // Research File
            $data->researchFile = $row['researchFile'] ?? null;
            $data->drive_file_id = $row['drive_file_id'] ?? null;
            $data->research_download_url = $row['research_download_url'] ?? null;
            
            // Endorsement File
            $data->endorsementFile = $row['endorsementFile'] ?? null;
            $data->endorsement_file_id = $row['endorsement_file_id'] ?? null;
            $data->endorsement_download_url = $row['endorsement_download_url'] ?? null;
            
            // Program File
            $data->program_drive_view_url = $row['program_drive_view_url'] ?? null;
            
            // Certificate File
            $data->certificate_drive_view_url = $row['certificate_drive_view_url'] ?? null;
            
            // Title Certificate
            $data->title_certificate_view_url = $row['title_certificate_view_url'] ?? null;
            $data->title_certificate_download_url = $row['title_certificate_download_url'] ?? null;
            
            // ===== STATUS AND OTHER FIELDS =====
            $data->status = $row['status'] ?? '';
            $data->paper_trail_no = $row['paper_trail_no'] ?? '';
            $data->event = $row['event'] ?? '';
            $data->event_id = $row['event_id'] ?? null;
            $data->local_inhouse = (int)($row['local_inhouse'] ?? 0);
            $data->title_changed = (int)($row['title_changed'] ?? 0);
            $data->final_symposium_title = $row['final_symposium_title'] ?? '';
            
            // ===== FUNDING SOURCE FROM RESEARCH_MONITORING =====
            $data->fundSource = $row['fundSource'] ?? '';
            $data->researchers = $row['researchers'] ?? '';
            $data->start_date = $row['start_date'] ?? '';

            // Parse coauthors
            if (!empty($row['coauthor'])) {
                $coauthors = json_decode($row['coauthor'], true);
                $data->coAuthors = is_array($coauthors) ? $coauthors : [];
            } else {
                $data->coAuthors = [];
            }

            $response->status = true;
            $response->message = 'Research data found';
            $response->data = $data;
        } else {
            $response->status = false;
            $response->message = 'No symposium research data found for this paper trail number';
            $response->data = null;
        }

        $stmt->close();
        $con->close();

    } catch (Exception $e) {
        error_log("getResearchByPaperTrail error: " . $e->getMessage());
        $response->status = false;
        $response->message = $e->getMessage();
        $response->data = null;
    }

    ob_clean();
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($response);
    ob_end_flush();
    exit();
}
// Get local in-house data for editing
if (isset($_POST['getLocalInhouse'])) {
    while (ob_get_level()) ob_end_clean();
    ob_start();
    
    $response = new stdClass();
    $response->status = false;
    $response->message = '';
    $response->data = null;

    try {
        if (!isset($_SESSION['userId']) || empty($_SESSION['userId'])) {
            throw new Exception("User not logged in");
        }

        $userId = $_SESSION['userId'];
        $researchId = isset($_POST['research_id']) ? (int)$_POST['research_id'] : 0;

        if ($researchId <= 0) {
            throw new Exception("Research ID is required");
        }

        $con = new mysqli($host, $username, $pass, $dbName);
        if ($con->connect_error) {
            throw new Exception("Database connection failed: " . $con->connect_error);
        }

        // Get local in-house data
        $query = "SELECT 
            li.id,
            li.paper_trail_no,
            li.research_id,
            li.local_eventname,
            li.document_title,
            li.campus,
            li.category,
            li.center,
            li.main_author,
            li.co_authors,
            li.program_file_view_url,
            li.program_file_download_url,
            li.certificate_file_view_url,
            li.certificate_file_download_url,
            li.created_at,
            li.updated_at
        FROM local_inhouse li
        WHERE li.research_id = ?
        LIMIT 1";

        $stmt = $con->prepare($query);
        if (!$stmt) {
            throw new Exception("Prepare failed: " . $con->error);
        }

        $stmt->bind_param("i", $researchId);
        $stmt->execute();
        $result = $stmt->get_result();

        if ($result && $result->num_rows > 0) {
            $row = $result->fetch_assoc();
            
            $data = new stdClass();
            $data->id = (int)$row['id'];
            $data->paper_trail_no = $row['paper_trail_no'] ?? '';
            $data->research_id = (int)$row['research_id'];
            $data->local_eventname = $row['local_eventname'] ?? '';
            $data->document_title = $row['document_title'] ?? '';
            $data->campus = $row['campus'] ?? '';
            $data->category = $row['category'] ?? '';
            $data->center = $row['center'] ?? '';
            $data->main_author = $row['main_author'] ?? '';
            
            // Parse co-authors
            if (!empty($row['co_authors'])) {
                $coAuthors = json_decode($row['co_authors'], true);
                $data->co_authors = is_array($coAuthors) ? $coAuthors : [];
            } else {
                $data->co_authors = [];
            }
            
            $data->program_file_view_url = $row['program_file_view_url'] ?? null;
            $data->program_file_download_url = $row['program_file_download_url'] ?? null;
            $data->certificate_file_view_url = $row['certificate_file_view_url'] ?? null;
            $data->certificate_file_download_url = $row['certificate_file_download_url'] ?? null;
            $data->created_at = $row['created_at'] ?? null;
            $data->updated_at = $row['updated_at'] ?? null;

            $response->data = $data;
            $response->status = true;
            $response->message = 'Local In-House data found';
        } else {
            $response->status = false;
            $response->message = 'No local in-house data found for this research ID';
        }

        $stmt->close();
        $con->close();

    } catch (Exception $e) {
        error_log("getLocalInhouse error: " . $e->getMessage());
        $response->status = false;
        $response->message = $e->getMessage();
    }

    ob_clean();
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($response);
    ob_end_flush();
    exit();
}

if (isset($_POST['editResearch'])) {
    ob_end_clean();
    ob_start();
    error_reporting(E_ALL);
    ini_set('display_errors', 0);
    
    $response = new stdClass();
    $response->status = false;
    $response->message = '';
    $response->updated_fields = [];
    $response->files_updated = [];
    $response->paper_trail_updated = false;

    try {
        if (!isset($_SESSION['userId']) || empty($_SESSION['userId'])) {
            throw new Exception("User not logged in");
        }

        $userId = $_SESSION['userId'];
        $docId = isset($_POST['docId']) ? (int)$_POST['docId'] : 0;
        $endorsementId = isset($_POST['endorsementId']) ? (int)$_POST['endorsementId'] : 0;

        if ($docId <= 0) {
            throw new Exception("Invalid document ID");
        }

        $con = new mysqli($host, $username, $pass, $dbName);
        if ($con->connect_error) {
            throw new Exception("Database connection failed: " . $con->connect_error);
        }

        // Verify ownership
        $checkQuery = "SELECT id, senderid, endorsementid, event_id, title, author, presenter, category, center, campus, coauthor, status, paper_trail_no, local_inhouse FROM researchfile WHERE id = ? AND senderid = ?";
        $checkStmt = $con->prepare($checkQuery);
        $checkStmt->bind_param("ii", $docId, $userId);
        $checkStmt->execute();
        $checkResult = $checkStmt->get_result();
        
        if ($checkResult->num_rows === 0) {
            throw new Exception("Document not found or you don't have permission to edit it");
        }
        $currentDoc = $checkResult->fetch_assoc();
        $checkStmt->close();

        // Get current endorsement data if exists
        $endorsementData = null;
        if ($endorsementId > 0) {
            $endorseQuery = "SELECT drive_file_id, drive_view_url, drive_download_url, drive_event_folder_id, drive_center_folder_id, drive_category_folder_id, drive_entry_folder_id FROM endorsement WHERE id = ?";
            $endorseStmt = $con->prepare($endorseQuery);
            $endorseStmt->bind_param("i", $endorsementId);
            $endorseStmt->execute();
            $endorseResult = $endorseStmt->get_result();
            $endorsementData = $endorseResult->fetch_assoc();
            $endorseStmt->close();
        }

        // Initialize Google Drive Service
        if (!class_exists('GoogleDriveService')) {
            throw new Exception("GoogleDriveService class not found");
        }
        $driveService = new GoogleDriveService();

        // Build update query with only the fields that were provided
        $updates = [];
        $params = [];
        $types = "";
        $updatedFields = [];

        // Check each field for changes
        if (isset($_POST['title']) && trim($_POST['title']) !== $currentDoc['title']) {
            $updates[] = "title = ?";
            $params[] = trim($_POST['title']);
            $types .= "s";
            $updatedFields[] = 'title';
            error_log("Title changed from '{$currentDoc['title']}' to '{$_POST['title']}'");
        }

        if (isset($_POST['author']) && trim($_POST['author']) !== $currentDoc['author']) {
            $updates[] = "author = ?";
            $params[] = trim($_POST['author']);
            $types .= "s";
            $updatedFields[] = 'author';
            error_log("Author changed");
        }

        if (isset($_POST['presenter']) && trim($_POST['presenter']) !== $currentDoc['presenter']) {
            $updates[] = "presenter = ?";
            $params[] = trim($_POST['presenter']);
            $types .= "s";
            $updatedFields[] = 'presenter';
            error_log("Presenter changed");
        }

        if (isset($_POST['category']) && trim($_POST['category']) !== $currentDoc['category']) {
            $updates[] = "category = ?";
            $params[] = trim($_POST['category']);
            $types .= "s";
            $updatedFields[] = 'category';
            error_log("Category changed");
        }

        if (isset($_POST['center']) && trim($_POST['center']) !== $currentDoc['center']) {
            $updates[] = "center = ?";
            $params[] = trim($_POST['center']);
            $types .= "s";
            $updatedFields[] = 'center';
            error_log("Center changed");
        }

        if (isset($_POST['campus']) && trim($_POST['campus']) !== $currentDoc['campus']) {
            $updates[] = "campus = ?";
            $params[] = trim($_POST['campus']);
            $types .= "s";
            $updatedFields[] = 'campus';
            error_log("Campus changed");
        }

        // Co-authors
        if (isset($_POST['coAuthor'])) {
            $newCoauthor = $_POST['coAuthor'];
            $oldCoauthor = $currentDoc['coauthor'];
            
            // Normalize for comparison
            $newCoauthorData = json_decode($newCoauthor, true);
            if (json_last_error() === JSON_ERROR_NONE && is_array($newCoauthorData)) {
                sort($newCoauthorData);
                $newCoauthorJson = json_encode($newCoauthorData);
            } else {
                $newCoauthorJson = $newCoauthor;
            }
            
            if ($newCoauthorJson !== $oldCoauthor) {
                $updates[] = "coauthor = ?";
                $params[] = $newCoauthorJson;
                $types .= "s";
                $updatedFields[] = 'coauthor';
                error_log("Coauthors changed");
            }
        }

        // Get current entry folder ID
        $folderQuery = "SELECT drive_entry_folder_id, drive_folder_id, drive_event_folder_id, drive_center_folder_id, drive_category_folder_id FROM researchfile WHERE id = ?";
        $folderStmt = $con->prepare($folderQuery);
        $folderStmt->bind_param("i", $docId);
        $folderStmt->execute();
        $folderResult = $folderStmt->get_result();
        $folderData = $folderResult->fetch_assoc();
        $folderStmt->close();

        $entryFolderId = $folderData['drive_entry_folder_id'] ?? $folderData['drive_folder_id'] ?? null;
        $eventFolderId = $folderData['drive_event_folder_id'] ?? null;
        $centerFolderId = $folderData['drive_center_folder_id'] ?? null;
        $categoryFolderId = $folderData['drive_category_folder_id'] ?? null;

        // Track file changes for paper trail
        $fileChanges = [];
        $paperTrailUpdates = [];

        // =============================================
        // 1. HANDLE RESEARCH FILE UPLOAD
        // =============================================
        if (isset($_FILES['researchDoc']) && $_FILES['researchDoc']['error'] === UPLOAD_ERR_OK) {
            $tempPath = $_FILES['researchDoc']['tmp_name'];
            $fileName = $_FILES['researchDoc']['name'];
            
            // Validate file
            $fileType = mime_content_type($tempPath);
            if ($fileType !== 'application/pdf') {
                throw new Exception("Research file must be a PDF");
            }
            if (filesize($tempPath) > 40 * 1024 * 1024) {
                throw new Exception("Research file exceeds 10MB limit");
            }

            // Get old file ID to delete
            $oldFileQuery = "SELECT drive_file_id, drive_view_url, drive_download_url, drive_folder_id FROM researchfile WHERE id = ?";
            $oldFileStmt = $con->prepare($oldFileQuery);
            $oldFileStmt->bind_param("i", $docId);
            $oldFileStmt->execute();
            $oldFileResult = $oldFileStmt->get_result();
            $oldFileData = $oldFileResult->fetch_assoc();
            $oldFileId = $oldFileData['drive_file_id'] ?? null;
            $oldFolderId = $oldFileData['drive_folder_id'] ?? $entryFolderId;
            $oldFileStmt->close();

            // Delete old file from Drive (move to trash)
            if ($oldFileId) {
                try {
                    $driveService->trashFile($oldFileId);
                    error_log("Moved old research file to trash: $oldFileId");
                    $fileChanges['research_old_deleted'] = $oldFileId;
                } catch (Exception $e) {
                    error_log("Failed to trash old research file: " . $e->getMessage());
                }
            }

            // Upload new file
            $uploadResult = $driveService->uploadFile($tempPath, $fileName, $entryFolderId ?: $oldFolderId);
            if (!$uploadResult['success'] || empty($uploadResult['id'])) {
                throw new Exception("Failed to upload research file: " . ($uploadResult['error'] ?? 'Unknown error'));
            }

            $driveService->makeFilePublic($uploadResult['id']);
            $newFileId = $uploadResult['id'];
            $viewUrl = "https://drive.google.com/file/d/{$newFileId}/preview";
            $downloadUrl = "https://drive.google.com/uc?id={$newFileId}&export=download";

            $updates[] = "drive_file_id = ?";
            $params[] = $newFileId;
            $types .= "s";

            $updates[] = "drive_view_url = ?";
            $params[] = $viewUrl;
            $types .= "s";

            $updates[] = "drive_download_url = ?";
            $params[] = $downloadUrl;
            $types .= "s";

            $updatedFields[] = 'research_file';
            $fileChanges['research_new'] = $newFileId;
            $paperTrailUpdates['researchfile_drive_view_url'] = $viewUrl;
            $paperTrailUpdates['researchfile_drive_download_url'] = $downloadUrl;
            $paperTrailUpdates['researchfile_drive_file_id'] = $newFileId;

            error_log("Uploaded new research file: $newFileId");
        }

        // =============================================
        // 2. HANDLE PROGRAM FILE UPLOAD
        // =============================================
        if (isset($_FILES['programFile']) && $_FILES['programFile']['error'] === UPLOAD_ERR_OK) {
            $tempPath = $_FILES['programFile']['tmp_name'];
            $fileName = $_FILES['programFile']['name'];
            
            $fileType = mime_content_type($tempPath);
            if ($fileType !== 'application/pdf') {
                throw new Exception("Program file must be a PDF");
            }
            if (filesize($tempPath) > 40 * 1024 * 1024) {
                throw new Exception("Program file exceeds 10MB limit");
            }

            // Get old program file ID
            $oldProgramQuery = "SELECT program_drive_file_id, program_drive_view_url FROM researchfile WHERE id = ?";
            $oldProgramStmt = $con->prepare($oldProgramQuery);
            $oldProgramStmt->bind_param("i", $docId);
            $oldProgramStmt->execute();
            $oldProgramResult = $oldProgramStmt->get_result();
            $oldProgramData = $oldProgramResult->fetch_assoc();
            $oldProgramFileId = $oldProgramData['program_drive_file_id'] ?? null;
            $oldProgramStmt->close();

            // Delete old program file
            if ($oldProgramFileId) {
                try {
                    $driveService->trashFile($oldProgramFileId);
                    error_log("Moved old program file to trash: $oldProgramFileId");
                    $fileChanges['program_old_deleted'] = $oldProgramFileId;
                } catch (Exception $e) {
                    error_log("Failed to trash old program file: " . $e->getMessage());
                }
            }

            // Upload new program file to category folder
            $uploadResult = $driveService->uploadFile($tempPath, $fileName, $categoryFolderId ?: $entryFolderId);
            if (!$uploadResult['success'] || empty($uploadResult['id'])) {
                throw new Exception("Failed to upload program file: " . ($uploadResult['error'] ?? 'Unknown error'));
            }

            $driveService->makeFilePublic($uploadResult['id']);
            $newFileId = $uploadResult['id'];
            $viewUrl = "https://drive.google.com/file/d/{$newFileId}/preview";

            $updates[] = "program_drive_file_id = ?";
            $params[] = $newFileId;
            $types .= "s";

            $updates[] = "program_drive_view_url = ?";
            $params[] = $viewUrl;
            $types .= "s";

            $updatedFields[] = 'program_file';
            $fileChanges['program_new'] = $newFileId;
            $paperTrailUpdates['program_drive_view_url'] = $viewUrl;
            $paperTrailUpdates['program_drive_file_id'] = $newFileId;

            error_log("Uploaded new program file: $newFileId");
        }

        // =============================================
        // 3. HANDLE CERTIFICATE FILE UPLOAD
        // =============================================
        if (isset($_FILES['certificateFile']) && $_FILES['certificateFile']['error'] === UPLOAD_ERR_OK) {
            $tempPath = $_FILES['certificateFile']['tmp_name'];
            $fileName = $_FILES['certificateFile']['name'];
            
            $fileType = mime_content_type($tempPath);
            if ($fileType !== 'application/pdf') {
                throw new Exception("Certificate file must be a PDF");
            }
            if (filesize($tempPath) > 40 * 1024 * 1024) {
                throw new Exception("Certificate file exceeds 40MB limit");
            }

            // Get old certificate file ID
            $oldCertQuery = "SELECT certificate_drive_file_id, certificate_drive_view_url FROM researchfile WHERE id = ?";
            $oldCertStmt = $con->prepare($oldCertQuery);
            $oldCertStmt->bind_param("i", $docId);
            $oldCertStmt->execute();
            $oldCertResult = $oldCertStmt->get_result();
            $oldCertData = $oldCertResult->fetch_assoc();
            $oldCertFileId = $oldCertData['certificate_drive_file_id'] ?? null;
            $oldCertStmt->close();

            // Delete old certificate file
            if ($oldCertFileId) {
                try {
                    $driveService->trashFile($oldCertFileId);
                    error_log("Moved old certificate file to trash: $oldCertFileId");
                    $fileChanges['certificate_old_deleted'] = $oldCertFileId;
                } catch (Exception $e) {
                    error_log("Failed to trash old certificate file: " . $e->getMessage());
                }
            }

            // Upload new certificate file
            $uploadResult = $driveService->uploadFile($tempPath, $fileName, $categoryFolderId ?: $entryFolderId);
            if (!$uploadResult['success'] || empty($uploadResult['id'])) {
                throw new Exception("Failed to upload certificate file: " . ($uploadResult['error'] ?? 'Unknown error'));
            }

            $driveService->makeFilePublic($uploadResult['id']);
            $newFileId = $uploadResult['id'];
            $viewUrl = "https://drive.google.com/file/d/{$newFileId}/preview";

            $updates[] = "certificate_drive_file_id = ?";
            $params[] = $newFileId;
            $types .= "s";

            $updates[] = "certificate_drive_view_url = ?";
            $params[] = $viewUrl;
            $types .= "s";

            $updatedFields[] = 'certificate_file';
            $fileChanges['certificate_new'] = $newFileId;
            $paperTrailUpdates['certificate_drive_view_url'] = $viewUrl;
            $paperTrailUpdates['certificate_drive_file_id'] = $newFileId;

            error_log("Uploaded new certificate file: $newFileId");
        }

        // =============================================
        // 4. HANDLE TITLE CERTIFICATE FILE UPLOAD
        // =============================================
        if (isset($_FILES['titleCertificateFile']) && $_FILES['titleCertificateFile']['error'] === UPLOAD_ERR_OK) {
            $tempPath = $_FILES['titleCertificateFile']['tmp_name'];
            $fileName = $_FILES['titleCertificateFile']['name'];
            
            $fileType = mime_content_type($tempPath);
            if ($fileType !== 'application/pdf') {
                throw new Exception("Title certificate must be a PDF");
            }
            if (filesize($tempPath) > 40 * 1024 * 1024) {
                throw new Exception("Title certificate exceeds 40MB limit");
            }

            // Get old title certificate file ID
            $oldTitleCertQuery = "SELECT title_certificate_view_url FROM researchfile WHERE id = ?";
            $oldTitleCertStmt = $con->prepare($oldTitleCertQuery);
            $oldTitleCertStmt->bind_param("i", $docId);
            $oldTitleCertStmt->execute();
            $oldTitleCertResult = $oldTitleCertStmt->get_result();
            $oldTitleCertData = $oldTitleCertResult->fetch_assoc();
            $oldTitleCertUrl = $oldTitleCertData['title_certificate_view_url'] ?? null;
            $oldTitleCertStmt->close();

            // Extract old file ID from URL
            $oldTitleCertFileId = null;
            if ($oldTitleCertUrl && preg_match('/\/d\/([a-zA-Z0-9_-]+)\//', $oldTitleCertUrl, $matches)) {
                $oldTitleCertFileId = $matches[1];
            }

            // Delete old title certificate
            if ($oldTitleCertFileId) {
                try {
                    $driveService->trashFile($oldTitleCertFileId);
                    error_log("Moved old title certificate to trash: $oldTitleCertFileId");
                    $fileChanges['title_certificate_old_deleted'] = $oldTitleCertFileId;
                } catch (Exception $e) {
                    error_log("Failed to trash old title certificate: " . $e->getMessage());
                }
            }

            // Upload new title certificate
            $uploadResult = $driveService->uploadFile($tempPath, $fileName, $entryFolderId);
            if (!$uploadResult['success'] || empty($uploadResult['id'])) {
                throw new Exception("Failed to upload title certificate: " . ($uploadResult['error'] ?? 'Unknown error'));
            }

            $driveService->makeFilePublic($uploadResult['id']);
            $newFileId = $uploadResult['id'];
            $viewUrl = "https://drive.google.com/file/d/{$newFileId}/preview";
            $downloadUrl = "https://drive.google.com/uc?id={$newFileId}&export=download";

            $updates[] = "title_certificate_view_url = ?";
            $params[] = $viewUrl;
            $types .= "s";

            $updates[] = "title_certificate_download_url = ?";
            $params[] = $downloadUrl;
            $types .= "s";

            $updatedFields[] = 'title_certificate_file';
            $fileChanges['title_certificate_new'] = $newFileId;
            $paperTrailUpdates['title_certificate_view_url'] = $viewUrl;
            $paperTrailUpdates['title_certificate_download_url'] = $downloadUrl;

            error_log("Uploaded new title certificate: $newFileId");
        }

        // =============================================
        // 5. HANDLE ENDORSEMENT FILE UPLOAD
        // =============================================
        if (isset($_FILES['endorsementFile']) && $_FILES['endorsementFile']['error'] === UPLOAD_ERR_OK && $endorsementId > 0) {
            $tempPath = $_FILES['endorsementFile']['tmp_name'];
            $fileName = $_FILES['endorsementFile']['name'];
            
            $fileType = mime_content_type($tempPath);
            if ($fileType !== 'application/pdf') {
                throw new Exception("Endorsement file must be a PDF");
            }
            if (filesize($tempPath) > 40 * 1024 * 1024) {
                throw new Exception("Endorsement file exceeds 40MB limit");
            }

            // Get current endorsement folder
            $endorseFolderId = $endorsementData['drive_entry_folder_id'] ?? $endorsementData['drive_category_folder_id'] ?? $entryFolderId;

            // Get old endorsement file ID
            $oldEndorseFileId = $endorsementData['drive_file_id'] ?? null;

            // Delete old endorsement file
            if ($oldEndorseFileId) {
                try {
                    $driveService->trashFile($oldEndorseFileId);
                    error_log("Moved old endorsement file to trash: $oldEndorseFileId");
                    $fileChanges['endorsement_old_deleted'] = $oldEndorseFileId;
                } catch (Exception $e) {
                    error_log("Failed to trash old endorsement file: " . $e->getMessage());
                }
            }

            // Upload new endorsement file
            $uploadResult = $driveService->uploadFile($tempPath, $fileName, $endorseFolderId);
            if (!$uploadResult['success'] || empty($uploadResult['id'])) {
                throw new Exception("Failed to upload endorsement file: " . ($uploadResult['error'] ?? 'Unknown error'));
            }

            $driveService->makeFilePublic($uploadResult['id']);
            $newFileId = $uploadResult['id'];
            $viewUrl = "https://drive.google.com/file/d/{$newFileId}/preview";
            $downloadUrl = "https://drive.google.com/uc?id={$newFileId}&export=download";

            // Update endorsement table
            $updateEndorseQuery = "UPDATE endorsement SET 
                drive_file_id = ?,
                drive_view_url = ?,
                drive_download_url = ?
                WHERE id = ?";
            $updateEndorseStmt = $con->prepare($updateEndorseQuery);
            $updateEndorseStmt->bind_param("sssi", $newFileId, $viewUrl, $downloadUrl, $endorsementId);
            
            if (!$updateEndorseStmt->execute()) {
                throw new Exception("Failed to update endorsement: " . $updateEndorseStmt->error);
            }
            $updateEndorseStmt->close();

            $updatedFields[] = 'endorsement_file';
            $fileChanges['endorsement_new'] = $newFileId;
            $paperTrailUpdates['endorsement_drive_view_url'] = $viewUrl;
            $paperTrailUpdates['endorsement_drive_download_url'] = $downloadUrl;
            $paperTrailUpdates['endorsement_drive_file_id'] = $newFileId;

            error_log("Uploaded new endorsement file: $newFileId");
        }

        // =============================================
        // 6. UPDATE LOCAL IN-HOUSE DATA IF PRESENT
        // =============================================
        $localInhouseId = isset($_POST['localInhouseId']) ? (int)$_POST['localInhouseId'] : 0;
        $isLocalInhouse = isset($_POST['isLocalInhouse']) && $_POST['isLocalInhouse'] == '1';

        if ($isLocalInhouse && $localInhouseId > 0) {
            $localUpdates = [];
            $localParams = [];
            $localTypes = "";
            $localUpdatedFields = [];

            // Get current local data
            $localCurrentQuery = "SELECT document_title, campus, category, center, main_author, co_authors, program_file_view_url, certificate_file_view_url, program_drive_file_id, certificate_drive_file_id FROM local_inhouse WHERE id = ?";
            $localCurrentStmt = $con->prepare($localCurrentQuery);
            $localCurrentStmt->bind_param("i", $localInhouseId);
            $localCurrentStmt->execute();
            $localCurrentResult = $localCurrentStmt->get_result();
            $localCurrentData = $localCurrentResult->fetch_assoc();
            $localCurrentStmt->close();

            // Update local title
            if (isset($_POST['title']) && trim($_POST['title']) !== $localCurrentData['document_title']) {
                $localUpdates[] = "document_title = ?";
                $localParams[] = trim($_POST['title']);
                $localTypes .= "s";
                $localUpdatedFields[] = 'document_title';
            }

            // Update local author
            if (isset($_POST['author']) && trim($_POST['author']) !== $localCurrentData['main_author']) {
                $localUpdates[] = "main_author = ?";
                $localParams[] = trim($_POST['author']);
                $localTypes .= "s";
                $localUpdatedFields[] = 'main_author';
            }

            // Update local campus
            if (isset($_POST['campus']) && trim($_POST['campus']) !== $localCurrentData['campus']) {
                $localUpdates[] = "campus = ?";
                $localParams[] = trim($_POST['campus']);
                $localTypes .= "s";
                $localUpdatedFields[] = 'campus';
            }

            // Update local category
            if (isset($_POST['category']) && trim($_POST['category']) !== $localCurrentData['category']) {
                $localUpdates[] = "category = ?";
                $localParams[] = trim($_POST['category']);
                $localTypes .= "s";
                $localUpdatedFields[] = 'category';
            }

            // Update local center
            if (isset($_POST['center']) && trim($_POST['center']) !== $localCurrentData['center']) {
                $localUpdates[] = "center = ?";
                $localParams[] = trim($_POST['center']);
                $localTypes .= "s";
                $localUpdatedFields[] = 'center';
            }

            // Update local co-authors
            if (isset($_POST['coAuthor'])) {
                $newCoauthor = $_POST['coAuthor'];
                if ($newCoauthor !== $localCurrentData['co_authors']) {
                    $localUpdates[] = "co_authors = ?";
                    $localParams[] = $newCoauthor;
                    $localTypes .= "s";
                    $localUpdatedFields[] = 'co_authors';
                }
            }

            // Handle local program file (if not already handled above)
            if (isset($_FILES['programFile']) && $_FILES['programFile']['error'] === UPLOAD_ERR_OK) {
                // Already handled in section 2 above, but update local_inhouse as well
                $localProgramFileId = $fileChanges['program_new'] ?? null;
                $localProgramViewUrl = $paperTrailUpdates['program_drive_view_url'] ?? null;
                
                if ($localProgramFileId && $localProgramViewUrl) {
                    $localUpdates[] = "program_drive_file_id = ?";
                    $localParams[] = $localProgramFileId;
                    $localTypes .= "s";
                    
                    $localUpdates[] = "program_file_view_url = ?";
                    $localParams[] = $localProgramViewUrl;
                    $localTypes .= "s";
                    
                    $localUpdatedFields[] = 'program_file';
                }
            }

            // Handle local certificate file (if not already handled above)
            if (isset($_FILES['certificateFile']) && $_FILES['certificateFile']['error'] === UPLOAD_ERR_OK) {
                // Already handled in section 3 above, but update local_inhouse as well
                $localCertFileId = $fileChanges['certificate_new'] ?? null;
                $localCertViewUrl = $paperTrailUpdates['certificate_drive_view_url'] ?? null;
                
                if ($localCertFileId && $localCertViewUrl) {
                    $localUpdates[] = "certificate_drive_file_id = ?";
                    $localParams[] = $localCertFileId;
                    $localTypes .= "s";
                    
                    $localUpdates[] = "certificate_file_view_url = ?";
                    $localParams[] = $localCertViewUrl;
                    $localTypes .= "s";
                    
                    $localUpdatedFields[] = 'certificate_file';
                }
            }

            // Execute local updates if any
            if (!empty($localUpdates)) {
                $localUpdates[] = "updated_at = NOW()";
                $localUpdateQuery = "UPDATE local_inhouse SET " . implode(", ", $localUpdates) . " WHERE id = ?";
                $localParams[] = $localInhouseId;
                $localTypes .= "i";

                $localStmt = $con->prepare($localUpdateQuery);
                if (!$localStmt) {
                    throw new Exception("Prepare failed for local_inhouse: " . $con->error);
                }

                $bindParams = array_merge([$localTypes], $localParams);
                $bindParamsRef = [];
                foreach ($bindParams as $key => $value) {
                    $bindParamsRef[$key] = &$bindParams[$key];
                }
                call_user_func_array([$localStmt, 'bind_param'], $bindParamsRef);
                
                if (!$localStmt->execute()) {
                    throw new Exception("Failed to update local_inhouse: " . $localStmt->error);
                }
                $localStmt->close();
                error_log("Local In-House data updated for ID: $localInhouseId. Fields: " . implode(', ', $localUpdatedFields));
                $updatedFields = array_merge($updatedFields, $localUpdatedFields);
            }
        }

        // =============================================
        // 7. UPDATE PAPER TRAIL FILES
        // =============================================
        if (!empty($paperTrailUpdates)) {
            $paperTrailNo = $currentDoc['paper_trail_no'];
            $submissionType = $currentDoc['local_inhouse'] == 1 ? 'Local In-House Review' : 'In-House Review';
            
            // Build SET clause for paper_trail_files
            $ptUpdates = [];
            $ptParams = [];
            $ptTypes = "";
            
            foreach ($paperTrailUpdates as $field => $value) {
                if (strpos($field, 'researchfile_') === 0) {
                    $field = str_replace('researchfile_', '', $field);
                    if (in_array($field, ['drive_view_url', 'drive_download_url'])) {
                        $ptUpdates[] = "researchfile_drive_view_url = ?";
                        $ptParams[] = $value;
                        $ptTypes .= "s";
                    }
                } elseif (strpos($field, 'endorsement_') === 0) {
                    $field = str_replace('endorsement_', '', $field);
                    if (in_array($field, ['drive_view_url', 'drive_download_url'])) {
                        $ptUpdates[] = "endorsement_drive_view_url = ?";
                        $ptParams[] = $value;
                        $ptTypes .= "s";
                    }
                } elseif (strpos($field, 'program_') === 0) {
                    $field = str_replace('program_', '', $field);
                    if ($field === 'drive_view_url') {
                        $ptUpdates[] = "program_drive_view_url = ?";
                        $ptParams[] = $value;
                        $ptTypes .= "s";
                    }
                } elseif (strpos($field, 'certificate_') === 0) {
                    $field = str_replace('certificate_', '', $field);
                    if ($field === 'drive_view_url') {
                        $ptUpdates[] = "certificate_drive_view_url = ?";
                        $ptParams[] = $value;
                        $ptTypes .= "s";
                    }
                } elseif (strpos($field, 'title_certificate_') === 0) {
                    $field = str_replace('title_certificate_', '', $field);
                    if (in_array($field, ['view_url', 'download_url'])) {
                        $ptField = $field === 'view_url' ? 'title_certificate_view_url' : 'title_certificate_download_url';
                        $ptUpdates[] = "$ptField = ?";
                        $ptParams[] = $value;
                        $ptTypes .= "s";
                    }
                }
            }

            if (!empty($ptUpdates)) {
                $ptUpdates[] = "updated_at = NOW()";
                $ptQuery = "UPDATE paper_trail_files SET " . implode(", ", $ptUpdates) . " WHERE research_id = ? AND paper_trail_no = ? AND submission_type = ?";
                $ptParams[] = $docId;
                $ptParams[] = $paperTrailNo;
                $ptParams[] = $submissionType;
                $ptTypes .= "iss";

                $ptStmt = $con->prepare($ptQuery);
                if ($ptStmt) {
                    $bindParams = array_merge([$ptTypes], $ptParams);
                    $bindParamsRef = [];
                    foreach ($bindParams as $key => $value) {
                        $bindParamsRef[$key] = &$bindParams[$key];
                    }
                    call_user_func_array([$ptStmt, 'bind_param'], $bindParamsRef);
                    
                    if ($ptStmt->execute()) {
                        $response->paper_trail_updated = true;
                        error_log("Paper trail files updated for research_id: $docId");
                    } else {
                        error_log("Failed to update paper_trail_files: " . $ptStmt->error);
                    }
                    $ptStmt->close();
                }
            }
        }

        // =============================================
        // 8. EXECUTE MAIN UPDATE
        // =============================================
        // Reset status to pending to trigger re-review
        if (!empty($updates) || !empty($fileChanges)) {
            // Only reset status if it's not already pending or rejected
            if (!in_array($currentDoc['status'], ['pending', 'rejected'])) {
                $updates[] = "status = 'pending'";
                $updatedFields[] = 'status_reset';
            }

            // Update resubmitted flag
            $updates[] = "resubmitted = 1";
            $updatedFields[] = 'resubmitted';

            // Add updated_at
            $updates[] = "last_revision_date = NOW()";

            if (!empty($updates)) {
                $updateQuery = "UPDATE researchfile SET " . implode(", ", $updates) . " WHERE id = ?";
                $params[] = $docId;
                $types .= "i";

                $stmt = $con->prepare($updateQuery);
                if (!$stmt) {
                    throw new Exception("Prepare failed for researchfile update: " . $con->error);
                }

                $bindParams = array_merge([$types], $params);
                $bindParamsRef = [];
                foreach ($bindParams as $key => $value) {
                    $bindParamsRef[$key] = &$bindParams[$key];
                }
                call_user_func_array([$stmt, 'bind_param'], $bindParamsRef);
                
                if ($stmt->execute()) {
                    $response->status = true;
                    $response->message = "Document updated successfully!";
                    $response->updated_fields = $updatedFields;
                    $response->files_updated = $fileChanges;
                    
                    error_log("Document updated: $docId by user: $userId. Fields updated: " . implode(", ", $updatedFields));
                } else {
                    throw new Exception("Failed to update document: " . $stmt->error);
                }
                $stmt->close();
            } else {
                // Only file changes, no field changes
                $response->status = true;
                $response->message = "Files updated successfully!";
                $response->updated_fields = ['files_only'];
                $response->files_updated = $fileChanges;
                
                // Update resubmitted flag even if only files changed
                $flagQuery = "UPDATE researchfile SET resubmitted = 1, last_revision_date = NOW() WHERE id = ?";
                $flagStmt = $con->prepare($flagQuery);
                $flagStmt->bind_param("i", $docId);
                $flagStmt->execute();
                $flagStmt->close();
            }
        } else {
            $response->message = "No changes detected";
            $response->status = false;
            error_log("No changes detected for document: $docId");
        }

        $con->close();

    } catch (Exception $e) {
        error_log("editResearch error: " . $e->getMessage());
        error_log("Stack trace: " . $e->getTraceAsString());
        $response->status = false;
        $response->message = $e->getMessage();
    }

    ob_clean();
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($response);
    exit();
}

// Helper function to update paper_trail_files table
function updatePaperTrailFile($con, $researchId, $paperTrailNo, $column, $value) {
    if (empty($researchId) || empty($paperTrailNo) || empty($column) || empty($value)) {
        return false;
    }

    // First check if record exists
    $checkQuery = "SELECT id FROM paper_trail_files WHERE research_id = ? AND paper_trail_no = ? LIMIT 1";
    $checkStmt = $con->prepare($checkQuery);
    $checkStmt->bind_param("is", $researchId, $paperTrailNo);
    $checkStmt->execute();
    $checkResult = $checkStmt->get_result();
    $exists = $checkResult->num_rows > 0;
    $checkStmt->close();

    if ($exists) {
        $updateStmt = $con->prepare($updateQuery);
        $updateStmt->bind_param("sis", $value, $researchId, $paperTrailNo);
        $result = $updateStmt->execute();
        $updateStmt->close();
        return $result;
    } else {
        // Insert new record
        $insertQuery = "INSERT INTO paper_trail_files (research_id, paper_trail_no, $column, created_at) VALUES (?, ?, ?, NOW())";
        $insertStmt = $con->prepare($insertQuery);
        $insertStmt->bind_param("iss", $researchId, $paperTrailNo, $value);
        $result = $insertStmt->execute();
        $insertStmt->close();
        return $result;
    }
}

//get research files for events
if (isset($_POST['researchFile'])) {
    while (ob_get_level())
        ob_end_clean();
    ini_set('memory_limit', '256M');
    set_time_limit(30);

    $response = new stdClass();
    $response->status = false;
    $response->list = [];
    $response->message = '';

    try {
        // Check if user is logged in
        if (!isset($_SESSION['userId']) || empty($_SESSION['userId'])) {
            throw new Exception('User not logged in');
        }

        if (!isset($_POST['eventId']) || intval($_POST['eventId']) === 0) {
            throw new Exception('Event ID is required');
        }

        $userId = isset($_SESSION['userId']) ? intval($_SESSION['userId']) : 0;
        $eventId = intval($_POST['eventId']);

        // Get search term if provided
        $searchTerm = isset($_POST['search']) ? trim($_POST['search']) : '';

        if ($con = new mysqli($host, $username, $pass, $dbName)) {
            $con->set_charset("utf8mb4");

            // Get the event name
            $eventName = '';
            $eventNameStmt = $con->prepare("SELECT name FROM event_list WHERE id = ? LIMIT 1");
            if ($eventNameStmt) {
                $eventNameStmt->bind_param('i', $eventId);
                $eventNameStmt->execute();
                $eventNameResult = $eventNameStmt->get_result();
                if ($eventNameRow = $eventNameResult->fetch_assoc()) {
                    $eventName = $eventNameRow['name'];
                }
                $eventNameStmt->close();
            }

            $isNewEvent = ($eventId >= 13);

            // Updated query: Filter by sender_id and status = 'accepted'
            $query = "SELECT 
                rf.id,
                rf.author,
                rf.coauthor,
                rf.presenter,
                rf.title,
                rf.drive_view_url,
                rf.drive_file_id,
                rf.drive_download_url,
                rf.file as local_file,
                rf.category,
                rf.campus,
                rf.center,
                rf.paper_trail_no,
                rf.status as research_status,
                el.name as event_name
            FROM researchfile rf
            INNER JOIN endorsement e ON e.id = rf.endorsementid
            INNER JOIN event_list el ON el.id = rf.event_id
            WHERE rf.senderid = ?
            AND rf.event_id = ?
            AND rf.status = 'accepted'
            AND (e.status = 'accepted' OR e.status IS NULL)";

            if ($isNewEvent) {
                $query .= " AND rf.center IS NOT NULL AND rf.center != ''";
            } else {
                $query .= " AND rf.campus IS NOT NULL AND rf.campus != ''";
            }

            // Add search condition if search term is provided
            if (!empty($searchTerm)) {
                $searchPattern = '%' . $con->real_escape_string($searchTerm) . '%';
                $query .= " AND (
                    rf.author LIKE ? OR 
                    rf.coauthor LIKE ? OR 
                    rf.presenter LIKE ? OR 
                    rf.title LIKE ? OR 
                    rf.campus LIKE ? OR 
                    rf.center LIKE ? OR
                    rf.paper_trail_no LIKE ?
                )";
            }

            // Add ORDER BY to ensure consistent ordering
            $query .= " ORDER BY el.name, " . ($isNewEvent ? "rf.center" : "rf.campus") . ", rf.title";

            $stmt = $con->prepare($query);
            if (!$stmt)
                throw new Exception('Prepare failed: ' . $con->error);

            // Bind parameters
            if (!empty($searchTerm)) {
                $searchPattern = '%' . $searchTerm . '%';
                $stmt->bind_param('iisssssss', $userId, $eventId, $searchPattern, $searchPattern, $searchPattern, $searchPattern, $searchPattern, $searchPattern, $searchPattern);
            } else {
                $stmt->bind_param('ii', $userId, $eventId);
            }

            $stmt->execute();
            $result = $stmt->get_result();

            $groupedResults = [];

            if ($result && $result->num_rows > 0) {
                while ($row = $result->fetch_assoc()) {
                    // Get location based on event type
                    $location = $isNewEvent
                        ? ($row['center'] ?? 'N/A')
                        : ($row['campus'] ?? 'N/A');

                    // Use event name + location as the grouping key
                    $currentEventName = $row['event_name'] ?: $eventName;
                    $key = $currentEventName . '|' . $location;

                    if (!isset($groupedResults[$key])) {
                        $groupedResults[$key] = [
                            'name' => $currentEventName,
                            'location' => $location,
                            'list' => []
                        ];
                    }

                    $data = new stdClass();
                    $data->author = htmlspecialchars($row['author'] ?? '', ENT_QUOTES, 'UTF-8');
                    $data->coauthor = htmlspecialchars($row['coauthor'] ?? '', ENT_QUOTES, 'UTF-8');
                    $data->presenter = htmlspecialchars($row['presenter'] ?? '', ENT_QUOTES, 'UTF-8');
                    $data->title = htmlspecialchars($row['title'] ?? '', ENT_QUOTES, 'UTF-8');
                    $data->id = intval($row['id']);
                    $data->paper_trail_no = htmlspecialchars($row['paper_trail_no'] ?? '', ENT_QUOTES, 'UTF-8');
                    $data->status = htmlspecialchars($row['research_status'] ?? 'accepted', ENT_QUOTES, 'UTF-8');

                    if (!empty($row['drive_view_url'])) {
                        $data->file = filter_var($row['drive_view_url'], FILTER_SANITIZE_URL);
                        $data->file_type = 'drive';
                        $data->drive_file_id = htmlspecialchars($row['drive_file_id'] ?? '', ENT_QUOTES, 'UTF-8');
                        $data->drive_download_url = filter_var($row['drive_download_url'] ?? '', ENT_QUOTES);
                    } elseif (!empty($row['local_file'])) {
                        $data->file = htmlspecialchars($row['local_file'], ENT_QUOTES, 'UTF-8');
                        $data->file_type = 'local';
                    } else {
                        $data->file = null;
                        $data->file_type = 'none';
                    }

                    $data->category = htmlspecialchars($row['category'] ?? '', ENT_QUOTES, 'UTF-8');
                    $data->center = htmlspecialchars($row['center'] ?? '', ENT_QUOTES, 'UTF-8');
                    $data->campus = htmlspecialchars($row['campus'] ?? '', ENT_QUOTES, 'UTF-8');

                    $groupedResults[$key]['list'][] = $data;
                }

                $totalRows = $result->num_rows;
                $result->free();

                $response->list = array_values($groupedResults);

                usort($response->list, function ($a, $b) {
                    $nameCompare = strcasecmp($a['name'], $b['name']);
                    if ($nameCompare !== 0)
                        return $nameCompare;
                    return strcasecmp($a['location'], $b['location']);
                });

                $response->status = true;
                $response->message = 'Retrieved ' . count($response->list) . ' groups with ' . $totalRows . ' total accepted files for user ' . $userId;
                $response->search_term = $searchTerm;

            } else {
                $response->status = true;
                $response->message = empty($searchTerm) 
                    ? 'No accepted research documents found for this event' 
                    : 'No matching accepted research documents found';
                $response->list = [];
                $response->search_term = $searchTerm;
            }

            $stmt->close();
            $con->close();

        } else {
            throw new Exception('Database connection failed');
        }

    } catch (Exception $e) {
        error_log("researchFile error: " . $e->getMessage());
        $response->message = 'Error: ' . $e->getMessage();
        $response->status = false;
        $response->list = [];
    }

    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
    header('Pragma: no-cache');
    echo json_encode($response, JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_HEX_AMP);
    exit();
}

//displayed the data in the center table
if (isset($_POST['researchReviewed'])) {
    // Clean any previous output
    while (ob_get_level()) ob_end_clean();
    ob_start();
    
    $response = new stdClass();
    $response->list = [];
    $response->status = true;
    $response->message = '';

    try {
        // Check if user is logged in
        if (!isset($_SESSION['userId']) || empty($_SESSION['userId'])) {
            throw new Exception("User not logged in");
        }
        
        $userId = $_SESSION['userId'];
        
        if ($con = new mysqli($host, $username, $pass, $dbName)) {
            if ($con->connect_error) {
                throw new Exception("Database connection failed: " . $con->connect_error);
            }

            $con->query("SET SESSION sql_mode = ''");

            $userQuery = "SELECT usertype, campus, center FROM account_detail WHERE id = ?";
            $userStmt = $con->prepare($userQuery);
            $userStmt->bind_param("i", $userId);
            $userStmt->execute();
            $userResult = $userStmt->get_result();
            $userData = $userResult->fetch_assoc();
            $userStmt->close();

            if (!$userData) {
                throw new Exception("User account not found");
            }

            $userType = $userData['usertype'] ?? '';
            $userCampus = $userData['campus'] ?? '';
            $userCenter = $userData['center'] ?? '';

            // Determine if user is a Research Chair or Extension Chair
            $isResearchChair = strpos(strtolower($userType), 'research chair') !== false;
            $isExtensionChair = strpos(strtolower($userType), 'extension chair') !== false;
            $isCenterDirector = strpos(strtolower($userType), 'center director') !== false;
            
            $campusFilter = '';
            $centerFilter = '';
            $senderFilter = '';
            
            if ($isResearchChair || $isExtensionChair) {
                // Research/Extension Chair - show papers from their campus
                if (!empty($userCampus)) {
                    $campusFilter = "AND e.campus = '" . $con->real_escape_string($userCampus) . "'";
                }
            } elseif ($isCenterDirector) {
                // Center Director - filter by center on researchfile table only
                if (!empty($userCenter)) {
                    $centerFilter = "AND rf.center = '" . $con->real_escape_string($userCenter) . "'";
                }
            } else {
                // Regular faculty - show only their own papers
                $senderFilter = "AND e.senderid = " . (int)$userId;
            }

            $queryEndorsement = "SELECT * FROM endorsement e 
                                 WHERE 1=1 
                                 $campusFilter 
                                 $senderFilter 
                                 ORDER BY e.date DESC";
            
            $endorseStmt = $con->prepare($queryEndorsement);
            if (!$endorseStmt) {
                throw new Exception("Prepare failed: " . $con->error);
            }
            $endorseStmt->execute();
            $endorseResult = $endorseStmt->get_result();

            $allResearchDocs = [];
            $endorsementMap = [];

            while ($val = $endorseResult->fetch_assoc()) {
                $endorsement = new stdClass();
                $endorsement->endorsementFile = $val['drive_view_url'] ?? null;
                $endorsement->drive_file_id = $val['drive_file_id'] ?? null;
                $endorsement->drive_download_url = $val['drive_download_url'] ?? null;
                $endorsement->eventType = $val['event'] ?? '';
                $endorsement->date = $val['date'] ?? '';
                $endorsement->status = $val['status'] ?? '';
                $endorsement->id = $val['id'] ?? 0;
                $endorsement->type = 'faculty';
                $endorsement->campus = $val['campus'] ?? '';
                $endorsement->center = $val['center'] ?? '';
                $endorsement->senderid = $val['senderid'] ?? 0;
                $endorsement->ResearchDocs = [];
                $enID = $val['id'];

                // Get research files for this endorsement
                $researchQuery = "SELECT 
                    rf.paper_trail_no,
                    rf.author,
                    rf.coauthor,
                    rf.presenter,
                    rf.title,
                    rf.final_symposium_title,
                    rf.title_changed,
                    rf.center,
                    rf.campus,
                    rf.date_started,
                    rf.date_completed,
                    rf.id as docId,
                    rf.category,
                    rf.drive_view_url as file,
                    rf.drive_file_id,
                    rf.program_drive_view_url,
                    rf.certificate_drive_view_url,
                    rf.title_certificate_view_url,
                    rf.revision_status,
                    rf.revision_count,
                    rf.event_id,
                    rf.status as research_status,
                    rf.local_inhouse,
                    el.date_of_presentation,
                    el.name as event_name,
                    li.program_file_view_url as local_program_file_view_url,
                    li.certificate_file_view_url as local_certificate_file_view_url,
                    li.local_eventname as local_eventname
                FROM researchfile rf
                LEFT JOIN event_list el ON rf.event_id = el.id
                LEFT JOIN local_inhouse li ON rf.id = li.research_id
                WHERE rf.endorsementid = ?
                $centerFilter
                ORDER BY rf.id DESC";

                $researchStmt = $con->prepare($researchQuery);
                if (!$researchStmt) {
                    throw new Exception("Research query prepare failed: " . $con->error);
                }
                $researchStmt->bind_param("i", $enID);
                $researchStmt->execute();
                $researchResult = $researchStmt->get_result();

                while ($res = $researchResult->fetch_assoc()) {
                    $researchDocs = new stdClass();
                    $researchDocs->paper_trail_no = $res['paper_trail_no'] ?? '';
                    $researchDocs->author = $res['author'] ?? '';
                    $researchDocs->coauthor = $res['coauthor'] ?? '';
                    $researchDocs->presenter = $res['presenter'] ?? '';
                    $researchDocs->type = 'faculty';
                    
                    // Title display logic
                    $researchDocs->title_changed = (int)($res['title_changed'] ?? 0);
                    $researchDocs->original_title = $res['title'] ?? '';
                    $researchDocs->final_symposium_title = $res['final_symposium_title'] ?? null;
                    
                    if (!empty($res['final_symposium_title']) && $researchDocs->title_changed == 1) {
                        $researchDocs->title = $res['final_symposium_title'];
                    } else {
                        $researchDocs->title = $res['title'] ?? '';
                    }
                    
                    $researchDocs->center = $res['center'] ?? '';
                    $researchDocs->campus = $res['campus'] ?? '';
                    $researchDocs->date_started = $res['date_started'] ?? null;
                    $researchDocs->date_completed = $res['date_completed'] ?? null;
                    $researchDocs->docId = $res['docId'] ?? 0;
                    $researchDocs->category = $res['category'] ?? '';
                    $researchDocs->researchFile = $res['file'] ?? null;
                    $researchDocs->drive_file_id = $res['drive_file_id'] ?? null;
                    $researchDocs->program_drive_view_url = $res['program_drive_view_url'] ?? null;
                    $researchDocs->certificate_drive_view_url = $res['certificate_drive_view_url'] ?? null;
                    $researchDocs->title_certificate_view_url = $res['title_certificate_view_url'] ?? null;
                    $researchDocs->revision_status = $res['revision_status'] ?? null;
                    $researchDocs->revision_count = $res['revision_count'] ?? 0;
                    $researchDocs->event_id = $res['event_id'] ?? null;
                    $researchDocs->date_of_presentation = $res['date_of_presentation'] ?? null;
                    $researchDocs->research_status = $res['research_status'] ?? null;
                    $researchDocs->event_name = $res['event_name'] ?? '';
                    $researchDocs->local_inhouse = $res['local_inhouse'] ?? 0;
                    $researchDocs->local_program_file_view_url = $res['local_program_file_view_url'] ?? null;
                    $researchDocs->local_certificate_file_view_url = $res['local_certificate_file_view_url'] ?? null;
                    $researchDocs->local_eventname = $res['local_eventname'] ?? null;
                    $researchDocs->endorsement_id = $enID;
                    $researchDocs->endorsement_status = $val['status'] ?? null;
                    
                    // Determine status
                    $researchStatus = $res['research_status'] ?? null;
                    $endorsementStatus = $val['status'] ?? null;
                    
                    $researchStatusLower = strtolower($researchStatus ?? '');
                    $endorsementStatusLower = strtolower($endorsementStatus ?? '');
                    
                    $displayStatus = 'pending';
                    
                    if (($researchStatus === null || $researchStatusLower === 'accepted') && $endorsementStatusLower === 'accepted') {
                        $displayStatus = 'accepted';
                    } elseif (($researchStatus === null || $researchStatusLower === 'rejected') && $endorsementStatusLower === 'rejected') {
                        $displayStatus = 'rejected';
                    } elseif ($researchStatusLower === 'revision_pending') {
                        $displayStatus = 'revision_pending';
                    } elseif (($researchStatus === null || $researchStatusLower === 'pending') && 
                              ($endorsementStatus === null || $endorsementStatusLower === 'pending' || $endorsementStatusLower === '')) {
                        $displayStatus = 'pending';
                    } else {
                        $displayStatus = 'pending';
                    }
                    
                    $researchDocs->status = $displayStatus;
                    
                    // Store for duplicate detection
                    $allResearchDocs[] = $researchDocs;
                    $endorsementMap[$enID][] = $researchDocs;
                }
                
                $endorsement->ResearchDocs = $endorsementMap[$enID] ?? [];
                if (count($endorsement->ResearchDocs) > 0) {
                    $response->list[] = $endorsement;
                }
            }

            $response->list = applyFuzzyDuplicateDetection($response->list);
            
            // ============================================================
            // Student Papers - Only for Research/Extension Chairs
            // (Center Directors don't manage student papers)
            // ============================================================
            $studentCampusFilter = '';
            $studentSenderFilter = '';
            
            if ($isResearchChair || $isExtensionChair) {
                if (!empty($userCampus)) {
                    $studentCampusFilter = "AND srp.campus = '" . $con->real_escape_string($userCampus) . "'";
                } else {
                    $studentCampusFilter = "AND 1=0";
                }
                
                $queryStudentPapers = "SELECT 
                    srp.id,
                    srp.senderid,
                    srp.event_id,
                    srp.author,
                    srp.coauthor,
                    srp.presenter,
                    srp.date_started,
                    srp.date_completed,
                    srp.title,
                    srp.event,
                    srp.status,
                    srp.paper_type,
                    srp.category,
                    srp.campus,
                    srp.research_file_view_url,
                    srp.endorsement_file_view_url,
                    srp.created_at,
                    srp.updated_at,
                    el.name as event_name,
                    el.date_of_presentation
                FROM student_research_papers srp
                LEFT JOIN event_list el ON srp.event_id = el.id
                WHERE 1=1
                $studentCampusFilter
                $studentSenderFilter
                ORDER BY srp.created_at DESC";

                $studentStmt = $con->prepare($queryStudentPapers);
                if (!$studentStmt) {
                    throw new Exception("Student papers query prepare failed: " . $con->error);
                }
                $studentStmt->execute();
                $studentResult = $studentStmt->get_result();

                while ($row = $studentResult->fetch_assoc()) {
                    $eventName = !empty($row['event_name']) ? $row['event_name'] : ($row['event'] ?? 'Uncategorized');

                    $studentEndorsement = new stdClass();
                    $studentEndorsement->type = 'student';
                    $studentEndorsement->id = $row['id'] ?? 0;
                    $studentEndorsement->eventType = $eventName;
                    $studentEndorsement->date = $row['created_at'] ?? date('Y-m-d H:i:s');
                    $studentEndorsement->status = $row['status'] ?? 'pending';
                    $studentEndorsement->endorsementFile = $row['endorsement_file_view_url'] ?? null;
                    $studentEndorsement->drive_file_id = null;
                    $studentEndorsement->drive_download_url = null;
                    $studentEndorsement->campus = $row['campus'] ?? '';
                    $studentEndorsement->senderid = $row['senderid'] ?? 0;
                    $studentEndorsement->ResearchDocs = [];

                    $researchDoc = new stdClass();
                    $researchDoc->docId = $row['id'] ?? 0;
                    $researchDoc->author = $row['author'] ?? '';
                    $researchDoc->coauthor = $row['coauthor'] ?? '';
                    $researchDoc->presenter = $row['presenter'] ?? '';
                    $researchDoc->title = $row['title'] ?? '';
                    $researchDoc->category = $row['category'] ?? '';
                    $researchDoc->campus = $row['campus'] ?? '';
                    $researchDoc->status = $row['status'] ?? 'pending';
                    $researchDoc->paper_type = $row['paper_type'] ?? 'undergraduate';
                    $researchDoc->event = $row['event'] ?? '';
                    $researchDoc->event_name = $eventName;
                    $researchDoc->event_id = $row['event_id'] ?? null;
                    $researchDoc->date_started = $row['date_started'] ?? null;
                    $researchDoc->date_completed = $row['date_completed'] ?? null;
                    $researchDoc->date_of_presentation = $row['date_of_presentation'] ?? null;
                    $researchDoc->type = 'student';
                    $researchDoc->researchFile = $row['research_file_view_url'] ?? null;
                    $researchDoc->endorsementFile = $row['endorsement_file_view_url'] ?? null;
                    
                    $studentEndorsement->ResearchDocs[] = $researchDoc;
                    $response->list[] = $studentEndorsement;
                }
            }

            $con->close();
            
        } else {
            throw new Exception("Database connection failed");
        }
        
        // ============================================================
        // FIX: Set the correct user identifier based on user type
        // ============================================================
        $response->user_type = $userType;
        
        if ($isCenterDirector) {
            // Center Director - use center, not campus
            $response->user_center = $userCenter;
            // Remove user_campus if empty or set to null
            unset($response->user_campus);
        } else {
            // Other users - use campus
            $response->user_campus = $userCampus;
        }
        
    } catch (Exception $e) {
        error_log("researchReviewed error: " . $e->getMessage());
        $response->status = false;
        $response->message = $e->getMessage();
        $response->list = [];
    }

    ob_clean();
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($response);
    ob_end_flush();
    exit();
}

function applyFuzzyDuplicateDetection($endorsementList) {
    if (empty($endorsementList)) {
        return $endorsementList;
    }

    $processedEndorsements = [];
    $duplicateTracker = [];

    foreach ($endorsementList as $endorsement) {
        $uniqueDocs = [];
        $docTracker = [];

        foreach ($endorsement->ResearchDocs as $doc) {
            $eventName = strtolower($doc->event_name ?? $endorsement->eventType ?? '');
            $title = strtolower(trim($doc->title ?? ''));
            $author = strtolower(trim($doc->author ?? ''));
            $coauthor = strtolower(trim($doc->coauthor ?? ''));
            
            // Determine event type (symposium or in-house)
            $isSymposium = strpos($eventName, 'symposium') !== false;
            $isInHouse = strpos($eventName, 'in-house') !== false || strpos($eventName, 'in house') !== false;
            
            // Create a key for duplicate detection
            $eventKey = $isSymposium ? 'symposium' : ($isInHouse ? 'inhouse' : 'other');
            
            // Combine author and coauthor for comparison
            $authorString = $author;
            if (!empty($coauthor) && $coauthor !== '[]' && $coauthor !== 'null') {
                // Parse coauthors if it's a JSON array
                $coauthors = json_decode($coauthor, true);
                if (is_array($coauthors) && !empty($coauthors)) {
                    $authorString .= ' ' . implode(' ', array_map('strtolower', $coauthors));
                } else {
                    $authorString .= ' ' . $coauthor;
                }
            }
            
            // Normalize strings for comparison (remove extra spaces, punctuation)
            $normalizedTitle = normalizeString($title);
            $normalizedAuthor = normalizeString($authorString);
            
            // Check if this is a duplicate
            $isDuplicate = false;
            $duplicateKey = null;
            
            foreach ($docTracker as $key => $existingDoc) {
                $existingTitle = normalizeString(strtolower(trim($existingDoc->title ?? '')));
                $existingAuthor = normalizeString(strtolower(trim(($existingDoc->author ?? '') . ' ' . ($existingDoc->coauthor ?? ''))));
                
                // Calculate similarity scores using Levenshtein distance
                $titleSimilarity = 0;
                $authorSimilarity = 0;
                
                if (!empty($normalizedTitle) && !empty($existingTitle)) {
                    $titleSimilarity = levenshtein($normalizedTitle, $existingTitle);
                    $maxLen = max(strlen($normalizedTitle), strlen($existingTitle));
                    if ($maxLen > 0) {
                        $titleSimilarity = 1 - ($titleSimilarity / $maxLen);
                    }
                }
                
                if (!empty($normalizedAuthor) && !empty($existingAuthor)) {
                    $authorSimilarity = levenshtein($normalizedAuthor, $existingAuthor);
                    $maxLen = max(strlen($normalizedAuthor), strlen($existingAuthor));
                    if ($maxLen > 0) {
                        $authorSimilarity = 1 - ($authorSimilarity / $maxLen);
                    }
                }
                
                // If title and author are very similar (>= 85%), consider it a duplicate
                if ($titleSimilarity >= 0.85 && $authorSimilarity >= 0.85) {
                    $isDuplicate = true;
                    $duplicateKey = $key;
                    break;
                }
            }
            
            if ($isDuplicate && $duplicateKey !== null) {
                // Merge with existing document (keep the one with higher status priority)
                $existing = $docTracker[$duplicateKey];
                
                // Status priority: accepted > revision_pending > pending > rejected
                $statusPriority = ['accepted' => 4, 'revision_pending' => 3, 'pending' => 2, 'rejected' => 1];
                $existingPriority = $statusPriority[$existing->status] ?? 0;
                $newPriority = $statusPriority[$doc->status] ?? 0;
                
                if ($newPriority > $existingPriority) {
                    // Replace with the higher priority document
                    $docTracker[$duplicateKey] = $doc;
                }
                // If same priority, keep the first one
            } else {
                // Not a duplicate, add to tracker
                $docTracker[] = $doc;
            }
        }
        
        // Convert tracker back to array
        $endorsement->ResearchDocs = $docTracker;
        $processedEndorsements[] = $endorsement;
    }
    
    return $processedEndorsements;
}


function normalizeString($str) {
    if (empty($str)) {
        return '';
    }
    
    // Convert to lowercase
    $str = strtolower($str);
    
    // Remove punctuation and special characters
    $str = preg_replace('/[^\w\s]/', ' ', $str);
    
    // Remove extra whitespace
    $str = preg_replace('/\s+/', ' ', $str);
    
    // Remove common words that don't help with matching
    $commonWords = ['the', 'of', 'and', 'for', 'with', 'on', 'at', 'to', 'in', 'by', 'from', 'an', 'a'];
    $words = explode(' ', $str);
    $words = array_filter($words, function($word) use ($commonWords) {
        return !in_array($word, $commonWords) && strlen($word) > 2;
    });
    
    return trim(implode(' ', $words));
}

if (isset($_POST['commentRequest'])) {
    $response = [];
    $docId = $_POST['docId'];
    if ($con = new mysqli($host, $username, $pass, $dbName)) {
        $query = "SELECT
        comments.title,
        comments.intro,
        comments.abstract,
        comments.objective,
        comments.methodology,
        comments.results,
        comments.recommendation,
        comments.literature,
        comments.other,
        comments.date,
        evaluator.fullname,
        researchfile.campus FROM comments
        LEFT JOIN evaluator ON evaluator.id=comments.evalid
        LEFT JOIN researchfile ON researchfile.id = comments.resid
        WHERE comments.resid='$docId'";

        foreach ($con->query($query) as $val) {

            $data = new stdClass();
            $data->title = $val['title'];
            $data->intro = $val['intro'];
            $data->abstract = $val['abstract'];
            $data->objective = $val['objective'];
            $data->methodology = $val['methodology'];
            $data->results = $val['results'];
            $data->recommendation = $val['recommendation'];
            $data->literature = $val['literature'];
            $data->other = $val['other'];
            $data->date = $val['date'];
            $data->evalName = $val['fullname'];
            $data->campus = $val['campus'];
            $response[] = $data;
        }
    }
    echo json_encode($response);
}

if (isset($_POST['rejectedComments'])){
    // Set proper JSON header
    header('Content-Type: application/json; charset=utf-8');
    
    // Initialize response
    $response = new stdClass();
    $response->status = false;
    $response->message = '';
    $response->reason = '';
    $response->date = '';
    $response->documentTitle = '';
    $response->eventName = '';
    $response->author = '';
    $response->category = '';
    $response->campus = '';
    $response->center = '';
    $response->documentStatus = '';
    
    $docId = isset($_POST['docId']) ? intval($_POST['docId']) : 0;
    if ($docId <= 0) {
        $response->message = 'Invalid document ID';
        exit();
    }
    
    try {
        if (!isset($host) || !isset($username) || !isset($pass) || !isset($dbName)) {
            $response->message = 'Database configuration error';
            exit();
        }
        
        $con = new mysqli($host, $username, $pass, $dbName);
        
        if ($con->connect_error) {
            error_log("Database connection failed: " . $con->connect_error);
            $response->message = 'Database connection failed: ' . $con->connect_error;
            echo json_encode($response);
            exit();
        }
        
        $getEndorsementQuery = "SELECT endorsementid FROM researchfile WHERE id = ? LIMIT 1";
        $stmt1 = $con->prepare($getEndorsementQuery);
        $stmt1->bind_param("i", $docId);
        $stmt1->execute();
        $result1 = $stmt1->get_result();
        
        $endorsementId = $docId; // Default to the sent ID
        
        if ($result1 && $result1->num_rows > 0) {
            $row1 = $result1->fetch_assoc();
            $endorsementId = $row1['endorsementid'];
            error_log("Found endorsement ID: " . $endorsementId . " for researchfile ID: " . $docId);
        } else {
            error_log("No researchfile found with ID: " . $docId . ", trying to use as endorsement ID directly");
            $endorsementId = $docId;
        }
        $stmt1->close();
        
        $query = "SELECT 
            rd.reason,
            rd.date,
            rf.title as document_title,
            rf.event as event_name,
            rf.author,
            rf.category,
            rf.campus,
            rf.center,
            rf.status as document_status,
            rf.id as researchfile_id
        FROM rejecteddocs rd
        LEFT JOIN researchfile rf ON rd.docid = rf.endorsementid
        WHERE rd.docid = ?
        ORDER BY rd.date DESC
        LIMIT 1";
        
        error_log("Query with endorsementId: " . $endorsementId);
        
        $stmt = $con->prepare($query);
        if (!$stmt) {
            error_log("Prepare failed: " . $con->error);
            $response->message = 'Database error: ' . $con->error;
            echo json_encode($response);
            exit();
        }
        
        $stmt->bind_param("i", $endorsementId);
        
        if (!$stmt->execute()) {
            error_log("Execute failed: " . $stmt->error);
            $response->message = 'Query execution failed: ' . $stmt->error;
            echo json_encode($response);
            exit();
        }
        
        $result = $stmt->get_result();
        error_log("Result rows: " . $result->num_rows);
        
        if ($result && $result->num_rows > 0) {
            $row = $result->fetch_assoc();
            error_log("Row found: " . print_r($row, true));
            
            $response->status = true;
            $response->message = 'Rejection reason found';
            $response->reason = $row['reason'] ?? 'No reason provided';
            $response->date = $row['date'] ?? '';
            $response->rejectedBy = $row['rejected_by_name'] ?? 'Unknown';
            $response->documentTitle = $row['document_title'] ?? 'N/A';
            $response->eventName = $row['event_name'] ?? 'N/A';
            $response->author = $row['author'] ?? 'N/A';
            $response->category = $row['category'] ?? 'N/A';
            $response->campus = $row['campus'] ?? 'N/A';
            $response->center = $row['center'] ?? 'N/A';
            $response->documentStatus = $row['document_status'] ?? 'N/A';
            $response->researchfileId = $row['researchfile_id'] ?? null;
        } else {
            error_log("No rejection record found for endorsement ID: " . $endorsementId);
            $response->message = 'No rejection record found for this document';
            
            // Check if the document is rejected in the researchfile table
            $statusQuery = "SELECT status, title, event FROM researchfile WHERE id = ?";
            $statusStmt = $con->prepare($statusQuery);
            $statusStmt->bind_param("i", $docId);
            $statusStmt->execute();
            $statusResult = $statusStmt->get_result();
            
            if ($statusResult && $statusResult->num_rows > 0) {
                $statusRow = $statusResult->fetch_assoc();
                if ($statusRow['status'] === 'rejected') {
                    $response->documentTitle = $statusRow['title'] ?? 'N/A';
                    $response->eventName = $statusRow['event'] ?? 'N/A';
                    $response->documentStatus = 'rejected';
                    $response->reason = 'Document was rejected but no rejection reason was recorded.';
                }
            }
            $statusStmt->close();
        }
        
        $stmt->close();
        $con->close();
        
    } catch (Exception $e) {
        error_log("Exception: " . $e->getMessage());
        $response->message = 'Error: ' . $e->getMessage();
    }
    
    // Ensure we always return valid JSON
    $jsonResponse = json_encode($response);
    error_log("Response: " . $jsonResponse);
    echo $jsonResponse;
    exit();
}

if (isset($_POST['getRejectedForResubmit'])) {
    // Clean any previous output
    while (ob_get_level()) ob_end_clean();
    ob_start();
    
    $response = new stdClass();
    $response->status = false;
    $response->message = '';
    $response->data = null;

    try {
        // Check if user is logged in
        if (!isset($_SESSION['userId']) || empty($_SESSION['userId'])) {
            throw new Exception("User not logged in");
        }
        
        $userId = $_SESSION['userId'];
        
        // Check if docId is provided
        if (!isset($_POST['docId']) || empty($_POST['docId'])) {
            throw new Exception("Document ID is required");
        }

        $endorsementId = trim($_POST['docId']);

        if ($con = new mysqli($host, $username, $pass, $dbName)) {
            if ($con->connect_error) {
                throw new Exception("Database connection failed: " . $con->connect_error);
            }

            // First check if the document exists and is rejected
            $checkQuery = "SELECT rf.id, rf.status, rf.title, e.id as endorsement_id 
                           FROM researchfile rf 
                           LEFT JOIN endorsement e ON rf.endorsementid = e.id 
                           WHERE rf.endorsementid = ? AND rf.senderid = ?";
            $checkStmt = $con->prepare($checkQuery);
            if (!$checkStmt) {
                throw new Exception("Prepare failed: " . $con->error);
            }
            
            $checkStmt->bind_param("si", $endorsementId, $userId);
            $checkStmt->execute();
            $checkResult = $checkStmt->get_result();
            
            if ($checkResult->num_rows === 0) {
                throw new Exception("No document found with this ID for your account");
            }
            
            $checkRow = $checkResult->fetch_assoc();
            if ($checkRow['status'] !== 'rejected') {
                throw new Exception("Document is not rejected (status: " . ($checkRow['status'] ?? 'unknown') . ")");
            }
            $checkStmt->close();

            // ===== FETCH SYMPOSIUM DATA =====
            $query = "SELECT 
                rf.id,
                rf.author,
                rf.coauthor,
                rf.presenter,
                rf.title,
                rf.final_symposium_title,
                rf.title_changed,
                rf.center,
                rf.campus,
                rf.date_started,
                rf.date_completed,
                rf.category,
                rf.drive_view_url as file,
                rf.drive_file_id,
                rf.program_drive_view_url,
                rf.certificate_drive_view_url,
                rf.title_certificate_view_url,
                rf.revision_status,
                rf.revision_count,
                rf.event_id,
                rf.status as original_status,
                rf.local_inhouse,
                rf.resubmit_count,
                rf.resubmitted,
                e.id as endorsement_id,
                e.drive_view_url as endorsement_url,
                e.drive_file_id as endorsement_file_id,
                e.drive_download_url as endorsement_download_url,
                el.date_of_presentation,
                el.name as event_name,
                rd.reason,
                rd.date as rejection_date
            FROM researchfile rf
            LEFT JOIN endorsement e ON rf.endorsementid = e.id
            LEFT JOIN event_list el ON rf.event_id = el.id
            LEFT JOIN rejecteddocs rd ON e.id = rd.docid
            WHERE rf.endorsementid = ? AND rf.senderid = ?
            LIMIT 1";

            $stmt = $con->prepare($query);
            if (!$stmt) {
                throw new Exception("Prepare failed: " . $con->error);
            }
            
            $stmt->bind_param("si", $endorsementId, $userId);
            
            if (!$stmt->execute()) {
                throw new Exception("Query execution failed: " . $stmt->error);
            }
            
            $result = $stmt->get_result();

            if ($result && $result->num_rows > 0) {
                $row = $result->fetch_assoc();
                
                // ===== BUILD SYMPOSIUM DATA =====
                $data = new stdClass();
                $data->id = (int)$row['id'];
                $data->author = $row['author'] ?? '';
                $data->coauthor = $row['coauthor'] ?? '';
                $data->presenter = $row['presenter'] ?? '';
                
                // Title display logic
                $data->title_changed = (int)($row['title_changed'] ?? 0);
                $data->original_title = $row['title'] ?? '';
                $data->final_symposium_title = $row['final_symposium_title'] ?? null;
                
                if (!empty($row['final_symposium_title']) && $data->title_changed == 1) {
                    $data->title = $row['final_symposium_title'];
                } else {
                    $data->title = $row['title'] ?? '';
                }
                
                $data->center = $row['center'] ?? '';
                $data->campus = $row['campus'] ?? '';
                $data->category = $row['category'] ?? '';
                $data->event = $row['event_name'] ?? '';
                $data->event_id = $row['event_id'] !== null ? (int)$row['event_id'] : null;
                $data->date_started = $row['date_started'] ?? null;
                $data->date_completed = $row['date_completed'] ?? null;
                $data->date_of_presentation = $row['date_of_presentation'] ?? null;
                $data->original_status = $row['original_status'] ?? 'pending';
                $data->revision_status = $row['revision_status'] ?? null;
                $data->revision_count = (int)($row['revision_count'] ?? 0);
                $data->local_inhouse = (int)($row['local_inhouse'] ?? 0);
                $data->resubmit_count = (int)($row['resubmit_count'] ?? 0);
                $data->resubmitted = (int)($row['resubmitted'] ?? 0);
                $data->endorsement_id = $row['endorsement_id'] !== null ? (int)$row['endorsement_id'] : null;

                // Determine the display status
                $currentDate = date('Y-m-d H:i:s');
                $presentationDate = $row['date_of_presentation'] ?? null;
                $originalStatus = $row['original_status'] ?? 'pending';
                $revisionStatus = $row['revision_status'] ?? null;

                if ($originalStatus === 'rejected') {
                    $displayStatus = 'rejected';
                } elseif ($presentationDate === null) {
                    $displayStatus = $originalStatus;
                } elseif ($presentationDate < $currentDate) {
                    $displayStatus = !empty($revisionStatus) ? $revisionStatus : 'revision_pending';
                } else {
                    $displayStatus = $originalStatus;
                }

                $data->status = $displayStatus;

                // ===== SYMPOSIUM FILES (Only Research + Endorsement) =====
                $data->research_file = [
                    'url' => $row['file'] ?? '',
                    'file_id' => $row['drive_file_id'] ?? '',
                    'download_url' => null,
                    'label' => 'Research Paper'
                ];

                $data->endorsement_file = [
                    'url' => $row['endorsement_url'] ?? '',
                    'file_id' => $row['endorsement_file_id'] ?? '',
                    'download_url' => $row['endorsement_download_url'] ?? '',
                    'label' => 'Endorsement Letter'
                ];

                $data->local_inhouse_data = null;
                
                if ($data->local_inhouse == 1) {
                    $localQuery = "SELECT 
                        li.id,
                        li.document_title,
                        li.campus,
                        li.category,
                        li.center,
                        li.main_author,
                        li.co_authors,
                        li.program_file_view_url,
                        li.program_file_download_url,
                        li.certificate_file_view_url,
                        li.certificate_file_download_url,
                        li.created_at,
                        li.updated_at
                    FROM local_inhouse li
                    WHERE li.research_id = ?
                    LIMIT 1";
                    
                    $localStmt = $con->prepare($localQuery);
                    if ($localStmt) {
                        $localStmt->bind_param("i", $row['id']);
                        $localStmt->execute();
                        $localResult = $localStmt->get_result();
                        
                        if ($localResult && $localResult->num_rows > 0) {
                            $localRow = $localResult->fetch_assoc();
                            
                            $data->local_inhouse_data = new stdClass();
                            $data->local_inhouse_data->id = (int)$localRow['id'];
                            $data->local_inhouse_data->document_title = $localRow['document_title'] ?? '';
                            $data->local_inhouse_data->campus = $localRow['campus'] ?? '';
                            $data->local_inhouse_data->category = $localRow['category'] ?? '';
                            $data->local_inhouse_data->center = $localRow['center'] ?? '';
                            $data->local_inhouse_data->main_author = $localRow['main_author'] ?? '';
                            
                            // Parse co_authors
                            if (!empty($localRow['co_authors'])) {
                                $coAuthors = json_decode($localRow['co_authors'], true);
                                $data->local_inhouse_data->co_authors = is_array($coAuthors) ? $coAuthors : [];
                            } else {
                                $data->local_inhouse_data->co_authors = [];
                            }
                            
                            $data->local_inhouse_data->program_file = [
                                'url' => $localRow['program_file_view_url'] ?? '',
                                'download_url' => $localRow['program_file_download_url'] ?? '',
                                'label' => 'Local Program File'
                            ];
                            
                            $data->local_inhouse_data->certificate_file = [
                                'url' => $localRow['certificate_file_view_url'] ?? '',
                                'download_url' => $localRow['certificate_file_download_url'] ?? '',
                                'label' => 'Local Certificate File'
                            ];
                            
                            $data->local_inhouse_data->created_at = $localRow['created_at'] ?? null;
                            $data->local_inhouse_data->updated_at = $localRow['updated_at'] ?? null;
                        }
                        $localStmt->close();
                    }
                }


                $data->rejection_reason = $row['reason'] ?? 'No reason provided';
                $data->rejection_date = $row['rejection_date'] ?? '';

                $response->status = true;
                $response->message = 'Document found';
                $response->data = $data;
            } else {
                throw new Exception("Document is rejected but no rejection reason found in records");
            }

            $stmt->close();
            $con->close();
            
        } else {
            throw new Exception("Database connection failed");
        }
        
    } catch (Exception $e) {
        error_log("getRejectedForResubmit error: " . $e->getMessage());
        $response->status = false;
        $response->message = $e->getMessage();
        $response->data = null;
    }

    ob_clean();
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($response);
    ob_end_flush();
    exit();
}

if (isset($_POST['resubmitDocument'])) {
    $response = new stdClass();
    $response->status = false;
    $response->message = '';

    if ($con = new mysqli($host, $username, $pass, $dbName)) {
        $endorsementId = $_POST['docId']; // This is the endorsement ID
        $userId = $_SESSION['userId'];

        // Find the researchfile using endorsementid column - include folder information
        $checkQuery = "SELECT 
            rf.id,
            rf.title,
            rf.author,
            rf.coauthor,
            rf.presenter,
            rf.category,
            rf.center,
            rf.event,
            rf.drive_file_id,
            rf.drive_view_url,
            rf.program_drive_file_id,
            rf.program_drive_view_url,
            rf.endorsementid,
            rf.resubmit_count,
            rf.status,
            rf.drive_event_folder_id,
            rf.drive_center_folder_id,
            rf.drive_category_folder_id,
            rf.drive_entry_folder_id
        FROM researchfile rf
        WHERE rf.endorsementid = ?";

        $checkStmt = $con->prepare($checkQuery);
        $checkStmt->bind_param("s", $endorsementId);
        $checkStmt->execute();
        $checkResult = $checkStmt->get_result();

        if ($checkResult->num_rows === 0) {
            error_log("No researchfile found with endorsementid = $endorsementId");
            $response->message = "Document not found";
            echo json_encode($response);
            exit();
        }

        $docInfo = $checkResult->fetch_assoc();
        $researchfileId = $docInfo['id'];
        $resubmitCount = ($docInfo['resubmit_count'] ?? 0) + 1;

        error_log("Found researchfile ID: $researchfileId for endorsement ID: $endorsementId");

        // Capture folder information from the old files
        $entryFolderId = $docInfo['drive_entry_folder_id'];

        error_log("Entry folder ID: " . ($entryFolderId ?: 'none - will create new'));

        // STEP 1: Capture all old file IDs for THIS SPECIFIC DOCUMENT
        $oldDriveFileId = $docInfo['drive_file_id'];
        $oldProgramDriveFileId = $docInfo['program_drive_file_id'];

        // Get old endorsement file ID from endorsement table
        $oldEndorseQuery = "SELECT drive_file_id FROM endorsement WHERE id = ?";
        $oldEndorseStmt = $con->prepare($oldEndorseQuery);
        $oldEndorseStmt->bind_param("s", $endorsementId);
        $oldEndorseStmt->execute();
        $oldEndorseResult = $oldEndorseStmt->get_result();
        $oldEndorseData = $oldEndorseResult->fetch_assoc();
        $oldEndorsementFileId = $oldEndorseData['drive_file_id'] ?? null;

        error_log("For endorsement ID $endorsementId:");
        error_log("  - Research file ID: " . ($oldDriveFileId ?: 'none'));
        error_log("  - Program file ID: " . ($oldProgramDriveFileId ?: 'none'));
        error_log("  - Endorsement file ID: " . ($oldEndorsementFileId ?: 'none'));

        $driveService = new GoogleDriveService();

        // STEP 3: DELETE OLD FILES FIRST - ONLY for files being replaced
        if (isset($_FILES['researchDoc']) && $_FILES['researchDoc']['error'] === UPLOAD_ERR_OK && !empty($oldDriveFileId)) {
            try {
                error_log("Deleting old research file for endorsement $endorsementId: $oldDriveFileId");
                $driveService->trashFile($oldDriveFileId);
                error_log("Successfully deleted old research file: $oldDriveFileId");
            } catch (Exception $e) {
                error_log("Failed to delete old research file: " . $e->getMessage());
                // Continue with upload even if delete fails
            }
        }

        if (isset($_FILES['programFile']) && $_FILES['programFile']['error'] === UPLOAD_ERR_OK && !empty($oldProgramDriveFileId)) {
            try {
                error_log("Deleting old program file for endorsement $endorsementId: $oldProgramDriveFileId");
                $driveService->trashFile($oldProgramDriveFileId);
                error_log("Successfully deleted old program file: $oldProgramDriveFileId");
            } catch (Exception $e) {
                error_log("Failed to delete old program file: " . $e->getMessage());
                // Continue with upload even if delete fails
            }
        }

        if (isset($_FILES['endorsementFile']) && $_FILES['endorsementFile']['error'] === UPLOAD_ERR_OK && !empty($oldEndorsementFileId)) {
            try {
                error_log("Deleting old endorsement file for endorsement $endorsementId: $oldEndorsementFileId");
                $driveService->trashFile($oldEndorsementFileId);
                error_log("Successfully deleted old endorsement file: $oldEndorsementFileId");
            } catch (Exception $e) {
                error_log("Failed to delete old endorsement file: " . $e->getMessage());
                // Continue with upload even if delete fails
            }
        }

        // Track what needs to be updated
        $updates = [];
        $params = [];
        $types = "";

        // Check each field for changes
        if (isset($_POST['title']) && trim($_POST['title']) !== $docInfo['title']) {
            $updates[] = "title = ?";
            $params[] = trim($_POST['title']);
            $types .= "s";
            error_log("Title changed");
        }

        if (isset($_POST['author']) && trim($_POST['author']) !== $docInfo['author']) {
            $updates[] = "author = ?";
            $params[] = trim($_POST['author']);
            $types .= "s";
            error_log("Author changed");
        }

        if (isset($_POST['presenter']) && trim($_POST['presenter']) !== $docInfo['presenter']) {
            $updates[] = "presenter = ?";
            $params[] = trim($_POST['presenter']);
            $types .= "s";
            error_log("Presenter changed");
        }

        if (isset($_POST['category']) && trim($_POST['category']) !== $docInfo['category']) {
            $updates[] = "category = ?";
            $params[] = trim($_POST['category']);
            $types .= "s";
            error_log("Category changed");
        }

        if (isset($_POST['center']) && trim($_POST['center']) !== $docInfo['center']) {
            $updates[] = "center = ?";
            $params[] = trim($_POST['center']);
            $types .= "s";
            error_log("Center changed");
        }

        // Handle coauthor changes
        if (isset($_POST['coauthor'])) {
            $newCoauthor = $_POST['coauthor'];
            $oldCoauthor = $docInfo['coauthor'];

            $coauthorData = json_decode($newCoauthor, true);
            $coauthorChanged = false;

            if (json_last_error() === JSON_ERROR_NONE) {
                $coauthorChanged = json_encode($coauthorData) !== $oldCoauthor;
            } else {
                $coauthorChanged = $newCoauthor !== $oldCoauthor;
            }

            if ($coauthorChanged) {
                if (json_last_error() === JSON_ERROR_NONE) {
                    $updates[] = "coauthor = ?";
                    $params[] = json_encode($coauthorData);
                } else {
                    $updates[] = "coauthor = ?";
                    $params[] = $newCoauthor;
                }
                $types .= "s";
                error_log("Coauthor changed");
            }
        }

        // STEP 4: Upload new files to the SAME entry folder
        // Create entry folder if it doesn't exist
        if (empty($entryFolderId)) {
            error_log("No entry folder found, creating new folder structure");

            // Generate entry folder name from author and title
            $authorParts = explode(' ', trim($docInfo['author']));
            $authorLastName = end($authorParts);
            $titleWords = explode(' ', trim($docInfo['title']));
            $titleKeywords = implode('_', array_slice($titleWords, 0, 3));
            $entryFolderName = $authorLastName . '_' . $titleKeywords;

            $newFolders = $driveService->createCompleteFolderStructure(
                $docInfo['event'],
                $docInfo['center'],
                $docInfo['category'],
                $entryFolderName
            );

            $entryFolderId = $newFolders['entry_folder_id'];

            // Update folder IDs in database
            $updates[] = "drive_event_folder_id = ?";
            $params[] = $newFolders['event_folder_id'];
            $types .= "s";

            $updates[] = "drive_center_folder_id = ?";
            $params[] = $newFolders['center_folder_id'];
            $types .= "s";

            $updates[] = "drive_category_folder_id = ?";
            $params[] = $newFolders['category_folder_id'];
            $types .= "s";

            $updates[] = "drive_entry_folder_id = ?";
            $params[] = $newFolders['entry_folder_id'];
            $types .= "s";

            error_log("Created new entry folder: $entryFolderId");
        }

        // Upload research file
        if (isset($_FILES['researchDoc']) && $_FILES['researchDoc']['error'] === UPLOAD_ERR_OK) {
            $tempPath = $_FILES['researchDoc']['tmp_name'];
            $fileName = $_FILES['researchDoc']['name'];

            error_log("Uploading new research file to folder $entryFolderId: $fileName");

            $driveResult = $driveService->uploadFile($tempPath, $fileName, $entryFolderId);

            if (!$driveResult['success']) {
                throw new Exception("Failed to upload new research file: " . ($driveResult['error'] ?? 'Unknown error'));
            }

            // Make file public
            $driveService->makeFilePublic($driveResult['id']);

            $updates[] = "drive_file_id = ?";
            $params[] = $driveResult['id'];
            $types .= "s";

            $updates[] = "drive_view_url = ?";
            $params[] = "https://drive.google.com/file/d/{$driveResult['id']}/preview";
            $types .= "s";

            error_log("Research file uploaded to new ID: " . $driveResult['id']);
        }

        // Upload program file
        if (isset($_FILES['programFile']) && $_FILES['programFile']['error'] === UPLOAD_ERR_OK) {
            $tempPath = $_FILES['programFile']['tmp_name'];
            $fileName = $_FILES['programFile']['name'];

            error_log("Uploading new program file to folder $entryFolderId: $fileName");

            $driveResult = $driveService->uploadFile($tempPath, $fileName, $entryFolderId);

            if (!$driveResult['success']) {
                throw new Exception("Failed to upload new program file: " . ($driveResult['error'] ?? 'Unknown error'));
            }

            // Make file public
            $driveService->makeFilePublic($driveResult['id']);

            $updates[] = "program_drive_file_id = ?";
            $params[] = $driveResult['id'];
            $types .= "s";

            $updates[] = "program_drive_view_url = ?";
            $params[] = "https://drive.google.com/file/d/{$driveResult['id']}/preview";
            $types .= "s";

            error_log("Program file uploaded to new ID: " . $driveResult['id']);
        }

        // Upload endorsement file (goes to center folder, not entry folder)
        if (isset($_FILES['endorsementFile']) && $_FILES['endorsementFile']['error'] === UPLOAD_ERR_OK) {
            $tempPath = $_FILES['endorsementFile']['tmp_name'];
            $fileName = $_FILES['endorsementFile']['name'];

            // Get or create center folder for endorsement
            $centerFolderId = $docInfo['drive_center_folder_id'];

            if (empty($centerFolderId)) {
                // Create center folder structure
                $folders = $driveService->createResearchFolderStructure(
                    $docInfo['event'],
                    $docInfo['center']
                );
                $centerFolderId = $folders['center_folder_id'];
            }

            error_log("Uploading new endorsement file to center folder $centerFolderId: $fileName");

            $driveResult = $driveService->uploadFile($tempPath, $fileName, $centerFolderId);

            if (!$driveResult['success']) {
                throw new Exception("Failed to upload new endorsement file: " . ($driveResult['error'] ?? 'Unknown error'));
            }

            // Make file public
            $driveService->makeFilePublic($driveResult['id']);

            // Update endorsement table
            $updateEndorseQuery = "UPDATE endorsement SET 
                drive_file_id = ?,
                drive_view_url = ?,
                drive_download_url = ?,
                status = NULL
                WHERE id = ?";
            $updateEndorseStmt = $con->prepare($updateEndorseQuery);
            $downloadUrl = "https://drive.google.com/uc?id={$driveResult['id']}&export=download";
            $viewUrl = "https://drive.google.com/file/d/{$driveResult['id']}/preview";

            $updateEndorseStmt->bind_param(
                "ssss",
                $driveResult['id'],
                $viewUrl,
                $downloadUrl,
                $endorsementId
            );

            if (!$updateEndorseStmt->execute()) {
                throw new Exception("Failed to update endorsement table: " . $updateEndorseStmt->error);
            }

            error_log("Endorsement file uploaded to new ID: " . $driveResult['id']);
        }

        // Set status to NULL (waiting for acceptance)
        $updates[] = "status = NULL";
        $updates[] = "resubmitted = 1";
        $updates[] = "resubmit_count = ?";
        $params[] = $resubmitCount;
        $types .= "i";

        // If nothing changed, return error
        if (empty($updates)) {
            $response->message = "No changes detected";
            echo json_encode($response);
            exit();
        }

        // Build the final UPDATE query for researchfile
        $updateQuery = "UPDATE researchfile SET " . implode(", ", $updates) . " WHERE endorsementid = ?";
        $params[] = $endorsementId;
        $types .= "s";

        error_log("Update query: $updateQuery");
        error_log("Parameters count: " . count($params) . ", Types: $types");

        // Start transaction
        $con->begin_transaction();

        try {
            $updateStmt = $con->prepare($updateQuery);

            if (!$updateStmt) {
                throw new Exception("Failed to prepare update: " . $con->error);
            }

            // Bind parameters dynamically
            $bindParams = array_merge([$types], $params);
            $bindParamsRef = [];
            foreach ($bindParams as $key => $value) {
                $bindParamsRef[$key] = &$bindParams[$key];
            }

            call_user_func_array([$updateStmt, 'bind_param'], $bindParamsRef);

            if (!$updateStmt->execute()) {
                throw new Exception("Failed to execute update: " . $updateStmt->error);
            }

            if ($updateStmt->affected_rows === 0) {
                throw new Exception("Failed to update document - no rows affected");
            }

            // ALWAYS update endorsement status to NULL regardless of which files changed
            $updateEndorseStatusQuery = "UPDATE endorsement SET status = NULL WHERE id = ?";
            $updateEndorseStatusStmt = $con->prepare($updateEndorseStatusQuery);
            $updateEndorseStatusStmt->bind_param("s", $endorsementId);

            if (!$updateEndorseStatusStmt->execute()) {
                throw new Exception("Failed to update endorsement status: " . $updateEndorseStatusStmt->error);
            }

            error_log("Endorsement status set to NULL for ID: $endorsementId");

            $con->commit();

            $response->status = true;
            $response->message = "Document resubmitted successfully. Status changed to waiting for acceptance.";

        } catch (Exception $e) {
            $con->rollback();
            $response->message = "Error: " . $e->getMessage();
            error_log("Resubmit failed: " . $e->getMessage());
        }
    } else {
        $response->message = "Database connection error";
    }

    echo json_encode($response);
    exit();
}

if (isset($_POST['submitRevision'])) {
    $response = new stdClass();
    $response->status = false;
    $response->message = '';

    if ($con = new mysqli($host, $username, $pass, $dbName)) {
        $researchId = $_POST['original_research_id'] ?? 0;
        $userId = $_SESSION['userId'] ?? 0;

        // 1. Get original research record
        $query = "SELECT rf.*, el.date_of_presentation 
                  FROM researchfile rf
                  LEFT JOIN event_list el ON rf.event_id = el.id
                  WHERE rf.id = ? AND rf.senderid = ?";
        $stmt = $con->prepare($query);
        $stmt->bind_param("ii", $researchId, $userId);
        $stmt->execute();
        $result = $stmt->get_result();
        $doc = $result->fetch_assoc();

        if (!$doc) {
            $response->message = "Research record not found or access denied.";
            echo json_encode($response);
            exit();
        }

        // Verify document is eligible for revision
        $isEligible = in_array($doc['revision_status'], ['revision_pending', 'revision_rejected']);
        if (!$isEligible) {
            $response->message = "This document is not eligible for revision. Current status: " . ($doc['revision_status'] ?? 'none');
            echo json_encode($response);
            exit();
        }

        // 2. Upload new file to Google Drive
        if (!isset($_FILES['researchDoc']) || $_FILES['researchDoc']['error'] !== UPLOAD_ERR_OK) {
            $response->message = "Revised research document is required.";
            echo json_encode($response);
            exit();
        }

        // Validate file type and size
        $fileType = $_FILES['researchDoc']['type'];
        $fileSize = $_FILES['researchDoc']['size'];

        if ($fileType !== 'application/pdf') {
            $response->message = "Only PDF files are allowed.";
            echo json_encode($response);
            exit();
        }

        if ($fileSize > 40 * 1024 * 1024) { 
            $response->message = "File size must not exceed 40MB.";
            echo json_encode($response);
            exit();
        }

        try {
            $driveService = new GoogleDriveService();

            // Get folder to upload to (prefer entry folder, fallback to center or event)
            $targetFolderId = $doc['drive_entry_folder_id'] ?? $doc['drive_folder_id'];

            if (empty($targetFolderId)) {
                // If no folder found, use the createCompleteFolderStructure helper
                $authorParts = explode(' ', trim($doc['author']));
                $authorLastName = end($authorParts);
                $titleWords = explode(' ', trim($doc['title']));
                $titleKeywords = implode('_', array_slice($titleWords, 0, 3));
                $entryFolderName = $authorLastName . '_' . $titleKeywords;

                $folders = $driveService->createCompleteFolderStructure(
                    $doc['event'],
                    $doc['center'] ?? 'General',
                    $doc['category'] ?? 'Uncategorized',
                    $entryFolderName
                );
                $targetFolderId = $folders['entry_folder_id'];
            }

            // ===== EVENT-BASED FILE NAMING WITH UPLOADED FILE TITLE =====
            $eventName = $doc['event'];
            $revisionCount = ($doc['revision_count'] ?? 0) + 1;
            $extension = '.pdf';

            // Get the uploaded file's original name (file title), NOT rf.title
            $uploadedFileName = pathinfo($_FILES['researchDoc']['name'], PATHINFO_FILENAME);
            $cleanTitle = preg_replace('/[<>:"\/\\|?*]/', '', $uploadedFileName);
            $cleanTitle = trim($cleanTitle);

            // Determine file type based on event name
            $isSymposium = stripos($eventName, 'Symposium') !== false;
            $isInHouse = stripos($eventName, 'In-House Review') !== false ||
                stripos($eventName, 'In House Review') !== false ||
                stripos($eventName, 'In-house Review') !== false;

            $baseFileName = '';
            if ($isSymposium) {
                $baseFileName = 'Revised Paper';
            } elseif ($isInHouse) {
                $baseFileName = 'Revised Proposal';
            } else {
                $baseFileName = 'Revised Document';
            }

            // Build filename using the uploaded file's title
            $newFileName = $baseFileName . ' v' . $revisionCount . ' - ' . $cleanTitle . $extension;

            $driveResult = $driveService->uploadFile($_FILES['researchDoc']['tmp_name'], $newFileName, $targetFolderId);

            if (!$driveResult['success']) {
                throw new Exception("Drive upload failed: " . ($driveResult['error'] ?? 'Unknown error'));
            }

            $driveService->makeFilePublic($driveResult['id']);
            $newFileId = $driveResult['id'];
            $newViewUrl = "https://drive.google.com/file/d/{$newFileId}/preview";
            $newDownloadUrl = "https://drive.google.com/uc?id={$newFileId}&export=download";

            error_log("New file uploaded: ID = $newFileId, URL = $newViewUrl");

            // 3. Update database
            $updateQuery = "UPDATE researchfile SET 
                revision_status = 'revision_submitted',
                revision_count = ?,
                last_revision_date = NOW(),
                revised_file_id = ?,
                revised_drive_view_url = ?,
                revised_drive_download_url = ?,
                drive_file_id = ?,
                drive_view_url = ?,
                drive_download_url = ?,
                resubmitted = 1,
                status = NULL
                WHERE id = ?";

            $updateStmt = $con->prepare($updateQuery);
            $updateStmt->bind_param(
                "issssssi",
                $revisionCount,
                $newFileId,
                $newViewUrl,
                $newDownloadUrl,
                $newFileId,
                $newViewUrl,
                $newDownloadUrl,
                $researchId
            );

            if ($updateStmt->execute()) {
                $response->status = true;
                $response->message = "Revision submitted successfully! Your document is now under review.";
                $response->revision_count = $revisionCount;

                // Update endorsement status to NULL to reset review process
                $endorsementId = $doc['endorsementid'];
                if ($endorsementId) {
                    $updateEndorseQuery = "UPDATE endorsement SET status = NULL WHERE id = ?";
                    $endorseStmt = $con->prepare($updateEndorseQuery);
                    $endorseStmt->bind_param("i", $endorsementId);
                    $endorseStmt->execute();
                    $endorseStmt->close();
                    error_log("Endorsement status reset to NULL for ID: $endorsementId");
                }

                // Track update in document log
                $logQuery = "INSERT INTO {$auditSchema}document_log (user_id, doc_id, details, date) VALUES (?, ?, ?, NOW())";
                $logStmt = $con->prepare($logQuery);
                $details = "User submitted revision #$revisionCount for document: " . $doc['title'] . " | File: " . $newFileName;
                $logStmt->bind_param("iss", $userId, $researchId, $details);
                $logStmt->execute();
                $logStmt->close();

                error_log("Revision submitted successfully for research ID: $researchId, revision count: $revisionCount");

            } else {
                throw new Exception("Database update failed: " . $updateStmt->error);
            }

        } catch (Exception $e) {
            error_log("Revision submission failed: " . $e->getMessage());
            $response->message = "Error: " . $e->getMessage();
        }
    } else {
        $response->message = "Database connection error.";
    }

    header('Content-Type: application/json');
    echo json_encode($response);
    exit();
}

if (isset($_POST['deleteEndorsement'])) {
    $response = new stdClass();
    $response->message = '';
    $response->status = false;
    $docId = $_POST['docId'] ?? null;
    $eventId = $_POST['eventId'] ?? null; // Pass eventId from frontend

    if (!$docId) {
        $response->message = "Document ID is required";
        echo json_encode($response);
        exit();
    }

    if ($con = new mysqli($host, $username, $pass, $dbName)) {
        // Start transaction
        $con->begin_transaction();

        try {
            // ============ CHECK IF THIS IS A STUDENT RESEARCH PAPER ============
            // Check if docId exists in student_research_papers with matching eventId
            $checkStudentQuery = "SELECT id, drive_file_id, eventid, drive_folder_id, title 
                                 FROM student_research_papers 
                                 WHERE id = ?";
            $checkStmt = $con->prepare($checkStudentQuery);
            $checkStmt->bind_param("s", $docId);
            $checkStmt->execute();
            $studentResult = $checkStmt->get_result();
            
            // Only treat as student paper if eventId matches (if provided)
            $isStudentPaper = false;
            $studentData = null;
            
            if ($studentResult->num_rows > 0) {
                $studentData = $studentResult->fetch_assoc();
                // If eventId is provided, verify it matches
                if ($eventId && $studentData['eventid'] == $eventId) {
                    $isStudentPaper = true;
                } elseif (!$eventId) {
                    // If no eventId provided, check if this ID exists in endorsement table
                    // If it does, it's likely an endorsement, not a student paper
                    $checkEndorseQuery = "SELECT id FROM endorsement WHERE id = ?";
                    $checkEndorseStmt = $con->prepare($checkEndorseQuery);
                    $checkEndorseStmt->bind_param("s", $docId);
                    $checkEndorseStmt->execute();
                    $endorseResult = $checkEndorseStmt->get_result();
                    
                    if ($endorseResult->num_rows === 0) {
                        // Only in student_research_papers, not in endorsement
                        $isStudentPaper = true;
                    }
                    // If it exists in both, we need more info - default to endorsement
                }
            }

            if ($isStudentPaper && $studentData) {
                // ============ HANDLE STUDENT RESEARCH PAPER DELETION ============
                $eventId = $studentData['eventid'];
                $driveFileIds = [];
                
                // Collect student paper drive files
                if (!empty($studentData['drive_file_id'])) {
                    $driveFileIds[] = $studentData['drive_file_id'];
                }

                error_log("Deleting student research paper ID: $docId, Event ID: $eventId");

                // Move files to trash in Google Drive
                $trashedCount = 0;
                $failedFiles = [];

                if (class_exists('GoogleDriveService') && !empty($driveFileIds)) {
                    $driveService = new GoogleDriveService();
                    
                    foreach ($driveFileIds as $fileId) {
                        try {
                            if (!empty($fileId)) {
                                $result = $driveService->trashFile($fileId);
                                if ($result) {
                                    $trashedCount++;
                                } else {
                                    $failedFiles[] = $fileId;
                                }
                            }
                        } catch (Exception $e) {
                            $failedFiles[] = $fileId;
                            error_log("Exception trashing file $fileId: " . $e->getMessage());
                        }
                    }
                }

                // Delete the student research paper
                $deleteStudentQuery = "DELETE FROM student_research_papers WHERE id = ?";
                $deleteStudentStmt = $con->prepare($deleteStudentQuery);
                $deleteStudentStmt->bind_param("s", $docId);
                $deleteStudentStmt->execute();
                $documentDeleted = $deleteStudentStmt->affected_rows;

                if ($documentDeleted > 0) {
                    // Log the deletion
                    $logQuery = "INSERT INTO {$auditSchema}document_log (user_id, doc_id, event_id, details, date) VALUES (?, ?, ?, ?, NOW())";
                    $logStmt = $con->prepare($logQuery);
                    
                    $userName = $_SESSION['userName'] ?? $_SESSION['userFulname'] ?? 'Unknown User';
                    $details = "User: $userName deleted student research paper ID: $docId. Title: " . ($studentData['title'] ?? 'Unknown');
                    
                    $sessionUserId = $_SESSION['userId'] ?? 0;
                    
                    $logStmt->bind_param("ssss", $sessionUserId, $docId, $eventId, $details);
                    $logStmt->execute();

                    $con->commit();

                    $response->status = true;
                    $response->message = "Student research paper deleted successfully.";
                    $response->is_student_paper = true;
                    $response->event_id = $eventId;

                } else {
                    throw new Exception("No student research paper found to delete");
                }

            } else {
                // ============ HANDLE ENDORSEMENT / RESEARCHFILE DELETION ============
                // Check if this is an endorsement with linked researchfiles
                $endorsementQuery = "SELECT 
                    e.id as endorsement_id,
                    e.drive_file_id as endorsement_drive_id,
                    e.drive_event_folder_id,
                    e.drive_center_folder_id,
                    e.drive_category_folder_id,
                    e.drive_entry_folder_id,
                    e.eventid,
                    rf.id as research_id,
                    rf.drive_file_id as research_drive_id,
                    rf.program_drive_file_id
                FROM endorsement e
                LEFT JOIN researchfile rf ON rf.endorsementid = e.id
                WHERE e.id = ?";

                $endorseStmt = $con->prepare($endorsementQuery);
                $endorseStmt->bind_param("s", $docId);
                $endorseStmt->execute();
                $endorseResult = $endorseStmt->get_result();

                if ($endorseResult->num_rows === 0) {
                    throw new Exception("No endorsement found with ID: $docId");
                }

                $driveFileIds = [];
                $researchIds = [];
                $eventId = null;

                while ($row = $endorseResult->fetch_assoc()) {
                    // Get event ID
                    if (!empty($row['eventid'])) {
                        $eventId = $row['eventid'];
                    }

                    // Collect endorsement drive files
                    if (!empty($row['endorsement_drive_id'])) {
                        $driveFileIds[] = $row['endorsement_drive_id'];
                    }

                    // Collect research drive files
                    if (!empty($row['research_drive_id'])) {
                        $driveFileIds[] = $row['research_drive_id'];
                    }

                    // Collect program drive files
                    if (!empty($row['program_drive_file_id'])) {
                        $driveFileIds[] = $row['program_drive_file_id'];
                    }

                    // Collect research IDs for comment deletion
                    if (!empty($row['research_id'])) {
                        $researchIds[] = $row['research_id'];
                    }
                }

                error_log("Deleting endorsement ID: $docId with event ID: $eventId");

                // Move files to trash in Google Drive
                $trashedCount = 0;
                $failedFiles = [];

                if (class_exists('GoogleDriveService') && !empty($driveFileIds)) {
                    $driveService = new GoogleDriveService();
                    
                    foreach ($driveFileIds as $fileId) {
                        try {
                            if (!empty($fileId)) {
                                $result = $driveService->trashFile($fileId);
                                if ($result) {
                                    $trashedCount++;
                                } else {
                                    $failedFiles[] = $fileId;
                                }
                            }
                        } catch (Exception $e) {
                            $failedFiles[] = $fileId;
                            error_log("Exception trashing file $fileId: " . $e->getMessage());
                        }
                    }
                }

                // Delete comments for all research files
                if (!empty($researchIds)) {
                    $placeholders = implode(',', array_fill(0, count($researchIds), '?'));
                    $commentDeleteQuery = "DELETE FROM comments WHERE resid IN ($placeholders)";
                    $commentDeleteStmt = $con->prepare($commentDeleteQuery);
                    
                    $types = str_repeat('s', count($researchIds));
                    $commentDeleteStmt->bind_param($types, ...$researchIds);
                    $commentDeleteStmt->execute();
                    $commentsDeleted = $commentDeleteStmt->affected_rows;
                    error_log("Deleted $commentsDeleted comments for research IDs: " . implode(',', $researchIds));
                }

                // Delete researchfile records
                $deleteResearchQuery = "DELETE FROM researchfile WHERE endorsementid = ?";
                $deleteResearchStmt = $con->prepare($deleteResearchQuery);
                $deleteResearchStmt->bind_param("s", $docId);
                $deleteResearchStmt->execute();
                $researchDeleted = $deleteResearchStmt->affected_rows;

                // Delete endorsement record
                $deleteEndorseQuery = "DELETE FROM endorsement WHERE id = ?";
                $deleteEndorseStmt = $con->prepare($deleteEndorseQuery);
                $deleteEndorseStmt->bind_param("s", $docId);
                $deleteEndorseStmt->execute();
                $endorsementDeleted = $deleteEndorseStmt->affected_rows;

                if ($endorsementDeleted > 0) {
                    // Log the deletion
                    $logQuery = "INSERT INTO {$auditSchema}document_log (user_id, doc_id, event_id, details, date) VALUES (?, ?, ?, ?, NOW())";
                    $logStmt = $con->prepare($logQuery);
                    
                    $userName = $_SESSION['userName'] ?? $_SESSION['userFulname'] ?? 'Unknown User';
                    $details = "User: $userName deleted endorsement ID: $docId. ";
                    $details .= "$trashedCount Google Drive file(s) moved to trash.";
                    
                    if (!empty($failedFiles)) {
                        $details .= " Failed to trash: " . implode(', ', $failedFiles);
                    }
                    
                    $sessionUserId = $_SESSION['userId'] ?? 0;
                    
                    $logStmt->bind_param("ssss", $sessionUserId, $docId, $eventId, $details);
                    $logStmt->execute();

                    $con->commit();

                    $response->status = true;
                    $response->message = "Document deleted successfully. ";
                    $response->message .= "$trashedCount file(s) moved to Google Drive trash.";
                    
                    if ($researchDeleted > 0) {
                        $response->message .= " $researchDeleted research record(s) deleted.";
                    }
                    
                    if (!empty($failedFiles)) {
                        $response->message .= " Warning: " . count($failedFiles) . " file(s) could not be trashed.";
                        $response->failed_files = $failedFiles;
                    }
                    
                    $response->is_student_paper = false;
                    $response->event_id = $eventId;
                    $response->trashed_count = $trashedCount;
                    $response->research_deleted = $researchDeleted;

                } else {
                    throw new Exception("No endorsement record found to delete");
                }
            }

        } catch (Exception $e) {
            $con->rollback();
            $response->message = "Error: " . $e->getMessage();
            $response->error_details = $e->getMessage();
            error_log("Delete operation failed: " . $e->getMessage());
            error_log("Stack trace: " . $e->getTraceAsString());
        }
        
        $con->close();
    } else {
        $response->message = "Database connection error: " . mysqli_connect_error();
    }

    // Ensure clean JSON output
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($response);
    exit();
}

// Search accepted papers for poster submission
if (isset($_POST['searchAcceptedPapers'])) {
    while (ob_get_level()) ob_end_clean();
    ob_start();

    $response = new stdClass();
    $response->status = false;
    $response->message = '';
    $response->data = [];

    try {
        $searchTerm = isset($_POST['searchTerm']) ? trim($_POST['searchTerm']) : '';

        if (empty($searchTerm) || strlen($searchTerm) < 2) {
            throw new Exception("Please enter at least 2 characters to search");
        }

        $con = new mysqli($host, $username, $pass, $dbName);
        if ($con->connect_error) {
            throw new Exception("Database connection failed: " . $con->connect_error);
        }

        $searchPattern = '%' . $con->real_escape_string($searchTerm) . '%';
        $idSearch = (int)$searchTerm;

        // ===== QUERY 1: FACULTY RESEARCHFILES (In-House Review / Symposium) =====
        $facultyQuery = "SELECT DISTINCT 
                            rf.id,
                            rf.title,
                            rf.author,
                            rf.coauthor,
                            rf.center,
                            rf.campus,
                            rf.category,
                            rf.paper_trail_no,
                            rf.event,
                            rf.event_id,
                            el.name as event_name,
                            rf.status,
                            rf.poster_submitted,
                            e.status as endorsement_status,
                            'faculty' as source_type
                        FROM researchfile rf
                        LEFT JOIN event_list el ON rf.event_id = el.id
                        LEFT JOIN endorsement e ON rf.endorsementid = e.id
                        WHERE rf.status = 'accepted'
                        AND rf.poster_submitted = 0
                        AND (
                            el.name LIKE '%In-House%' 
                            OR el.name LIKE '%Symposium%'
                            OR rf.event LIKE '%In-House%' 
                            OR rf.event LIKE '%Symposium%'
                        )
                        AND (
                            rf.title LIKE ? 
                            OR rf.author LIKE ? 
                            OR rf.paper_trail_no LIKE ?
                            OR rf.id = ?
                        )
                        ORDER BY rf.id DESC
                        LIMIT 50";

        $facultyStmt = $con->prepare($facultyQuery);
        if (!$facultyStmt) {
            throw new Exception("Faculty prepare failed: " . $con->error);
        }

        $facultyStmt->bind_param("sssi", $searchPattern, $searchPattern, $searchPattern, $idSearch);
        $facultyStmt->execute();
        $facultyResult = $facultyStmt->get_result();

        while ($row = $facultyResult->fetch_assoc()) {
            $paper = new stdClass();
            $paper->id = (int)$row['id'];
            $paper->title = $row['title'] ?? '';
            $paper->author = $row['author'] ?? '';
            $paper->coauthors = [];
            $paper->center = $row['center'] ?? '';
            $paper->campus = $row['campus'] ?? '';
            $paper->category = $row['category'] ?? '';
            $paper->paper_trail_no = $row['paper_trail_no'] ?? '';
            $paper->event = $row['event'] ?? '';
            $paper->event_id = $row['event_id'] ? (int)$row['event_id'] : null;
            $paper->event_name = $row['event_name'] ?? $row['event'] ?? '';
            $paper->status = $row['status'] ?? '';
            $paper->poster_submitted = (int)($row['poster_submitted'] ?? 0);
            $paper->source_type = 'faculty';

            // Parse coauthors
            if (!empty($row['coauthor'])) {
                $coauthors = json_decode($row['coauthor'], true);
                $paper->coauthors = is_array($coauthors) ? $coauthors : [];
            }

            $response->data[] = $paper;
        }
        $facultyStmt->close();

        // ===== QUERY 2: STUDENT RESEARCH PAPERS (Undergraduate / Graduate) =====
        $studentQuery = "SELECT 
                            srp.id,
                            srp.title,
                            srp.author,
                            srp.coauthor,
                            srp.category,
                            srp.campus,
                            srp.paper_type,
                            srp.event_id,
                            srp.event,
                            srp.status,
                            el.name as event_name,
                            'student' as source_type
                        FROM student_research_papers srp
                        LEFT JOIN event_list el ON srp.event_id = el.id
                        WHERE srp.status = 'accepted'
                        AND (
                            el.name LIKE '%Undergraduate%' 
                            OR el.name LIKE '%Graduate%'
                            OR srp.event LIKE '%Undergraduate%' 
                            OR srp.event LIKE '%Graduate%'
                        )
                        AND srp.id NOT IN (
                            SELECT research_id 
                            FROM poster_submissions 
                            WHERE event_id = el.id
                        )
                        AND (
                            srp.title LIKE ? 
                            OR srp.author LIKE ?
                            OR srp.id = ?
                        )
                        ORDER BY srp.id DESC
                        LIMIT 50";

        $studentStmt = $con->prepare($studentQuery);
        if (!$studentStmt) {
            throw new Exception("Student prepare failed: " . $con->error);
        }

        $studentStmt->bind_param("ssi", $searchPattern, $searchPattern, $idSearch);
        $studentStmt->execute();
        $studentResult = $studentStmt->get_result();

        while ($row = $studentResult->fetch_assoc()) {
            $paper = new stdClass();
            $paper->id = (int)$row['id'];
            $paper->title = $row['title'] ?? '';
            $paper->author = $row['author'] ?? '';
            $paper->coauthors = [];
            $paper->center = '';
            $paper->campus = $row['campus'] ?? '';
            $paper->category = $row['category'] ?? '';
            $paper->paper_trail_no = '';
            $paper->event = $row['event'] ?? '';
            $paper->event_id = $row['event_id'] ? (int)$row['event_id'] : null;
            $paper->event_name = $row['event_name'] ?? $row['event'] ?? '';
            $paper->status = $row['status'] ?? '';
            $paper->poster_submitted = 0;
            $paper->source_type = 'student';

            // Parse coauthors
            if (!empty($row['coauthor'])) {
                $coauthors = json_decode($row['coauthor'], true);
                $paper->coauthors = is_array($coauthors) ? $coauthors : [];
            }

            $response->data[] = $paper;
        }
        $studentStmt->close();

        $response->status = true;
        $response->message = count($response->data) . ' paper(s) found';

        $con->close();

    } catch (Exception $e) {
        error_log("searchAcceptedPapers error: " . $e->getMessage());
        $response->status = false;
        $response->message = $e->getMessage();
    }

    ob_clean();
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($response);
    exit();
}

// Submit Poster
if (isset($_POST['submitPoster'])) {
    while (ob_get_level()) ob_end_clean();
    ob_start();

    $response = new stdClass();
    $response->status = false;
    $response->message = '';
    $response->poster_id = null;
    $response->drive_file_id = null;

    try {
        if (!isset($_SESSION['userId']) || empty($_SESSION['userId'])) {
            throw new Exception("User not logged in");
        }

        $senderId = $_SESSION['userId'];
        $researchId = isset($_POST['research_id']) ? (int)$_POST['research_id'] : 0;
        $eventId = isset($_POST['event_id']) ? (int)$_POST['event_id'] : 0;
        $eventName = isset($_POST['event_name']) ? trim($_POST['event_name']) : '';
        $title = isset($_POST['title']) ? trim($_POST['title']) : '';
        $author = isset($_POST['author']) ? trim($_POST['author']) : '';
        $coAuthors = isset($_POST['coAuthors']) ? $_POST['coAuthors'] : '[]';
        $campus = isset($_POST['campus']) ? trim($_POST['campus']) : '';
        $center = isset($_POST['center']) ? trim($_POST['center']) : '';
        $category = isset($_POST['category']) ? trim($_POST['category']) : '';

        if ($researchId <= 0) {
            throw new Exception("Please select a valid research paper.");
        }

        if (!isset($_FILES['posterFile']) || $_FILES['posterFile']['error'] !== UPLOAD_ERR_OK) {
            throw new Exception("Poster file is required.");
        }

        $file = $_FILES['posterFile'];
        
        // Check file type properly
        $finfo = finfo_open(FILEINFO_MIME_TYPE);
        $mimeType = finfo_file($finfo, $file['tmp_name']);
        finfo_close($finfo);
        
        if ($mimeType !== 'application/pdf') {
            throw new Exception("Only PDF files are allowed.");
        }

        if ($file['size'] > 30 * 1024 * 1024) {
            throw new Exception("File size exceeds 30MB limit.");
        }

        $con = new mysqli($host, $username, $pass, $dbName);
        if ($con->connect_error) {
            throw new Exception("Database connection failed: " . $con->connect_error);
        }

        // Start transaction
        $con->begin_transaction();

        // ===== DETERMINE RESEARCH TYPE FROM EVENT =====
        // Check if this is a faculty paper (In-House or Symposium)
        $facultyCheckQuery = "SELECT id, paper_trail_no FROM researchfile 
                             WHERE id = ? AND (event LIKE '%In-House%' OR event LIKE '%Symposium%')";
        $facultyCheckStmt = $con->prepare($facultyCheckQuery);
        $facultyCheckStmt->bind_param("i", $researchId);
        $facultyCheckStmt->execute();
        $facultyCheckResult = $facultyCheckStmt->get_result();
        $isFaculty = $facultyCheckResult->num_rows > 0;
        $paperTrailNo = null;
        $researchType = null;
        
        if ($isFaculty) {
            $row = $facultyCheckResult->fetch_assoc();
            $paperTrailNo = $row['paper_trail_no'] ?? null;
            $researchType = 'faculty';
        }
        $facultyCheckStmt->close();

        // If not faculty, check if it's a student paper (Undergraduate or Graduate)
        if (!$isFaculty) {
            $studentCheckQuery = "SELECT id FROM student_research_papers 
                                 WHERE id = ? AND (event LIKE '%Undergraduate%' OR event LIKE '%Graduate%')";
            $studentCheckStmt = $con->prepare($studentCheckQuery);
            $studentCheckStmt->bind_param("i", $researchId);
            $studentCheckStmt->execute();
            $studentCheckResult = $studentCheckStmt->get_result();
            $isStudent = $studentCheckResult->num_rows > 0;
            $studentCheckStmt->close();
            
            if ($isStudent) {
                $researchType = 'student';
            } else {
                throw new Exception("Paper not found or not eligible for poster submission.");
            }
        }

        // ===== CHECK IF POSTER ALREADY EXISTS =====
        $checkQuery = "SELECT id FROM poster_submissions WHERE research_id = ? AND event_id = ?";
        $checkStmt = $con->prepare($checkQuery);
        $checkStmt->bind_param("ii", $researchId, $eventId);
        $checkStmt->execute();
        $checkResult = $checkStmt->get_result();

        if ($checkResult->num_rows > 0) {
            throw new Exception("A poster has already been submitted for this paper.");
        }
        $checkStmt->close();

        // ===== UPLOAD TO GOOGLE DRIVE =====
        if (!class_exists('GoogleDriveService')) {
            throw new Exception("GoogleDriveService class not found");
        }

        $drive = new GoogleDriveService();

        // Clean folder names
        $cleanEventName = cleanFolderNameForDrive($eventName);

        // Create folder structure: Event -> Posters
        $eventFolderId = $drive->findOrCreateFolder($cleanEventName, null);
        if (!$eventFolderId) throw new Exception("Failed to create event folder");

        // Create Posters folder inside Event folder
        $posterFolderId = $drive->findOrCreateFolder('Posters', $eventFolderId);
        if (!$posterFolderId) throw new Exception("Failed to create Posters folder");

        // Clean title for filename
        $cleanTitle = preg_replace('/[^\w\s\-]/', '', $title);
        $cleanTitle = preg_replace('/\s+/', '_', $cleanTitle);
        $cleanTitle = substr($cleanTitle, 0, 80);

        // Generate filename
        $extension = pathinfo($file['name'], PATHINFO_EXTENSION);
        $paperTrailPrefix = !empty($paperTrailNo) ? $paperTrailNo . ' - ' : '';
        $posterFileName = $paperTrailPrefix . 'Poster - ' . $cleanTitle . '.' . $extension;

        // Upload to Google Drive
        $uploadResult = $drive->uploadFile($file['tmp_name'], $posterFileName, $posterFolderId);
        if (!$uploadResult['success'] || empty($uploadResult['id'])) {
            throw new Exception("Failed to upload poster: " . ($uploadResult['error'] ?? 'Unknown error'));
        }

        $drive->makeFilePublic($uploadResult['id']);
        $fileId = $uploadResult['id'];
        $viewUrl = "https://drive.google.com/file/d/{$fileId}/preview";
        $downloadUrl = "https://drive.google.com/uc?id={$fileId}&export=download";

        // ===== SAVE TO POSTER_SUBMISSIONS TABLE =====
        // Using ONLY existing columns
        $insertQuery = "INSERT INTO poster_submissions (
            research_id,
            paper_trail_no, 
            sender_id, 
            event_id, 
            event_folder_id,
            poster_folder_id,
            poster_drive_file_id, 
            poster_drive_view_url, 
            poster_drive_download_url,
            poster_file_name,
            created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())";

        $insertStmt = $con->prepare($insertQuery);
        if (!$insertStmt) {
            throw new Exception("Prepare failed: " . $con->error);
        }

        $insertStmt->bind_param(
            'ssiissssss',
            $researchId,
            $paperTrailNo,
            $senderId,
            $eventId,
            $eventFolderId,
            $posterFolderId,
            $fileId,
            $viewUrl,
            $downloadUrl,
            $posterFileName
        );

        if (!$insertStmt->execute()) {
            throw new Exception("Failed to save poster: " . $insertStmt->error);
        }

        $posterId = $con->insert_id;
        $insertStmt->close();

        // ===== UPDATE SOURCE TABLE BASED ON TYPE =====
        if ($researchType === 'faculty') {
            // Update researchfile poster_submitted flag
            $updateFlagQuery = "UPDATE researchfile SET poster_submitted = 1 WHERE id = ?";
            $updateStmt = $con->prepare($updateFlagQuery);
            if ($updateStmt) {
                $updateStmt->bind_param("i", $researchId);
                if (!$updateStmt->execute()) {
                    error_log("Failed to update poster_submitted flag: " . $updateStmt->error);
                }
                $updateStmt->close();
            }
        } else {
            // Student papers - no poster_submitted flag, just log it
            $logQuery = "INSERT INTO {$auditSchema}document_log (user_id, doc_id, event_id, details, date)
                        VALUES (?, ?, ?, ?, NOW())";
            $logStmt = $con->prepare($logQuery);
            if ($logStmt) {
                $userName = $_SESSION['userName'] ?? $_SESSION['userFulname'] ?? 'Unknown User';
                $details = "User: $userName submitted a poster for student research ID: $researchId";
                $logStmt->bind_param("ssss", $senderId, $researchId, $eventId, $details);
                $logStmt->execute();
                $logStmt->close();
            }
        }

        // Commit transaction
        $con->commit();

        $response->status = true;
        $response->message = "Poster submitted successfully!";
        $response->poster_id = $posterId;
        $response->paper_trail_no = $paperTrailNo;
        $response->drive_file_id = $fileId;
        $response->drive_view_url = $viewUrl;
        $response->research_type = $researchType;

        $con->close();

    } catch (Exception $e) {
        // Rollback transaction on error
        if (isset($con) && $con) {
            $con->rollback();
        }
        error_log("submitPoster error: " . $e->getMessage());
        error_log("Stack trace: " . $e->getTraceAsString());
        $response->status = false;
        $response->message = $e->getMessage();
    }

    ob_clean();
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($response);
    exit();
}

// Helper function to upload poster to Paper Trail
function uploadPosterToPaperTrail($con, $tempFilePath, $fileName, $researchId, $paperTrailNo, $title, $author, $eventType)
{
    try {
        if (!file_exists($tempFilePath)) {
            return ['success' => false, 'error' => "Temporary file not found: $tempFilePath"];
        }

        if (!class_exists('GoogleDriveService')) {
            return ['success' => false, 'error' => "GoogleDriveService class not found"];
        }

        $drive = new GoogleDriveService();
        $year = date('Y');

        $authorParts = explode(' ', trim($author));
        $authorLastName = end($authorParts);
        $authorLastName = cleanFolderNameForDrive($authorLastName);

        $cleanTitle = preg_replace('/[^\w\s\-]/', '', $title);
        $cleanTitle = preg_replace('/\s+/', ' ', $cleanTitle);
        $cleanTitle = trim($cleanTitle);
        if (strlen($cleanTitle) > 80) {
            $cleanTitle = substr($cleanTitle, 0, 77) . '...';
        }
        $cleanTitle = cleanFolderNameForDrive($cleanTitle);

        // Paper Trail -> Symposium -> Year -> {paper_trail_no} - {title}
        $paperTrailRootId = $drive->findOrCreateFolder('Paper Trail', null);
        if (!$paperTrailRootId) {
            return ['success' => false, 'error' => "Failed to create Paper Trail root folder"];
        }

        $symposiumFolderId = $drive->findOrCreateFolder('Symposium', $paperTrailRootId);
        if (!$symposiumFolderId) {
            return ['success' => false, 'error' => "Failed to create Symposium folder"];
        }

        $yearFolderId = $drive->findOrCreateFolder($year, $symposiumFolderId);
        if (!$yearFolderId) {
            return ['success' => false, 'error' => "Failed to create Year folder: $year"];
        }

        // Create research folder: {paper_trail_no} - {title}
        $researchFolderName = '';
        if (!empty($paperTrailNo)) {
            $researchFolderName = $paperTrailNo . ' - ' . $cleanTitle;
        } else {
            $researchFolderName = $authorLastName . '_' . preg_replace('/[^a-zA-Z0-9]/', '_', substr($cleanTitle, 0, 30));
        }
        $researchFolderName = cleanFolderNameForDrive($researchFolderName);

        // Check if research folder already exists
        $researchFolderId = $drive->findOrCreateFolder($researchFolderName, $yearFolderId);
        if (!$researchFolderId) {
            return ['success' => false, 'error' => "Failed to create research folder: $researchFolderName"];
        }

        // Poster file name
        $posterFileName = 'Poster.pdf';

        $uploadResult = $drive->uploadFile($tempFilePath, $posterFileName, $researchFolderId);

        if (!$uploadResult['success'] || empty($uploadResult['id'])) {
            $errorMsg = $uploadResult['error'] ?? 'Unknown error';
            return ['success' => false, 'error' => $errorMsg];
        }

        $drive->makeFilePublic($uploadResult['id']);

        $fileId = $uploadResult['id'];
        $embedUrl = "https://drive.google.com/file/d/{$fileId}/preview";
        $downloadUrl = "https://drive.google.com/uc?id={$fileId}&export=download";

        return [
            'success' => true,
            'drive_file_id' => $fileId,
            'drive_view_url' => $embedUrl,
            'drive_download_url' => $downloadUrl,
            'paper_trail_root_id' => $paperTrailRootId,
            'sub_type_folder_id' => $symposiumFolderId,
            'year_folder_id' => $yearFolderId,
            'research_folder_id' => $researchFolderId,
            'research_folder_name' => $researchFolderName,
            'year' => $year,
            'submission_type' => 'Symposium',
            'file_name' => $posterFileName,
            'paper_trail_no' => $paperTrailNo,
            'author_last_name' => $authorLastName
        ];

    } catch (Exception $e) {
        error_log("Poster Paper Trail upload failed: " . $e->getMessage());
        return ['success' => false, 'error' => $e->getMessage()];
    }
}

// Get user's submitted posters
if (isset($_POST['getUserPosters'])) {
    while (ob_get_level()) ob_end_clean();
    ob_start();

    $response = new stdClass();
    $response->status = false;
    $response->message = '';
    $response->data = [];

    try {
        if (!isset($_SESSION['userId']) || empty($_SESSION['userId'])) {
            throw new Exception("User not logged in");
        }

        $userId = $_SESSION['userId'];
        $searchTerm = isset($_POST['search']) ? trim($_POST['search']) : '';
        $status = isset($_POST['status']) ? trim($_POST['status']) : '';

        $con = new mysqli($host, $username, $pass, $dbName);
        if ($con->connect_error) {
            throw new Exception("Database connection failed: " . $con->connect_error);
        }

        $query = "SELECT 
                    ps.*,
                    rf.title,
                    rf.author,
                    rf.coauthor,
                    rf.event,
                    rf.event_id,
                    rf.poster_submitted,
                    el.name as event_name
                  FROM poster_submissions ps
                  LEFT JOIN researchfile rf ON ps.research_id = rf.id
                  LEFT JOIN event_list el ON rf.event_id = el.id
                  WHERE ps.sender_id = ?";

        $params = [$userId];
        $types = "i";

        if (!empty($status)) {
            $query .= " AND ps.status = ?";
            $params[] = $status;
            $types .= "s";
        }

        if (!empty($searchTerm)) {
            $searchPattern = '%' . $con->real_escape_string($searchTerm) . '%';
            $query .= " AND (rf.title LIKE ? OR rf.author LIKE ? OR el.name LIKE ? OR ps.paper_trail_no LIKE ?)";
            $params[] = $searchPattern;
            $params[] = $searchPattern;
            $params[] = $searchPattern;
            $params[] = $searchPattern;
            $types .= "ssss";
        }

        $query .= " ORDER BY ps.created_at DESC";

        $stmt = $con->prepare($query);
        if (!$stmt) {
            throw new Exception("Prepare failed: " . $con->error);
        }

        $stmt->bind_param($types, ...$params);
        $stmt->execute();
        $result = $stmt->get_result();

        while ($row = $result->fetch_assoc()) {
            $poster = new stdClass();
            $poster->id = (int)$row['id'];
            $poster->research_id = (int)$row['research_id'];
            $poster->paper_trail_no = $row['paper_trail_no'] ?? '';
            $poster->title = $row['title'] ?? '';
            $poster->author = $row['author'] ?? '';
            $poster->event_name = $row['event_name'] ?? $row['event'] ?? '';
            $poster->status = $row['status'] ?? 'pending';
            $poster->poster_file_name = $row['poster_file_name'] ?? '';
            $poster->poster_drive_view_url = $row['poster_drive_view_url'] ?? '';
            $poster->poster_drive_download_url = $row['poster_drive_download_url'] ?? '';
            $poster->poster_submitted = (int)($row['poster_submitted'] ?? 0);
            $poster->created_at = $row['created_at'] ?? null;
            $poster->updated_at = $row['updated_at'] ?? null;
            
            $response->data[] = $poster;
        }

        $response->status = true;
        $response->message = count($response->data) . ' poster(s) found';

        $stmt->close();
        $con->close();

    } catch (Exception $e) {
        error_log("getUserPosters error: " . $e->getMessage());
        $response->status = false;
        $response->message = $e->getMessage();
    }

    ob_clean();
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($response);
    exit();
}

if (isset($_POST['updatePoster'])) {
    while (ob_get_level()) ob_end_clean();
    ob_start();

    $response = new stdClass();
    $response->status = false;
    $response->message = '';

    try {
        if (!isset($_SESSION['userId']) || empty($_SESSION['userId'])) {
            throw new Exception("User not logged in");
        }

        $senderId = $_SESSION['userId'];
        $posterId = isset($_POST['poster_id']) ? (int)$_POST['poster_id'] : 0;
        $researchId = isset($_POST['research_id']) ? (int)$_POST['research_id'] : 0;

        if ($posterId <= 0) {
            throw new Exception("Invalid poster ID");
        }

        if (!isset($_FILES['posterFile']) || $_FILES['posterFile']['error'] !== UPLOAD_ERR_OK) {
            throw new Exception("Poster file is required.");
        }

        $file = $_FILES['posterFile'];
        if ($file['type'] !== 'application/pdf' && !str_ends_with($file['name'], '.pdf')) {
            throw new Exception("Only PDF files are allowed.");
        }

        if ($file['size'] > 40 * 1024 * 1024) {
            throw new Exception("File size exceeds 40MB limit.");
        }

        $con = new mysqli($host, $username, $pass, $dbName);
        if ($con->connect_error) {
            throw new Exception("Database connection failed: " . $con->connect_error);
        }

        // Get existing poster record with research file title
        $getQuery = "SELECT ps.*, rf.title as research_title 
                     FROM poster_submissions ps
                     LEFT JOIN researchfile rf ON ps.research_id = rf.id
                     WHERE ps.id = ? AND ps.sender_id = ?";
        $getStmt = $con->prepare($getQuery);
        $getStmt->bind_param("ii", $posterId, $senderId);
        $getStmt->execute();
        $getResult = $getStmt->get_result();
        $poster = $getResult->fetch_assoc();

        if (!$poster) {
            throw new Exception("Poster not found or you don't have permission to edit it.");
        }
        $getStmt->close();

        // Initialize Google Drive service
        if (!class_exists('GoogleDriveService')) {
            throw new Exception("GoogleDriveService class not found");
        }

        $drive = new GoogleDriveService();

        // ===== DELETE OLD FILE FROM GOOGLE DRIVE (Move to Trash) =====
        $oldFileId = $poster['poster_drive_file_id'];
        if (!empty($oldFileId)) {
            try {
                error_log("Attempting to move old poster file to trash: " . $oldFileId);
                $result = $drive->trashFile($oldFileId);
                if ($result) {
                    error_log("Old poster file successfully moved to trash: " . $oldFileId);
                } else {
                    error_log("Failed to move old poster file to trash: " . $oldFileId);
                }
            } catch (Exception $e) {
                error_log("Exception while trashing old poster file: " . $e->getMessage());
                // Continue with upload even if trash fails
            }
        }

        // ===== UPLOAD NEW FILE WITH RESEARCH TITLE =====
        // Use the research title from the database
        $researchTitle = $poster['research_title'] ?? 'Poster';
        $cleanTitle = preg_replace('/[^\w\s\-]/', '', $researchTitle);
        $cleanTitle = preg_replace('/\s+/', '_', $cleanTitle);
        $cleanTitle = substr($cleanTitle, 0, 80);

        $extension = pathinfo($file['name'], PATHINFO_EXTENSION);
        $paperTrailPrefix = !empty($poster['paper_trail_no']) ? $poster['paper_trail_no'] . ' - ' : '';
        $posterFileName = $paperTrailPrefix . 'Poster - ' . $cleanTitle . '.' . $extension;

        error_log("Uploading new poster file: " . $posterFileName . " to folder: " . $poster['poster_folder_id']);

        $uploadResult = $drive->uploadFile($file['tmp_name'], $posterFileName, $poster['poster_folder_id']);
        if (!$uploadResult['success'] || empty($uploadResult['id'])) {
            throw new Exception("Failed to upload new poster: " . ($uploadResult['error'] ?? 'Unknown error'));
        }

        $drive->makeFilePublic($uploadResult['id']);
        $fileId = $uploadResult['id'];
        $viewUrl = "https://drive.google.com/file/d/{$fileId}/preview";
        $downloadUrl = "https://drive.google.com/uc?id={$fileId}&export=download";

        // ===== UPDATE DATABASE =====
        $updateQuery = "UPDATE poster_submissions SET 
            poster_drive_file_id = ?,
            poster_drive_view_url = ?,
            poster_drive_download_url = ?,
            poster_file_name = ?,
            status = 'pending',
            updated_at = NOW()
            WHERE id = ? AND sender_id = ?";

        $updateStmt = $con->prepare($updateQuery);
        if (!$updateStmt) {
            throw new Exception("Prepare failed: " . $con->error);
        }

        $updateStmt->bind_param(
            'ssssii',
            $fileId,
            $viewUrl,
            $downloadUrl,
            $posterFileName,
            $posterId,
            $senderId
        );

        if (!$updateStmt->execute()) {
            throw new Exception("Failed to update poster: " . $updateStmt->error);
        }
        $updateStmt->close();

        $response->status = true;
        $response->message = "Poster updated successfully! Old file moved to trash.";
        $response->new_file_id = $fileId;
        $response->old_file_id = $oldFileId;
        $con->close();

    } catch (Exception $e) {
        error_log("updatePoster error: " . $e->getMessage());
        $response->status = false;
        $response->message = $e->getMessage();
    }

    ob_clean();
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($response);
    exit();
}
// Delete Poster
if (isset($_POST['deletePoster'])) {
    while (ob_get_level()) ob_end_clean();
    ob_start();

    $response = new stdClass();
    $response->status = false;
    $response->message = '';

    try {
        if (!isset($_SESSION['userId']) || empty($_SESSION['userId'])) {
            throw new Exception("User not logged in");
        }

        $senderId = $_SESSION['userId'];
        $posterId = isset($_POST['poster_id']) ? (int)$_POST['poster_id'] : 0;
        $researchId = isset($_POST['research_id']) ? (int)$_POST['research_id'] : 0;

        if ($posterId <= 0) {
            throw new Exception("Invalid poster ID");
        }

        $con = new mysqli($host, $username, $pass, $dbName);
        if ($con->connect_error) {
            throw new Exception("Database connection failed: " . $con->connect_error);
        }

        // Start transaction
        $con->begin_transaction();

        // Get existing poster record
        $getQuery = "SELECT * FROM poster_submissions WHERE id = ? AND sender_id = ?";
        $getStmt = $con->prepare($getQuery);
        $getStmt->bind_param("ii", $posterId, $senderId);
        $getStmt->execute();
        $getResult = $getStmt->get_result();
        $poster = $getResult->fetch_assoc();

        if (!$poster) {
            throw new Exception("Poster not found or you don't have permission to delete it.");
        }
        $getStmt->close();

        // Initialize Google Drive service
        if (!class_exists('GoogleDriveService')) {
            throw new Exception("GoogleDriveService class not found");
        }

        $drive = new GoogleDriveService();

        // ===== DELETE FILE FROM GOOGLE DRIVE (Move to Trash) =====
        $oldFileId = $poster['poster_drive_file_id'];
        if (!empty($oldFileId)) {
            try {
                error_log("Attempting to move poster file to trash during delete: " . $oldFileId);
                $result = $drive->trashFile($oldFileId);
                if ($result) {
                    error_log("Poster file successfully moved to trash: " . $oldFileId);
                } else {
                    error_log("Failed to move poster file to trash: " . $oldFileId);
                }
            } catch (Exception $e) {
                error_log("Exception while trashing poster file: " . $e->getMessage());
                // Continue with database deletion even if trash fails
            }
        }

        // ===== DELETE FROM DATABASE =====
        $deleteQuery = "DELETE FROM poster_submissions WHERE id = ? AND sender_id = ?";
        $deleteStmt = $con->prepare($deleteQuery);
        $deleteStmt->bind_param("ii", $posterId, $senderId);

        if (!$deleteStmt->execute()) {
            throw new Exception("Failed to delete poster: " . $deleteStmt->error);
        }
        $deleteStmt->close();

        // ===== RESET POSTER_SUBMITTED FLAG IN RESEARCHFILE =====
        $resetQuery = "UPDATE researchfile SET poster_submitted = 0 WHERE id = ?";
        $resetStmt = $con->prepare($resetQuery);
        $resetStmt->bind_param("i", $researchId);
        if (!$resetStmt->execute()) {
            throw new Exception("Failed to reset poster_submitted flag: " . $resetStmt->error);
        }
        $resetStmt->close();

        // Commit transaction
        $con->commit();

        $response->status = true;
        $response->message = "Poster deleted successfully! File moved to trash.";
        $con->close();

    } catch (Exception $e) {
        // Rollback transaction on error
        if (isset($con) && $con) {
            $con->rollback();
        }
        error_log("deletePoster error: " . $e->getMessage());
        $response->status = false;
        $response->message = $e->getMessage();
    }

    ob_clean();
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($response);
    exit();
}