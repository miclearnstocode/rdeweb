<?php
if (session_status() !== PHP_SESSION_ACTIVE) session_start();

function googleAuthFail(string $message, string $code = 'error'): void
{
    $_SESSION['google_auth_error'] = $message;
    $origin = $_SESSION['google_oauth_origin'] ?? '/account/Signup';
    unset($_SESSION['google_oauth_origin']);
    if (!in_array($origin, ['/login', '/account/Signup'], true)) {
        $origin = '/account/Signup';
    }
    header('Location: ' . $origin . '?google=' . rawurlencode($code));
    exit();
}

$localOAuthConfig = [];
$localEnvFile = dirname(__DIR__) . '/.env';
if (is_file($localEnvFile) && is_readable($localEnvFile)) {
    foreach (file($localEnvFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
        if (preg_match('/^\s*(RDE_GOOGLE_CLIENT_ID|RDE_GOOGLE_CLIENT_SECRET)\s*=\s*(.*)\s*$/', $line, $matches)) {
            $localOAuthConfig[$matches[1]] = trim($matches[2], " \t\"'");
        }
    }
}
$credentialFile = __DIR__ . '/login_sec.json';
$credentialData = is_file($credentialFile) && is_readable($credentialFile)
    ? json_decode((string)file_get_contents($credentialFile), true)
    : null;
$oauthCredentials = is_array($credentialData) ? ($credentialData['web'] ?? $credentialData['installed'] ?? []) : [];
$clientId = getenv('RDE_GOOGLE_CLIENT_ID') ?: ($localOAuthConfig['RDE_GOOGLE_CLIENT_ID'] ?? ($oauthCredentials['client_id'] ?? ''));
$clientSecret = getenv('RDE_GOOGLE_CLIENT_SECRET') ?: ($localOAuthConfig['RDE_GOOGLE_CLIENT_SECRET'] ?? ($oauthCredentials['client_secret'] ?? ''));
$redirectUri = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off' ? 'https' : 'http')
    . '://' . ($_SERVER['HTTP_HOST'] ?? '127.0.0.1:8000') . '/auth/google/callback';

if ($clientId === '' || $clientSecret === '') {
    googleAuthFail('Google sign-in is not configured yet. Add the Google web client ID and secret to the local .env file.', 'config');
}

$requestPath = parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH);
if ($requestPath === '/auth/google/start') {
    $mode = $_GET['mode'] ?? '';
    $_SESSION['google_oauth_origin'] = $mode === 'login' ? '/login' : '/account/Signup';
    $_SESSION['google_oauth_state'] = bin2hex(random_bytes(32));
    $params = [
        'client_id' => $clientId,
        'redirect_uri' => $redirectUri,
        'response_type' => 'code',
        'scope' => 'openid email profile',
        'state' => $_SESSION['google_oauth_state'],
        'prompt' => 'select_account'
    ];
    header('Location: https://accounts.google.com/o/oauth2/v2/auth?' . http_build_query($params));
    exit();
}

if ($requestPath !== '/auth/google/callback') {
    http_response_code(404);
    exit('Not found');
}

$state = $_GET['state'] ?? '';
$expectedState = $_SESSION['google_oauth_state'] ?? '';
unset($_SESSION['google_oauth_state']);
if ($state === '' || $expectedState === '' || !hash_equals($expectedState, $state)) {
    googleAuthFail('Google sign-in expired. Please try again.');
}
if (!empty($_GET['error'])) googleAuthFail('Google sign-in was cancelled or denied.');
$code = $_GET['code'] ?? '';
if ($code === '' || !function_exists('curl_init')) {
    googleAuthFail('Google sign-in could not be completed on this server.');
}

$googleRequest = static function (string $url, array $fields = [], string $bearer = ''): ?array {
    $curl = curl_init($url);
    curl_setopt_array($curl, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 15,
        CURLOPT_POST => $bearer === '',
        CURLOPT_HTTPHEADER => $bearer !== '' ? ['Authorization: Bearer ' . $bearer] : [],
        CURLOPT_POSTFIELDS => $bearer === '' ? http_build_query($fields) : null
    ]);
    $body = curl_exec($curl);
    $status = curl_getinfo($curl, CURLINFO_HTTP_CODE);
    curl_close($curl);
    if (!is_string($body) || $status < 200 || $status >= 300) return null;
    $data = json_decode($body, true);
    return is_array($data) ? $data : null;
};

$tokens = $googleRequest('https://oauth2.googleapis.com/token', [
    'code' => $code,
    'client_id' => $clientId,
    'client_secret' => $clientSecret,
    'redirect_uri' => $redirectUri,
    'grant_type' => 'authorization_code'
]);
$accessToken = $tokens['access_token'] ?? '';
if ($accessToken === '') googleAuthFail('Google did not return an access token.');

$profile = $googleRequest('https://openidconnect.googleapis.com/v1/userinfo', [], $accessToken);
$email = strtolower(trim((string)($profile['email'] ?? '')));
if (empty($profile['email_verified']) || !str_ends_with($email, '@capsu.edu.ph')) {
    googleAuthFail('Use a verified @capsu.edu.ph Google account to continue.');
}

// Some Google Workspace profiles omit name fields from userinfo. Use the
// matching ID token claims as a fallback for display names only.
$tokenClaims = [];
$idToken = (string)($tokens['id_token'] ?? '');
$tokenParts = explode('.', $idToken);
if (count($tokenParts) === 3) {
    $payload = strtr($tokenParts[1], '-_', '+/');
    $payload .= str_repeat('=', (4 - strlen($payload) % 4) % 4);
    $decodedClaims = json_decode((string)base64_decode($payload, true), true);
    if (is_array($decodedClaims)
        && ($decodedClaims['aud'] ?? '') === $clientId
        && in_array(($decodedClaims['iss'] ?? ''), ['accounts.google.com', 'https://accounts.google.com'], true)
        && (int)($decodedClaims['exp'] ?? 0) > time()
        && ($decodedClaims['sub'] ?? '') !== ''
        && ($decodedClaims['sub'] ?? '') === ($profile['sub'] ?? null)) {
        $tokenClaims = $decodedClaims;
    }
}

try {
    require_once __DIR__ . '/db.php';
    $db = $conn;
} catch (Throwable $error) {
    error_log('Google auth database connection failed: ' . $error->getMessage());
    googleAuthFail('Could not connect to the account database. Check the local database settings.');
}
$sql = "SELECT ad.id, cu.username, ad.fullName, ad.center, ad.campus, ad.email, ad.usertype,
               s.signature_url, s.scale
        FROM account_detail ad
        INNER JOIN capsu_user cu ON cu.id = ad.id
        LEFT JOIN signature s ON s.user_id = ad.id
        WHERE LOWER(ad.email) = ?
        LIMIT 1";
try {
    $stmt = $db->prepare($sql);
    if (!$stmt) googleAuthFail('Could not look up the RDE account.');
    $stmt->bind_param('s', $email);
    $stmt->execute();
    $result = $stmt->get_result();
    $user = $result ? $result->fetch_assoc() : null;
    $stmt->close();
} catch (Throwable $error) {
    error_log('Google auth account lookup failed: ' . $error->getMessage());
    googleAuthFail('Could not look up the RDE account.');
}
if (!$user) {
    // Also check RDE Staff accounts by email before starting new-account signup
    try {
        $staffStmt = $db->prepare("SELECT id, username, email FROM rdestaff WHERE LOWER(email) = ? LIMIT 1");
        if ($staffStmt) {
            $staffStmt->bind_param('s', $email);
            $staffStmt->execute();
            $staffRes = $staffStmt->get_result();
            $staffUser = $staffRes ? $staffRes->fetch_assoc() : null;
            $staffStmt->close();
            if ($staffUser) {
                session_regenerate_id(true);
                unset($_SESSION['google_oauth_origin']);
                $_SESSION['login'] = true;
                $_SESSION['userId'] = (int)$staffUser['id'];
                $_SESSION['userName'] = $staffUser['username'];
                $_SESSION['userFulname'] = $staffUser['username'];
                $_SESSION['userType'] = 'RDEOFFICE';
                $_SESSION['userOffice'] = 'RDE OFFICE';
                $_SESSION['userEmail'] = $staffUser['email'];
                $_SESSION['userDesignation'] = 'RDE Staff';
                header('Location: /rdeOffice/dashboard');
                exit();
            }
        }
    } catch (Throwable $ignored) {}

    $firstName = trim((string)($profile['given_name'] ?? ''));
    if ($firstName === '') {
        $firstName = trim((string)($tokenClaims['given_name'] ?? ''));
    }
    $lastName = trim((string)($profile['family_name'] ?? ''));
    if ($lastName === '') {
        $lastName = trim((string)($tokenClaims['family_name'] ?? ''));
    }
    $displayName = trim((string)($profile['name'] ?? ''));
    if ($displayName === '') {
        $displayName = trim((string)($tokenClaims['name'] ?? ''));
    }
    if ($firstName === '' || $lastName === '') {
        $nameParts = preg_split('/\s+/', $displayName, 2);
        if ($firstName === '') $firstName = $nameParts[0] ?? '';
        if ($lastName === '') $lastName = $nameParts[1] ?? '';
    }
    $picture = trim((string)($profile['picture'] ?? ''));
    if ($picture === '') {
        $picture = trim((string)($tokenClaims['picture'] ?? ''));
    }

    $_SESSION['google_signup_pending'] = [
        'email' => $email,
        'firstName' => $firstName,
        'lastName' => $lastName,
        'fullName' => trim($firstName . ' ' . $lastName) ?: $displayName,
        'picture' => $picture,
        'googleId' => (string)($profile['sub'] ?? '')
    ];
    header('Location: /account/Signup?google=complete');
    exit();
}

session_regenerate_id(true);
unset($_SESSION['google_oauth_origin']);
$userType = (string)$user['usertype'];
$redirect = '/user/research/submittedDocs/submittedFiles';
if (stripos($userType, 'Extension Chair') !== false) {
    $_SESSION['isExtensionChair'] = true;
    $_SESSION['userType'] = 'EXTENSION';
    $_SESSION['userCampus'] = $user['campus'] ?? $user['center'];
    $redirect = '/extension-chair';
} elseif (stripos($userType, 'Research Chair') !== false || stripos($userType, 'Center Director') !== false) {
    $_SESSION['isResearchChair'] = true;
    $_SESSION['userType'] = 'CAPSUUSERS';
    $_SESSION['userCampus'] = $user['campus'] ?? $user['center'];
} else {
    $_SESSION['userType'] = 'CAPSUUSERS';
}
$signature = (object)[
    'url' => $user['signature_url'] ?? null,
    'scale' => $user['scale'] ?? null
];
$_SESSION['login'] = true;
$_SESSION['userId'] = (int)$user['id'];
$_SESSION['userName'] = $user['username'];
$_SESSION['userFulname'] = $user['fullName'];
$_SESSION['userEsign'] = json_encode($signature);
$_SESSION['userCenter'] = $user['center'];
$_SESSION['userEmail'] = $user['email'];
$_SESSION['userDesignation'] = $userType;
$_SESSION['isLog'] = serialize(new Auth(true, $_SESSION['userType'], $user['username'], $user['center'], (int)$user['id'], $userType, $user['email'], $user['fullName'], json_encode($signature)));
header('Location: ' . $redirect);
exit();
