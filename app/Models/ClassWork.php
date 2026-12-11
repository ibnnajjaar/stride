<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'classroom_id', 'title', 'description', 'assigned_on', 'due_on', 'links',
])]
class ClassWork extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'assigned_on' => 'date',
            'due_on' => 'date',
            'links' => 'array',
        ];
    }

    /**
     * @return BelongsTo<Classroom, $this>
     */
    public function classroom(): BelongsTo
    {
        return $this->belongsTo(Classroom::class);
    }

    /**
     * @return HasMany<ClassWorkStatus, $this>
     */
    public function statuses(): HasMany
    {
        return $this->hasMany(ClassWorkStatus::class);
    }

    /**
     * @return HasMany<ClassWorkAttachment, $this>
     */
    public function attachments(): HasMany
    {
        return $this->hasMany(ClassWorkAttachment::class)->orderBy('id');
    }

    /**
     * Deletes the work's files along with their records.
     */
    public function deleteAttachments(): void
    {
        $this->attachments()->get()->each->delete();
    }

    /**
     * @return array<string, mixed>
     */
    public function summary(): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'description' => $this->description,
            'assigned_on' => $this->assigned_on->toDateString(),
            'due_on' => $this->due_on->toDateString(),
            'links' => $this->links ?? [],
            'attachments' => $this->attachments->map->summary()->values()->all(),
        ];
    }
}
