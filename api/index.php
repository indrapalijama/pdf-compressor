<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

// Vercel serverless entry — compression is fully client-side.
// This endpoint only serves health check / app metadata.
echo json_encode([
    'status'  => 'ok',
    'version' => '1.0.0',
    'mode'    => 'client-side-only',
    'message' => 'PDF compression runs entirely in your browser. No files are uploaded.',
]);
