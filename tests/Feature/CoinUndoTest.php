<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\CoinEntry;
use App\Models\CoinReason;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CoinUndoTest extends TestCase
{
    use RefreshDatabase;

    public function test_undo_cancels_exactly_the_entries_the_award_created(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(3);
        $teacher = $this->teacher();
        $reason = CoinReason::create(['label' => 'Helped a classmate', 'amount' => 1]);

        $earlier = CoinEntry::create([
            'classroom_id' => $classroom->id,
            'season_id' => $classroom->currentSeason()->id,
            'student_id' => $students[0]->id,
            'amount' => 2,
            'reason' => 'Earlier award',
            'entry_date' => now()->toDateString(),
        ]);

        $response = $this->actingAs($teacher)->post("/teacher/classes/{$classroom->id}/coins", [
            'student_ids' => [$students[0]->id, $students[1]->id],
            'coin_reason_id' => $reason->id,
            'entry_date' => now()->toDateString(),
        ]);

        $undoUrl = $response->getSession()->get('undo')['url'];

        $this->actingAs($teacher)->post($undoUrl)->assertSessionHas('success', 'Undone: 2 entries cancelled.');

        $this->assertSame(2, CoinEntry::whereNotNull('cancelled_at')->where('reason', 'Helped a classmate')->count());
        $this->assertNull($earlier->fresh()->cancelled_at);
        $this->assertSame(2, AuditLog::query()->where('user_id', $teacher->id)->where('action', 'cancelled')->count());
    }

    public function test_undo_leaves_entries_that_are_already_cancelled_alone(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(1);
        $teacher = $this->teacher();

        $response = $this->actingAs($teacher)->post("/teacher/classes/{$classroom->id}/coins", [
            'student_ids' => [$students[0]->id],
            'amount' => 3,
            'reason' => 'Great answer',
            'entry_date' => now()->toDateString(),
        ]);

        $undoUrl = $response->getSession()->get('undo')['url'];
        $entry = CoinEntry::sole();
        $entry->update(['cancelled_at' => now()->subMinute()]);
        $cancelledAt = $entry->fresh()->cancelled_at;

        $this->actingAs($teacher)->post($undoUrl)->assertSessionHas('success', 'Nothing to undo.');

        $this->assertEquals($cancelledAt, $entry->fresh()->cancelled_at);
    }

    public function test_undo_rejects_a_link_whose_entries_were_changed(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(2);
        $teacher = $this->teacher();

        $response = $this->actingAs($teacher)->post("/teacher/classes/{$classroom->id}/coins", [
            'student_ids' => [$students[0]->id],
            'amount' => 1,
            'reason' => 'On time',
            'entry_date' => now()->toDateString(),
        ]);

        $other = CoinEntry::create([
            'classroom_id' => $classroom->id,
            'season_id' => $classroom->currentSeason()->id,
            'student_id' => $students[1]->id,
            'amount' => 5,
            'reason' => 'Someone else',
            'entry_date' => now()->toDateString(),
        ]);

        $tampered = preg_replace('/entries=[^&]+/', 'entries='.$other->id, $response->getSession()->get('undo')['url']);

        $this->actingAs($teacher)->post($tampered)->assertForbidden();
        $this->assertNull($other->fresh()->cancelled_at);
    }

    public function test_only_the_teacher_can_undo(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(1);

        $response = $this->actingAs($this->teacher())->post("/teacher/classes/{$classroom->id}/coins", [
            'student_ids' => [$students[0]->id],
            'amount' => 1,
            'reason' => 'On time',
            'entry_date' => now()->toDateString(),
        ]);

        $undoUrl = $response->getSession()->get('undo')['url'];

        $this->actingAs($students[0])->post($undoUrl)->assertForbidden();
        $this->actingAs(User::factory()->guardian()->create())->post($undoUrl)->assertForbidden();
        $this->assertNull(CoinEntry::sole()->cancelled_at);
    }
}
