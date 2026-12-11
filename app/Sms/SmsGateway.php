<?php

namespace App\Sms;

interface SmsGateway
{
    /**
     * Send one text message. Throw an exception when the provider
     * rejects it, so the failure is recorded against the recipient.
     */
    public function send(string $mobile, string $message): void;
}
