<?php

/** Store an uploaded document under a server-generated name. */
function storeSafeUpload(array $upload, string $directory, string $prefix = ''): ?string
{
    $allowedExtensions = [
        'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'odt', 'ods', 'odp',
        'jpg', 'jpeg', 'png', 'gif', 'webp', 'txt', 'csv', 'zip'
    ];

    if (($upload['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK
        || empty($upload['tmp_name'])
        || !is_uploaded_file($upload['tmp_name'])) {
        return null;
    }

    $extension = strtolower(pathinfo((string) ($upload['name'] ?? ''), PATHINFO_EXTENSION));
    if (!in_array($extension, $allowedExtensions, true)) {
        return null;
    }

    if (!is_dir($directory) && !mkdir($directory, 0750, true) && !is_dir($directory)) {
        return null;
    }

    $filename = $prefix . bin2hex(random_bytes(16)) . '.' . $extension;
    $destination = rtrim($directory, DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . $filename;
    return move_uploaded_file($upload['tmp_name'], $destination) ? $destination : null;
}
