<?php

namespace App\Models;

use App\Models\Concerns\RecordsAudits;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

#[Fillable([
    'classroom_id', 'season_id', 'student_id', 'coin_reason_id', 'amount', 'reason',
    'note', 'entry_date', 'cancelled_at', 'created_by', 'updated_by',
])]
class CoinEntry extends Model
{
    use RecordsAudits;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'amount' => 'integer',
            'entry_date' => 'date',
            'cancelled_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_id');
    }

    /**
     * @return BelongsTo<Classroom, $this>
     */
    public function classroom(): BelongsTo
    {
        return $this->belongsTo(Classroom::class);
    }

    /**
     * @return BelongsTo<Season, $this>
     */
    public function season(): BelongsTo
    {
        return $this->belongsTo(Season::class);
    }

    public function isCancelled(): bool
    {
        return $this->cancelled_at !== null;
    }

    /**
     * @return array<string, string>
     */
    public static function auditedFields(): array
    {
        return [
            'amount' => 'Amount',
            'reason' => 'Reason',
            'note' => 'Note',
            'entry_date' => 'Date',
            'cancelled_at' => 'Cancelled',
        ];
    }

    /**
     * @param  list<string>  $fields
     */
    protected function auditAction(array $fields): string
    {
        if (in_array('cancelled_at', $fields, true)) {
            return $this->isCancelled() ? 'cancelled' : 'restored';
        }

        return 'corrected';
    }

    public static function auditActionLabel(string $action): string
    {
        return $action === 'created' ? 'Given' : ucfirst($action);
    }

    public static function auditDisplayValue(string $field, mixed $value): ?string
    {
        return match ($field) {
            'amount' => $value === null ? null : ($value > 0 ? '+' : '').$value,
            'entry_date' => $value === null ? null : Carbon::parse($value)->format('j M Y'),
            'cancelled_at' => $value === null ? 'No' : 'Yes',
            default => $value === null ? null : (string) $value,
        };
    }
}
