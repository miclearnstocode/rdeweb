<?php
require_once __DIR__ . '/db.php';
$con = $conn;

if(true){
    $response=new stdClass();
    $response->status=false;
    $response->message='no';
    if($con=new mysqli($host,$username,$pass,$dbName)){
        echo "done";
    }
}
