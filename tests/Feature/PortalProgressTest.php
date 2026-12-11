<?php

namespace Tests\Feature;

use App\Enums\WorkStatus;
use App\Models\Classroom;
use App\Models\ClassWork;
use App\Models\CoinEntry;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class PortalProgressTest extends TestCase
{
    use RefreshDatabase;

    public function test_the_ranking_shows_how_many_coins_pass_the_next_student(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(3);
        $students[0]->update(['name' => 'Aisha Ahmed']);
        $this->coins($classroom, $students[0], 10);
        $this->coins($classroom, $students[1], 4);

        $this->actingAs($students[1])
            ->get("/students/{$students[1]->id}/classes/{$classroom->id}")
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('standing.rank', 2)
                ->where('standing.of', 3)
                ->where('standing.gap_to_next', 7)
                ->where('standing.next_name', 'Aisha')
                ->etc());
    }

    public function test_the_top_student_has_nobody_to_pass(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(2);
        $this->coins($classroom, $students[0], 5);

        $this->actingAs($students[0])
            ->get("/students/{$students[0]->id}/classes/{$classroom->id}")
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('standing.rank', 1)
                ->where('standing.gap_to_next', null)
                ->where('standing.next_name', null)
                ->etc());
    }

    public function test_week_gains_count_only_this_weeks_live_gains(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(1);
        $student = $students[0];

        $this->coins($classroom, $student, 3);
        $this->coins($classroom, $student, 2, now()->subDays(6)->toDateString());
        $this->coins($classroom, $student, -1);
        $this->coins($classroom, $student, 8, now()->subDays(7)->toDateString());
        $this->coins($classroom, $student, 5, cancelled: true);

        $this->actingAs($student)
            ->get("/students/{$student->id}/classes/{$classroom->id}")
            ->assertInertia(fn (AssertableInertia $page) => $page->where('standing.week_gains', 5)->etc());
    }

    public function test_the_nearby_window_shows_two_students_either_side(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(7);
        $students->each(fn (User $student, int $index) => $this->coins($classroom, $student, 70 - $index * 10));

        $this->actingAs($students[3])
            ->get("/students/{$students[3]->id}/classes/{$classroom->id}")
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->has('standing.nearby', 5)
                ->where('standing.nearby.0.student_id', $students[1]->id)
                ->where('standing.nearby.4.student_id', $students[5]->id)
                ->missing('standing.nearby.0.history')
                ->etc());
    }

    public function test_the_coins_page_groups_entries_into_weekly_gains_and_deductions(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(2);
        $student = $students[0];

        $this->coins($classroom, $student, 4);
        $this->coins($classroom, $student, -2);
        $this->coins($classroom, $students[1], 9);

        $this->actingAs($student)
            ->get("/students/{$student->id}/classes/{$classroom->id}/coins")
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->has('trend', 8)
                ->where('trend.7.gains', 4)
                ->where('trend.7.deductions', 2)
                ->etc());
    }

    public function test_home_cards_show_rank_total_and_next_work_due(): void
    {
        [$maths, $students] = $this->classroomWithStudents(2);
        [$science] = $this->classroomWithStudents(0, 'Grade 9 Science');
        $science->enrol($students[0]);
        $this->coins($maths, $students[1], 6);
        $this->coins($maths, $students[0], 2);

        $this->work($maths, $students[0], 'Later worksheet', now()->addDays(5));
        $this->work($maths, $students[0], 'Overdue worksheet', now()->subDay());
        $this->work($maths, $students[0], 'Checked worksheet', now()->subDays(3), WorkStatus::Complete);

        $this->actingAs($students[0])
            ->get('/home')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->has('contexts', 2)
                ->where('contexts.0.classroom.name', 'Grade 9 Maths')
                ->where('contexts.0.rank', 2)
                ->where('contexts.0.total', 2)
                ->where('contexts.0.next_work.title', 'Overdue worksheet')
                ->where('contexts.0.next_work.overdue', true)
                ->where('contexts.1.next_work', null)
                ->etc());
    }

    public function test_a_parent_home_card_shows_only_their_childs_figures(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(2);
        [$other] = $this->classroomWithStudents(0, 'Grade 9 Science');
        $other->enrol($students[0]);
        $this->coins($classroom, $students[0], 3);
        $this->coins($classroom, $students[1], 8);
        $this->work($classroom, $students[1], 'Classmate only work', now()->addDay());

        $this->actingAs($this->parentOf($students[0]))
            ->get('/home')
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('contexts.0.student.id', $students[0]->id)
                ->where('contexts.0.total', 3)
                ->where('contexts.0.next_work', null)
                ->etc());
    }

    public function test_class_works_list_open_work_first_soonest_due_then_checked_work(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(1);
        $student = $students[0];

        $this->work($classroom, $student, 'Checked old', now()->subDays(10), WorkStatus::Complete);
        $this->work($classroom, $student, 'Due next week', now()->addWeek());
        $this->work($classroom, $student, 'Checked recent', now()->subDay(), WorkStatus::Incomplete);
        $this->work($classroom, $student, 'Overdue', now()->subDays(2));

        $this->actingAs($student)
            ->get("/students/{$student->id}/classes/{$classroom->id}/works")
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('works.0.title', 'Overdue')
                ->where('works.1.title', 'Due next week')
                ->where('works.2.title', 'Checked recent')
                ->where('works.3.title', 'Checked old')
                ->etc());
    }

    private function coins(Classroom $classroom, User $student, int $amount, ?string $date = null, bool $cancelled = false): void
    {
        CoinEntry::create([
            'classroom_id' => $classroom->id,
            'season_id' => $classroom->currentSeason()->id,
            'student_id' => $student->id,
            'amount' => $amount,
            'reason' => 'Participation',
            'entry_date' => $date ?? now()->toDateString(),
            'cancelled_at' => $cancelled ? now() : null,
        ]);
    }

    private function work(Classroom $classroom, User $student, string $title, $due, WorkStatus $status = WorkStatus::Pending): ClassWork
    {
        $work = $classroom->classWorks()->create([
            'title' => $title,
            'assigned_on' => now()->subDays(14)->toDateString(),
            'due_on' => $due->toDateString(),
        ]);

        $work->statuses()->create(['student_id' => $student->id, 'status' => $status]);

        return $work;
    }
}
