<?php

namespace App\Enums;

enum Role: string
{
    case Teacher = 'teacher';
    case Student = 'student';
    case Guardian = 'parent';

    public function label(): string
    {
        return match ($this) {
            self::Teacher => 'Teacher',
            self::Student => 'Student',
            self::Guardian => 'Parent',
        };
    }
}
