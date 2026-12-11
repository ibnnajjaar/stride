<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

#[Fillable(['class_work_id', 'path', 'name', 'size'])]
class ClassWorkAttachment extends Model
{
    protected static function booted(): void
    {
        static::deleted(fn (ClassWorkAttachment $attachment) => Storage::disk('local')->delete($attachment->path));
    }

    /**
     * @return BelongsTo<ClassWork, $this>
     */
    public function classWork(): BelongsTo
    {
        return $this->belongsTo(ClassWork::class);
    }

    /**
     * @return array{id: int, name: string, size: int|null, url: string}
     */
    public function summary(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'size' => $this->size,
            'url' => route('works.attachment', [$this->class_work_id, $this->id]),
        ];
    }
}
