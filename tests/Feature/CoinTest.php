<?php

namespace Tests\Feature;

use App\Models\CoinEntry;
use App\Models\CoinReason;
use App\Support\Ranking;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class CoinTest extends TestCase
{
    use RefreshDatabase;

    public function test_the_teacher_gives_a_preset_to_several_students_at_once(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(3);
        $reason = CoinReason::create(['label' => 'Finished homework', 'amount' => 2]);

        $this->actingAs($this->teacher())
            ->post("/teacher/classes/{$classroom->id}/coins", [
                'student_ids' => [$students[0]->id, $students[1]->id],
                'coin_reason_id' => $reason->id,
                'entry_date' => now()->toDateString(),
            ])
            ->assertSessionHasNoErrors();

        $this->assertSame(2, CoinEntry::count());
        $this->assertDatabaseHas('coin_entries', [
            'student_id' => $students[0]->id,
            'amount' => 2,
            'reason' => 'Finished homework',
            'season_id' => $classroom->currentSeason()->id,
        ]);
    }

    public function test_the_teacher_makes_a_custom_deduction(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(1);

        $this->actingAs($this->teacher())
            ->post("/teacher/classes/{$classroom->id}/coins", [
                'student_ids' => [$students[0]->id],
                'amount' => -3,
                'reason' => 'Talking during the test',
                'entry_date' => now()->subDay()->toDateString(),
            ])
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('coin_entries', ['amount' => -3, 'reason' => 'Talking during the test']);
    }

    public function test_coins_need_a_preset_or_an_amount_and_reason(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(1);

        $this->actingAs($this->teacher())
            ->post("/teacher/classes/{$classroom->id}/coins", [
                'student_ids' => [$students[0]->id],
                'entry_date' => now()->toDateString(),
            ])
            ->assertSessionHasErrors(['amount', 'reason']);
    }

    public function test_students_outside_the_class_are_ignored(): void
    {
        [$classroom] = $this->classroomWithStudents(1);
        [, $others] = $this->classroomWithStudents(1, 'Another class');

        $this->actingAs($this->teacher())
            ->post("/teacher/classes/{$classroom->id}/coins", [
                'student_ids' => [$others[0]->id],
                'amount' => 5,
                'reason' => 'Test',
                'entry_date' => now()->toDateString(),
            ])
            ->assertSessionHasErrors('student_ids');

        $this->assertSame(0, CoinEntry::count());
    }

    public function test_the_ranking_orders_by_total_and_shares_ranks_on_ties(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(4);
        $season = $classroom->currentSeason();

        foreach ([10, 7, 7, 0] as $index => $amount) {
            if ($amount !== 0) {
                $this->entry($classroom, $season, $students[$index], $amount);
            }
        }

        $ranking = Ranking::for($classroom, $season);

        $this->assertSame([1, 2, 2, 4], array_column($ranking, 'rank'));
        $this->assertSame([10, 7, 7, 0], array_column($ranking, 'total'));
        $this->assertSame($students[0]->id, $ranking[0]['student_id']);
    }

    public function test_the_open_season_ranks_only_enrolled_students(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(3);
        $season = $classroom->currentSeason();

        $this->entry($classroom, $season, $students[0], 4);
        $this->entry($classroom, $season, $students[2], 9);
        $classroom->unenrol($students[2]);

        $ranking = Ranking::for($classroom, $season);

        $this->assertEqualsCanonicalizing(
            [$students[0]->id, $students[1]->id],
            array_column($ranking, 'student_id'),
        );
        $this->assertCount(1, Ranking::history($season, $students[2]));
    }

    public function test_a_closed_season_still_lists_removed_students_who_earned_coins(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(2);
        $season = $classroom->currentSeason();

        $this->entry($classroom, $season, $students[1], 3);
        $classroom->unenrol($students[1]);
        $season->update(['ended_at' => now()]);

        $this->assertSame([$students[1]->id], array_column(Ranking::for($classroom, $season->fresh()), 'student_id'));
    }

    public function test_cancelled_entries_do_not_count(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(1);
        $season = $classroom->currentSeason();

        $this->entry($classroom, $season, $students[0], 5);
        $cancelled = $this->entry($classroom, $season, $students[0], 4);

        $this->actingAs($this->teacher())
            ->post("/teacher/coins/{$cancelled->id}/cancel")
            ->assertSessionHasNoErrors();

        $this->assertSame(5, Ranking::for($classroom, $season)[0]['total']);
        $this->assertCount(1, Ranking::history($season, $students[0]));
        $this->assertCount(2, Ranking::history($season, $students[0], includeCancelled: true));
    }

    public function test_the_teacher_corrects_an_entry(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(1);
        $entry = $this->entry($classroom, $classroom->currentSeason(), $students[0], 5);

        $this->actingAs($this->teacher())
            ->put("/teacher/coins/{$entry->id}", [
                'amount' => 3,
                'reason' => 'Corrected',
                'entry_date' => now()->toDateString(),
            ])
            ->assertSessionHasNoErrors();

        $this->assertSame(3, $entry->refresh()->amount);
    }

    public function test_the_history_carries_a_running_total_newest_first(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(1);
        $season = $classroom->currentSeason();

        $this->entry($classroom, $season, $students[0], 5, now()->subDays(2)->toDateString());
        $this->entry($classroom, $season, $students[0], -2, now()->subDay()->toDateString());

        $history = Ranking::history($season, $students[0]);

        $this->assertSame([-2, 5], array_column($history, 'amount'));
        $this->assertSame([3, 5], array_column($history, 'running_total'));
    }

    public function test_a_new_season_starts_everyone_at_zero_and_keeps_the_old_one(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(2);
        $first = $classroom->currentSeason();
        $this->entry($classroom, $first, $students[0], 9);

        $this->actingAs($this->teacher())
            ->post("/teacher/classes/{$classroom->id}/seasons", ['name' => 'Term 2'])
            ->assertRedirect("/teacher/classes/{$classroom->id}");

        $second = $classroom->currentSeason();

        $this->assertNotSame($first->id, $second->id);
        $this->assertSame('Term 2', $second->name);
        $this->assertNotNull($first->refresh()->ended_at);
        $this->assertSame([0, 0], array_column(Ranking::for($classroom, $second), 'total'));
        $this->assertSame(9, Ranking::for($classroom, $first)[0]['total']);
    }

    public function test_the_teacher_sees_the_ranking_screen(): void
    {
        [$classroom] = $this->classroomWithStudents(3);

        $this->actingAs($this->teacher())
            ->get("/teacher/classes/{$classroom->id}")
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->has('ranking', 3)
                ->where('classroom.id', $classroom->id)
                ->etc());
    }

    public function test_students_cannot_give_coins(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(1);

        $this->actingAs($students[0])
            ->post("/teacher/classes/{$classroom->id}/coins", [
                'student_ids' => [$students[0]->id],
                'amount' => 100,
                'reason' => 'For me',
                'entry_date' => now()->toDateString(),
            ])
            ->assertForbidden();
    }

    private function entry($classroom, $season, $student, int $amount, ?string $date = null): CoinEntry
    {
        return CoinEntry::create([
            'classroom_id' => $classroom->id,
            'season_id' => $season->id,
            'student_id' => $student->id,
            'amount' => $amount,
            'reason' => 'Test entry',
            'entry_date' => $date ?? now()->toDateString(),
        ]);
    }
}
