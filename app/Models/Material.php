<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

#[Fillable([
    'title', 'description', 'type', 'topic', 'kind', 'url',
    'file_path', 'file_name', 'file_size', 'is_hidden',
])]
class Material extends Model
{
    public const DEFAULT_TYPES = ['Video', 'Past paper', 'Notes', 'Other'];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'file_size' => 'integer',
            'is_hidden' => 'boolean',
        ];
    }

    /**
     * @return BelongsToMany<Classroom, $this>
     */
    public function classrooms(): BelongsToMany
    {
        return $this->belongsToMany(Classroom::class);
    }

    /**
     * Whether every class the material is shared with is archived, which makes it read-only.
     */
    public function isLocked(): bool
    {
        return $this->classrooms->isNotEmpty()
            && $this->classrooms->every(fn (Classroom $classroom) => $classroom->isArchived());
    }

    public function isFile(): bool
    {
        return $this->kind === 'file';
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
            'type' => $this->type,
            'topic' => $this->topic,
            'kind' => $this->kind,
            'url' => $this->isFile() ? null : $this->url,
            'file_name' => $this->isFile() ? $this->file_name : null,
            'file_size' => $this->isFile() ? $this->file_size : null,
            'is_hidden' => $this->is_hidden,
            'added_on' => $this->created_at->toDateString(),
        ];
    }
}
