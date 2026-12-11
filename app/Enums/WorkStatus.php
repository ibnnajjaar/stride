<?php

namespace App\Enums;

enum WorkStatus: string
{
    case Pending = 'pending';
    case Incomplete = 'incomplete';
    case Complete = 'complete';
    case CompleteLate = 'complete_late';

    public function label(): string
    {
        return match ($this) {
            self::Pending => 'Pending',
            self::Incomplete => 'Incomplete',
            self::Complete => 'Complete',
            self::CompleteLate => 'Complete late',
        };
    }

    /**
     * @return list<string>
     */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
