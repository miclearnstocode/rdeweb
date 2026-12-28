<?php

$localConfig = [];
$localEnvFile = dirname(__DIR__) . '/.env';
if (is_file($localEnvFile) && is_readable($localEnvFile)) {
    foreach (file($localEnvFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
        if (preg_match('/^\s*(RDE_[A-Z0-9_]+)\s*=\s*(.*)\s*$/', $line, $matches)) {
            $localConfig[$matches[1]] = trim($matches[2], " \t\"'");
        }
    }
}
$setting = static function (string $key, string $fallback = '') use ($localConfig): string {
    $environmentValue = getenv($key);
    if ($environmentValue !== false && $environmentValue !== '') return $environmentValue;
    if (isset($localConfig[$key]) && $localConfig[$key] !== '') return $localConfig[$key];
    return $fallback;
};

$host = $setting('RDE_DB_HOST', 'localhost');
$username = $setting('RDE_DB_USER', PHP_SAPI === 'cli-server' ? 'root' : '');
$pass = $setting('RDE_DB_PASSWORD');
$dbName = $setting('RDE_DB_NAME', 'capsued_rdesystem');

// Create connection
$conn = new mysqli($host, $username, $pass, $dbName);

// Check connection
if ($conn->connect_error) {
    die("Connection failed: " . $conn->connect_error);
}

//Email
$rdeEmail = $setting('RDE_SMTP_USER');
$emailPassword = $setting('RDE_SMTP_PASSWORD');

//CAPSU EMAIL

//Capsu BlueHOST


//Capsu HOST




//webhost app old server




// free infinity webserver


// webhostapp new app

class Auth{
    private  $status;
    private  $userType;
    private  $userName;
    private  $accountName;
    private  $office;
    private  $id;
    private $email;
    private $fullName;
    private $signature;

    public function __construct($status,$userType,$userName,$office,$id,$accountName,$email,$fullName,$signature)
    {
        $this->status=$status;
        $this->userType=$userType;
        $this->userName=$userName;
        $this->office=$office;
        $this->id=$id;
        $this->accountName=$accountName;
        $this->email=$email;
        $this->fullName=$fullName;
        $this->signature=$signature;

    }

    /**
     * @return mixed
     */
    public function getSignature()
    {
        return $this->signature;
    }

    /**
     * @return mixed
     */
    public function getAccountName()
    {
        return $this->accountName;
    }

    /**
     * @return mixed
     */
    public function getFullName()
    {
        return $this->fullName;
    }

    /**
     * @return mixed
     */
    public function getEmail()
    {
        return $this->email;
    }

    /**
     * @return mixed
     */
    public function getId()
    {
        return $this->id;
    }

    /**
     * @return bool
     */
    public function getStatus()
    {
        return $this->status;
    }

    /**
     * @return string
     */
    public function getUserType()
    {
        return $this->userType;
    }

    /**
     * @return string
     */
    public function getUserName()
    {
        return $this->userName;
    }

    /**
     * @return string
     */
    public function getOffice()
    {
        return $this->office;
    }
}


function deleteAll($dir) {
    foreach(glob($dir.'/*') as $file) {
        if(is_dir($file)) {
            deleteAll($file);
        }
        else {
            unlink($file);
        }
    }
    rmdir($dir);
}
