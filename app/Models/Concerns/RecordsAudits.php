<?php

namespace App\Models\Concerns;

use App\Models\AuditLog;
use BackedEnum;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Support\Facades\Auth;

/**
 * Records every create and every change to the audited fields of a model
 * in audit_logs, with the signed-in user and the before and after values.
 *
 * @mixin Model
 */
trait RecordsAudits
{
    /**
     * The audited fields and how they are labelled in the history.
     *
     * @return array<string, string>
     */
    abstract public static function auditedFields(): array;

    public static function bootRecordsAudits(): void
    {
        static::created(function (Model $model): void {
            $fields = array_keys(static::auditedFields());

            $model->recordAudit('created', null, $model->auditValues($fields, fn (string $key) => $model->getAttribute($key)));
        });

        static::updated(function (Model $model): void {
            $fields = array_values(array_intersect(array_keys(static::auditedFields()), array_keys($model->getChanges())));

            if ($fields === []) {
                return;
            }

            $model->recordAudit(
                $model->auditAction($fields),
                $model->auditValues($fields, fn (string $key) => $model->getOriginal($key)),
                $model->auditValues($fields, fn (string $key) => $model->getAttribute($key)),
            );
        });
    }

    /**
     * @return MorphMany<AuditLog, $this>
     */
    public function audits(): MorphMany
    {
        return $this->morphMany(AuditLog::class, 'auditable');
    }

    /**
     * The action recorded for an update of the given fields.
     *
     * @param  list<string>  $fields
     */
    protected function auditAction(array $fields): string
    {
        return 'updated';
    }

    /**
     * How a stored value reads in the history.
     */
    public static function auditDisplayValue(string $field, mixed $value): ?string
    {
        return $value === null ? null : (string) $value;
    }

    /**
     * How an action reads in the history.
     */
    public static function auditActionLabel(string $action): string
    {
        return ucfirst($action);
    }

    /**
     * @param  array<string, mixed>|null  $old
     * @param  array<string, mixed>  $new
     */
    protected function recordAudit(string $action, ?array $old, array $new): void
    {
        $this->audits()->create([
            'action' => $action,
            'user_id' => Auth::id(),
            'old_values' => $old,
            'new_values' => $new,
        ]);
    }

    /**
     * @param  list<string>  $fields
     * @param  callable(string): mixed  $value
     * @return array<string, mixed>
     */
    private function auditValues(array $fields, callable $value): array
    {
        $values = [];

        foreach ($fields as $field) {
            $values[$field] = $this->normaliseAuditValue($field, $value($field));
        }

        return $values;
    }

    private function normaliseAuditValue(string $field, mixed $value): mixed
    {
        return match (true) {
            $value instanceof BackedEnum => $value->value,
            $value instanceof CarbonInterface => $this->hasCast($field, ['date', 'immutable_date'])
                ? $value->toDateString()
                : $value->toIso8601String(),
            default => $value,
        };
    }
}
