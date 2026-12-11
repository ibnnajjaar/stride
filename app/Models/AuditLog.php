<?php

namespace App\Models;

use App\Models\Concerns\RecordsAudits;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;
use Illuminate\Database\Eloquent\Relations\Relation;

/**
 * One recorded change to an audited model. Rows are only ever added.
 */
#[Fillable(['action', 'user_id', 'old_values', 'new_values'])]
class AuditLog extends Model
{
    public const UPDATED_AT = null;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'old_values' => 'array',
            'new_values' => 'array',
            'created_at' => 'datetime',
        ];
    }

    /**
     * @return MorphTo<Model, $this>
     */
    public function auditable(): MorphTo
    {
        return $this->morphTo();
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * The entry as shown in a teacher's change history.
     *
     * @return array{id: int, action: string, label: string, by: string, at: string, changes: list<array{field: string, from: ?string, to: ?string}>}
     */
    public function present(): array
    {
        /** @var class-string<Model&RecordsAudits> $model */
        $model = Relation::getMorphedModel($this->auditable_type) ?? $this->auditable_type;
        $labels = $model::auditedFields();
        $old = $this->old_values ?? [];
        $new = $this->new_values ?? [];

        $changes = [];

        foreach ($labels as $field => $label) {
            if (! array_key_exists($field, $new)) {
                continue;
            }

            $to = $model::auditDisplayValue($field, $new[$field]);

            if ($this->action === 'created' && $to === null) {
                continue;
            }

            $changes[] = [
                'field' => $label,
                'from' => $this->old_values === null ? null : $model::auditDisplayValue($field, $old[$field] ?? null),
                'to' => $to,
            ];
        }

        return [
            'id' => $this->id,
            'action' => $this->action,
            'label' => $model::auditActionLabel($this->action),
            'by' => $this->user?->name ?? 'System',
            'at' => $this->created_at->toIso8601String(),
            'changes' => $changes,
        ];
    }
}
