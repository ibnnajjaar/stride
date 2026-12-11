<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['classroom_id', 'related_type', 'related_id', 'body', 'audience', 'sent_by'])]
class SmsMessage extends Model
{
    /**
     * @return BelongsTo<Classroom, $this>
     */
    public function classroom(): BelongsTo
    {
        return $this->belongsTo(Classroom::class);
    }

    /**
     * @return HasMany<SmsRecipient, $this>
     */
    public function recipients(): HasMany
    {
        return $this->hasMany(SmsRecipient::class);
    }
}
