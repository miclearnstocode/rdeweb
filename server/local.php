<?php
require_once __DIR__ . '/upload_guard.php';
if(isset($_POST['upload'])){
    if(storeSafeUpload($_FILES['file'] ?? [], __DIR__ . '/local')){
        echo 'okey';
    }else{
        echo 'failed';
    }
}
