<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\DB;

#[Fillable(['name', 'archived_at'])]
class Classroom extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'archived_at' => 'datetime',
        ];
    }

    /**
     * Students currently enrolled in the class.
     *
     * @return BelongsToMany<User, $this>
     */
    public function students(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'classroom_student', 'classroom_id', 'student_id')
            ->wherePivotNull('removed_at')
            ->withTimestamps();
    }

    /**
     * @return HasMany<Season, $this>
     */
    public function seasons(): HasMany
    {
        return $this->hasMany(Season::class);
    }

    /**
     * @return HasMany<CoinEntry, $this>
     */
    public function coinEntries(): HasMany
    {
        return $this->hasMany(CoinEntry::class);
    }

    /**
     * @return HasMany<ClassWork, $this>
     */
    public function classWorks(): HasMany
    {
        return $this->hasMany(ClassWork::class);
    }

    /**
     * @return BelongsToMany<Material, $this>
     */
    public function materials(): BelongsToMany
    {
        return $this->belongsToMany(Material::class);
    }

    /**
     * @return HasMany<SmsMessage, $this>
     */
    public function smsMessages(): HasMany
    {
        return $this->hasMany(SmsMessage::class);
    }

    public function isArchived(): bool
    {
        return $this->archived_at !== null;
    }

    /**
     * The open season, created on first use.
     */
    public function currentSeason(): Season
    {
        return $this->seasons()->whereNull('ended_at')->latest('id')->first()
            ?? $this->seasons()->create([
                'name' => 'Season '.($this->seasons()->count() + 1),
                'started_at' => now(),
            ]);
    }

    /**
     * Enrol a student, restoring the enrolment if they were removed before.
     */
    public function enrol(User $student): void
    {
        $exists = DB::table('classroom_student')
            ->where('classroom_id', $this->id)
            ->where('student_id', $student->id)
            ->exists();

        if ($exists) {
            DB::table('classroom_student')
                ->where('classroom_id', $this->id)
                ->where('student_id', $student->id)
                ->update(['removed_at' => null, 'updated_at' => now()]);

            return;
        }

        DB::table('classroom_student')->insert([
            'classroom_id' => $this->id,
            'student_id' => $student->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    /**
     * Remove a student from the class while keeping their past records.
     */
    public function unenrol(User $student): void
    {
        DB::table('classroom_student')
            ->where('classroom_id', $this->id)
            ->where('student_id', $student->id)
            ->update(['removed_at' => now(), 'updated_at' => now()]);
    }

    /**
     * @return array{id: int, name: string, archived: bool}
     */
    public function summary(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'archived' => $this->isArchived(),
        ];
    }
}
