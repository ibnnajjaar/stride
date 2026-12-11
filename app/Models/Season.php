<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['classroom_id', 'name', 'started_at', 'ended_at'])]
class Season extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'started_at' => 'datetime',
            'ended_at' => 'datetime',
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
     * @return HasMany<CoinEntry, $this>
     */
    public function coinEntries(): HasMany
    {
        return $this->hasMany(CoinEntry::class);
    }

    public function isOpen(): bool
    {
        return $this->ended_at === null;
    }

    /**
     * @return array{id: int, name: string, started_on: string, ended_on: string|null, open: bool}
     */
    public function summary(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'started_on' => $this->started_at->toDateString(),
            'ended_on' => $this->ended_at?->toDateString(),
            'open' => $this->isOpen(),
        ];
    }
}
