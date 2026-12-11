<?php

namespace Tests\Feature;

use App\Enums\WorkStatus;
use App\Models\CoinEntry;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class ClassListTest extends TestCase
{
    use RefreshDatabase;

    public function test_class_cards_show_work_to_check_coins_today_and_the_leader(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(3);
        $season = $classroom->currentSeason();

        $entry = fn (int $student, int $amount, string $date, bool $cancelled = false) => CoinEntry::create([
            'classroom_id' => $classroom->id,
            'season_id' => $season->id,
            'student_id' => $students[$student]->id,
            'amount' => $amount,
            'reason' => 'Test',
            'entry_date' => $date,
            'cancelled_at' => $cancelled ? now() : null,
        ]);

        $entry(0, 4, now()->toDateString());
        $entry(1, 2, now()->toDateString());
        $entry(1, 5, now()->subDays(2)->toDateString());
        $entry(0, -1, now()->toDateString());
        $entry(2, 9, now()->toDateString(), cancelled: true);

        $due = $classroom->classWorks()->create([
            'title' => 'Due yesterday',
            'assigned_on' => now()->subWeek(),
            'due_on' => now()->subDay(),
        ]);
        $later = $classroom->classWorks()->create([
            'title' => 'Due next week',
            'assigned_on' => now(),
            'due_on' => now()->addWeek(),
        ]);

        foreach ($students as $index => $student) {
            $due->statuses()->create([
                'student_id' => $student->id,
                'status' => $index === 0 ? WorkStatus::Complete : WorkStatus::Pending,
            ]);
            $later->statuses()->create(['student_id' => $student->id, 'status' => WorkStatus::Pending]);
        }

        $this->actingAs($this->teacher())
            ->get('/teacher')
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Teacher/Classes/Index')
                ->where('classes.0.to_check', 2)
                ->where('classes.0.coins_today', 6)
                ->where('classes.0.leader.name', $students[1]->name)
                ->where('classes.0.leader.total', 7));
    }

    public function test_a_class_without_coins_has_no_leader(): void
    {
        $this->classroomWithStudents(2);

        $this->actingAs($this->teacher())
            ->get('/teacher')
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('classes.0.to_check', 0)
                ->where('classes.0.coins_today', 0)
                ->where('classes.0.leader', null));
    }
}
