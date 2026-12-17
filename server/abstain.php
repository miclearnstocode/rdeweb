<?php

include('db.php');

/** @var TYPE_NAME $username */
/** @var TYPE_NAME $host */
/** @var TYPE_NAME $pass */
/** @var TYPE_NAME $dbName */

// Helper function to determine if event is student or faculty
function isStudentEvent($eventName) {
    if (!empty($eventName)) {
        $lowerEventName = strtolower($eventName);
        if (strpos($lowerEventName, 'undergraduate') !== false || 
            strpos($lowerEventName, 'graduate') !== false ||
            strpos($lowerEventName, 'student') !== false) {
            return true;
        }
    }
    return false;
}

// Helper function to clean docId
function cleanDocId($docId) {
    if (strpos($docId, '?') !== false) {
        $docId = explode('?', $docId)[0];
    }
    if (strpos($docId, '&') !== false) {
        $docId = explode('&', $docId)[0];
    }
    return (int)preg_replace('/[^0-9]/', '', $docId);
}

if(isset($_POST['checkAbstain'])){
    $response = new stdClass();
    $response->status = false;
    $response->message = '';
    
    $docId = $_POST['docId'] ?? '';
    $docId = cleanDocId($docId);
    
    if(empty($docId)) {
        echo json_encode($response);
        exit();
    }
    
    if($con = new mysqli($host, $username, $pass, $dbName)){
        $query = "SELECT EXISTS(SELECT * FROM abstain WHERE abstain.eval_id = ? AND abstain.doc_id = ?) as Total";
        $statement = $con->prepare($query);
        $evalId = $_SESSION['userId'] ?? 0;
        $statement->bind_param("ii", $evalId, $docId);
        $statement->execute();
        $result = $statement->get_result();
        while ($row = $result->fetch_assoc()){
            $response->status = $row['Total'];
        }
        $statement->close();
        $con->close();
    }
    echo json_encode($response);
    exit();
}

if(isset($_POST['UpdateAbstain'])){
    $response = new stdClass();
    $response->status = false;
    $response->message = '';
    
    $docId = $_POST['docId'] ?? '';
    $eventId = $_POST['eventId'] ?? null;
    $reason = $_POST['reason'] ?? '';
    $docId = cleanDocId($docId);
    
    if(empty($docId)) {
        $response->message = 'Invalid document ID';
        echo json_encode($response);
        exit();
    }
    
    if($con = new mysqli($host, $username, $pass, $dbName)){
        $evalId = $_SESSION['userId'] ?? 0;
        
        // Determine if this is a student or faculty event
        $isStudent = false;
        $eventName = null;
        $sourceTable = 'researchfile';
        
        // If eventId is provided, get the event name
        if (!empty($eventId)) {
            $eventQuery = "SELECT name FROM event_list WHERE id = ? LIMIT 1";
            $eventStmt = $con->prepare($eventQuery);
            if ($eventStmt) {
                $eventStmt->bind_param("i", $eventId);
                $eventStmt->execute();
                $eventResult = $eventStmt->get_result();
                if ($row = $eventResult->fetch_assoc()) {
                    $eventName = $row['name'];
                    $isStudent = isStudentEvent($eventName);
                    $sourceTable = $isStudent ? 'student_research_papers' : 'researchfile';
                }
                $eventStmt->close();
            }
        }
        
        // If no eventId or not found, try to determine from the document
        if (!$eventName) {
            // Check student_research_papers first
            $studentCheck = "SELECT event, event_id FROM student_research_papers WHERE id = ? LIMIT 1";
            $studentStmt = $con->prepare($studentCheck);
            if ($studentStmt) {
                $studentStmt->bind_param("i", $docId);
                $studentStmt->execute();
                $studentResult = $studentStmt->get_result();
                if ($row = $studentResult->fetch_assoc()) {
                    $eventName = $row['event'];
                    $eventId = $row['event_id'];
                    $isStudent = isStudentEvent($eventName);
                    $sourceTable = 'student_research_papers';
                }
                $studentStmt->close();
            }
        }
        
        // If not found in student, check researchfile
        if (!$eventName) {
            $facultyCheck = "SELECT event, event_id FROM researchfile WHERE id = ? LIMIT 1";
            $facultyStmt = $con->prepare($facultyCheck);
            if ($facultyStmt) {
                $facultyStmt->bind_param("i", $docId);
                $facultyStmt->execute();
                $facultyResult = $facultyStmt->get_result();
                if ($row = $facultyResult->fetch_assoc()) {
                    $eventName = $row['event'];
                    $eventId = $row['event_id'];
                    $isStudent = isStudentEvent($eventName);
                    $sourceTable = 'researchfile';
                }
                $facultyStmt->close();
            }
        }
        
        error_log("Abstain - docId: $docId, isStudent: " . ($isStudent ? 'true' : 'false') . ", sourceTable: $sourceTable, eventName: $eventName");
        
        // Insert abstain record
        $query = "INSERT INTO abstain (abstain.eval_id, abstain.doc_id, abstain.reason) VALUES (?, ?, ?)";
        $statement = $con->prepare($query);
        $statement->bind_param("iis", $evalId, $docId, $reason);
        $status = $statement->execute();
        
        if($status){
            $response->status = true;
            $response->message = 'Abstain status updated successfully';
        } else {
            $response->message = $statement->error;
        }
        $statement->close();
        $con->close();
    } else {
        $response->message = $con->error;
    }
    echo json_encode($response);
    exit();
}

if(isset($_POST['removeAbstain'])){
    $response = new stdClass();
    $response->status = false;
    $response->message = '';
    
    $docId = $_POST['docId'] ?? '';
    $docId = cleanDocId($docId);
    
    if(empty($docId)) {
        $response->message = 'Invalid document ID';
        echo json_encode($response);
        exit();
    }
    
    if($con = new mysqli($host, $username, $pass, $dbName)){
        $evalId = $_SESSION['userId'] ?? 0;
        
        $query = "DELETE FROM abstain WHERE abstain.doc_id = ? AND abstain.eval_id = ?";
        $statement = $con->prepare($query);
        $statement->bind_param("ii", $docId, $evalId);
        $status = $statement->execute();
        
        if($status){
            $response->status = true;
            $response->message = 'Abstain removed successfully';
        } else {
            $response->message = $statement->error;
        }
        $statement->close();
        $con->close();
    } else {
        $response->message = $con->error;
    }
    echo json_encode($response);
    exit();
}