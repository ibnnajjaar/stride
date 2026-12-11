<?php

namespace App\Sms;

use Illuminate\Support\Facades\Log;

/**
 * Placeholder gateway: writes each message to the application log
 * instead of sending it. Swap it for a real provider by binding
 * another SmsGateway in AppServiceProvider.
 */
class LogSmsGateway implements SmsGateway
{
    public function send(string $mobile, string $message): void
    {
        Log::info('SMS (not sent, log gateway)', [
            'to' => $mobile,
            'message' => $message,
        ]);
    }
}
