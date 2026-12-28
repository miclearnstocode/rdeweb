<?php
if (session_status() !== PHP_SESSION_ACTIVE) session_start();
header('Content-Type: application/json; charset=utf-8');

$respond = static function (bool $status, string $message, string $redirect = ''): void {
    echo json_encode(['status' => $status, 'message' => $message, 'redirect' => $redirect]);
    exit();
};

$pending = $_SESSION['google_signup_pending'] ?? null;
if (!is_array($pending) || empty($pending['email']) || !str_ends_with(strtolower($pending['email']), '@capsu.edu.ph')) {
    $respond(false, 'Your Google sign-in session expired. Start again with Google.');
}
if (($_POST['googleSignup'] ?? '') === 'profile') {
    $firstName = trim((string)($pending['firstName'] ?? ''));
    $lastName = trim((string)($pending['lastName'] ?? ''));
    $fullName = trim((string)($pending['fullName'] ?? trim($firstName . ' ' . $lastName)));
    echo json_encode([
        'status' => true,
        'email' => (string)$pending['email'],
        'firstName' => $firstName,
        'lastName' => $lastName,
        'fullName' => $fullName,
        'picture' => (string)($pending['picture'] ?? '')
    ]);
    exit();
}
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST' || ($_POST['googleSignup'] ?? '') !== 'complete') {
    $respond(false, 'Invalid account setup request.');
}

$firstName = trim((string)($_POST['firstName'] ?? ($pending['firstName'] ?? '')));
$lastName = trim((string)($_POST['lastName'] ?? ($pending['lastName'] ?? '')));
$fullName = trim($firstName . ' ' . $lastName);
$email = strtolower(trim((string)$pending['email']));
$username = trim((string)($_POST['username'] ?? ''));
$role = (string)($_POST['role'] ?? '');
$campus = trim((string)($_POST['campus'] ?? ''));
$center = trim((string)($_POST['center'] ?? ''));
$campuses = ['Roxas City Main', 'Pilar', 'Pontevedra', 'Mambusao', 'Burias', 'Sigma', 'Sapian', 'Tapaz', 'Dumarao', 'Dayao'];
$centers = ['CSRDC', 'LRDC', 'FRDC', 'FITRDC', 'SSRDC', 'MATEC', 'Coco RDC'];

if ($firstName === '' || $lastName === '' || strlen($fullName) > 200) $respond(false, 'Enter your first and last name.');
if (!preg_match('/^[A-Za-z0-9._-]{3,40}$/', $username)) {
    $respond(false, 'Choose a username with 3–40 letters, numbers, dots, underscores, or hyphens.');
}
if (!in_array($role, ['research_chair', 'center_director', 'extension_chair'], true)) {
    $respond(false, 'Choose an account role.');
}
if ($role === 'research_chair' && !in_array($campus, $campuses, true)) {
    $respond(false, 'Choose a valid campus.');
}
if ($role === 'center_director' && !in_array($center, $centers, true)) {
    $respond(false, 'Choose a valid research center.');
}
if ($role === 'extension_chair' && !in_array($campus, $campuses, true)) {
    $respond(false, 'Choose a valid extension campus.');
}

try {
    require_once __DIR__ . '/db.php';
    $db = $conn;
    $db->begin_transaction();
    if (!$db->query("SELECT GET_LOCK('rde_google_signup_id', 10) AS acquired")->fetch_assoc()['acquired']) {
        throw new RuntimeException('Could not reserve an account ID. Try again.');
    }
    $emailCheck = $db->prepare('SELECT id FROM account_detail WHERE LOWER(email) = ? LIMIT 1');
    $emailCheck->bind_param('s', $email);
    $emailCheck->execute();
    $emailCheck->store_result();
    if ($emailCheck->num_rows > 0) {
        $emailCheck->close();
        throw new RuntimeException('An account for this Google email already exists. Sign in instead.');
    }
    $emailCheck->close();

    $usernameCheck = $db->prepare('SELECT id FROM capsu_user WHERE username = ? LIMIT 1');
    $usernameCheck->bind_param('s', $username);
    $usernameCheck->execute();
    $usernameCheck->store_result();
    if ($usernameCheck->num_rows > 0) {
        $usernameCheck->close();
        throw new RuntimeException('That username is already in use. Choose another one.');
    }
    $usernameCheck->close();

    $idRow = $db->query('SELECT COALESCE(MAX(id), 0) + 1 AS next_id FROM account_detail')->fetch_assoc();
    $id = (int)$idRow['next_id'];
    if ($role === 'research_chair') {
        $center = $campus;
        $userType = $campus . ' Research Chair';
        $storedCampus = $campus;
    } elseif ($role === 'extension_chair') {
        $center = 'Extension';
        $userType = $campus . ' Extension Chair';
        $storedCampus = $campus;
    } else {
        $userType = $center . ' Center Director';
        $storedCampus = null;
    }

    $insertAccount = $db->prepare('INSERT INTO account_detail (id, fullName, center, campus, email, usertype, date) VALUES (?, ?, ?, ?, ?, ?, NOW())');
    $insertAccount->bind_param('isssss', $id, $fullName, $center, $storedCampus, $email, $userType);
    $insertAccount->execute();
    $insertAccount->close();

    $randomPasswordHash = password_hash(bin2hex(random_bytes(32)), PASSWORD_DEFAULT);
    $insertUser = $db->prepare('INSERT INTO capsu_user (id, username, password) VALUES (?, ?, ?)');
    $insertUser->bind_param('iss', $id, $username, $randomPasswordHash);
    $insertUser->execute();
    $insertUser->close();
    $db->commit();
    $db->query("SELECT RELEASE_LOCK('rde_google_signup_id')");
} catch (Throwable $error) {
    if (isset($db) && $db instanceof mysqli) {
        try { $db->rollback(); $db->query("SELECT RELEASE_LOCK('rde_google_signup_id')"); } catch (Throwable $ignored) {}
    }
    error_log('Google signup failed: ' . $error->getMessage());
    $respond(false, $error instanceof RuntimeException ? $error->getMessage() : 'Account setup failed. Check the database connection and try again.');
}

session_regenerate_id(true);
unset($_SESSION['google_signup_pending']);
$isExtension = $role === 'extension_chair';
$isChair = $role === 'research_chair' || $role === 'center_director';
$redirect = $isExtension ? '/extension-chair' : '/user/research/submittedDocs/submittedFiles';
$_SESSION['login'] = true;
$_SESSION['userId'] = $id;
$_SESSION['userName'] = $username;
$_SESSION['userFulname'] = $fullName;
$_SESSION['userEmail'] = $email;
$_SESSION['userCenter'] = $center;
$_SESSION['userDesignation'] = $userType;
$_SESSION['userType'] = $isExtension ? 'EXTENSION' : 'CAPSUUSERS';
if ($isExtension) $_SESSION['isExtensionChair'] = true;
if ($isChair) $_SESSION['isResearchChair'] = true;
$signature = json_encode((object)['url' => null, 'scale' => null]);
$_SESSION['userEsign'] = $signature;
$_SESSION['isLog'] = serialize(new Auth(true, $_SESSION['userType'], $username, $center, $id, $userType, $email, $fullName, $signature));
$respond(true, 'Account created successfully.', $redirect);
