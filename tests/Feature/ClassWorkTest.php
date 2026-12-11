<?php

namespace Tests\Feature;

use App\Enums\WorkStatus;
use App\Models\ClassWork;
use App\Models\CoinEntry;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class ClassWorkTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_class_work_starts_pending_for_the_whole_class(): void
    {
        [$classroom] = $this->classroomWithStudents(3);

        $this->actingAs($this->teacher())
            ->post("/teacher/classes/{$classroom->id}/works", $this->payload())
            ->assertSessionHasNoErrors();

        $work = ClassWork::firstOrFail();

        $this->assertSame(3, $work->statuses()->count());
        $this->assertSame(3, $work->statuses()->where('status', WorkStatus::Pending->value)->count());
    }

    public function test_a_class_work_can_be_limited_to_selected_students(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(3);

        $this->actingAs($this->teacher())
            ->post("/teacher/classes/{$classroom->id}/works", $this->payload(['student_ids' => [$students[1]->id]]))
            ->assertSessionHasNoErrors();

        $this->assertSame(
            [$students[1]->id],
            ClassWork::firstOrFail()->statuses()->pluck('student_id')->all(),
        );
    }

    public function test_the_due_date_cannot_be_before_the_assigned_date(): void
    {
        [$classroom] = $this->classroomWithStudents(1);

        $this->actingAs($this->teacher())
            ->post("/teacher/classes/{$classroom->id}/works", $this->payload([
                'due_on' => now()->subDays(3)->toDateString(),
            ]))
            ->assertSessionHasErrors('due_on');
    }

    public function test_the_teacher_marks_statuses_and_no_coins_change(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(2);
        $work = $this->work($classroom, $students);

        $this->actingAs($this->teacher())
            ->post("/teacher/works/{$work->id}/statuses", [
                'statuses' => [
                    ['student_id' => $students[0]->id, 'status' => 'complete_late', 'remark' => 'Handed in on Monday'],
                    ['student_id' => $students[1]->id, 'status' => 'incomplete', 'remark' => null],
                ],
            ])
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('class_work_statuses', [
            'student_id' => $students[0]->id,
            'status' => 'complete_late',
            'remark' => 'Handed in on Monday',
        ]);
        $this->assertDatabaseHas('class_work_statuses', ['student_id' => $students[1]->id, 'status' => 'incomplete']);
        $this->assertSame(0, CoinEntry::count());
    }

    public function test_an_unknown_status_is_rejected(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(1);
        $work = $this->work($classroom, $students);

        $this->actingAs($this->teacher())
            ->post("/teacher/works/{$work->id}/statuses", [
                'statuses' => [['student_id' => $students[0]->id, 'status' => 'done']],
            ])
            ->assertSessionHasErrors('statuses.0.status');
    }

    public function test_a_student_sees_their_status_and_remark(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(2);
        $work = $this->work($classroom, $students);
        $work->statuses()->where('student_id', $students[0]->id)->update([
            'status' => WorkStatus::Complete->value,
            'remark' => 'Well done',
        ]);

        $base = "/students/{$students[0]->id}/classes/{$classroom->id}/works";

        $this->actingAs($students[0])
            ->get($base)
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->has('works', 1)
                ->where('works.0.status', 'complete')
                ->etc());

        $this->actingAs($students[0])
            ->get("{$base}/{$work->id}")
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->where('work.remark', 'Well done')->etc());
    }

    public function test_pending_work_past_its_due_date_is_overdue(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(1);
        $this->work($classroom, $students, [
            'assigned_on' => now()->subDays(5)->toDateString(),
            'due_on' => now()->subDay()->toDateString(),
        ]);

        $this->actingAs($students[0])
            ->get("/students/{$students[0]->id}/classes/{$classroom->id}/works")
            ->assertInertia(fn (AssertableInertia $page) => $page->where('works.0.overdue', true)->etc());
    }

    public function test_a_student_cannot_open_work_that_was_not_assigned_to_them(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(2);
        $work = $this->work($classroom, $students->take(1));

        $this->actingAs($students[1])
            ->get("/students/{$students[1]->id}/classes/{$classroom->id}/works/{$work->id}")
            ->assertNotFound();
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function payload(array $overrides = []): array
    {
        return [
            'title' => 'Algebra worksheet 3',
            'description' => 'Questions 1 to 12.',
            'assigned_on' => now()->toDateString(),
            'due_on' => now()->addDays(2)->toDateString(),
            ...$overrides,
        ];
    }

    /**
     * @param  array<string, mixed>  $overrides
     */
    private function work($classroom, $students, array $overrides = []): ClassWork
    {
        $work = $classroom->classWorks()->create($this->payload($overrides));

        foreach ($students as $student) {
            $work->statuses()->create(['student_id' => $student->id, 'status' => WorkStatus::Pending]);
        }

        return $work;
    }
}
