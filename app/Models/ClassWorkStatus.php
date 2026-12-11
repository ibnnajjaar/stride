<?php

namespace App\Models;

use App\Enums\WorkStatus;
use App\Models\Concerns\RecordsAudits;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['class_work_id', 'student_id', 'status', 'remark', 'marked_at', 'marked_by'])]
class ClassWorkStatus extends Model
{
    use RecordsAudits;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => WorkStatus::class,
            'marked_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<ClassWork, $this>
     */
    public function classWork(): BelongsTo
    {
        return $this->belongsTo(ClassWork::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_id');
    }

    /**
     * @return array<string, string>
     */
    public static function auditedFields(): array
    {
        return [
            'status' => 'Status',
            'remark' => 'Remark',
        ];
    }

    public static function auditActionLabel(string $action): string
    {
        return $action === 'created' ? 'Assigned' : 'Changed';
    }

    public static function auditDisplayValue(string $field, mixed $value): ?string
    {
        return match (true) {
            $value === null => null,
            $field === 'status' => WorkStatus::tryFrom($value)?->label() ?? (string) $value,
            default => (string) $value,
        };
    }
}
