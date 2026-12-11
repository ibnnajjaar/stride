<?php

namespace Tests\Feature;

use App\Enums\WorkStatus;
use App\Models\AuditLog;
use App\Models\Classroom;
use App\Models\ClassWork;
use App\Models\ClassWorkStatus;
use App\Models\CoinEntry;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Collection;
use Illuminate\Testing\TestResponse;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class AuditTest extends TestCase
{
    use RefreshDatabase;

    public function test_giving_coins_records_who_gave_them_and_the_values(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(1);
        $teacher = $this->teacher();

        $this->actingAs($teacher)
            ->post("/teacher/classes/{$classroom->id}/coins", [
                'student_ids' => [$students[0]->id],
                'amount' => 4,
                'reason' => 'Helped a classmate',
                'entry_date' => '2026-12-10',
            ])
            ->assertSessionHasNoErrors();

        $audit = CoinEntry::firstOrFail()->audits()->sole();

        $this->assertSame('created', $audit->action);
        $this->assertSame($teacher->id, $audit->user_id);
        $this->assertNull($audit->old_values);
        $this->assertSame(4, $audit->new_values['amount']);
        $this->assertSame('Helped a classmate', $audit->new_values['reason']);
        $this->assertSame('2026-12-10', $audit->new_values['entry_date']);
        $this->assertNotNull($audit->created_at);
    }

    public function test_a_correction_records_the_values_before_and_after(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(1);
        $entry = $this->entry($classroom, $students[0], 5);
        $teacher = $this->teacher();

        $this->actingAs($teacher)
            ->put("/teacher/coins/{$entry->id}", [
                'amount' => 3,
                'reason' => 'Homework',
                'entry_date' => $entry->entry_date->toDateString(),
            ])
            ->assertSessionHasNoErrors();

        $audit = $entry->audits()->latest('id')->first();

        $this->assertSame('corrected', $audit->action);
        $this->assertSame($teacher->id, $audit->user_id);
        $this->assertSame(['amount' => 5], $audit->old_values);
        $this->assertSame(['amount' => 3], $audit->new_values);
    }

    public function test_cancelling_and_restoring_are_both_recorded(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(1);
        $entry = $this->entry($classroom, $students[0], 5);
        $teacher = $this->teacher();

        $this->actingAs($teacher)->post("/teacher/coins/{$entry->id}/cancel")->assertSessionHasNoErrors();
        $this->actingAs($teacher)->post("/teacher/coins/{$entry->id}/cancel")->assertSessionHasNoErrors();

        $audits = $entry->audits()->oldest('id')->get();

        $this->assertSame(['created', 'cancelled', 'restored'], $audits->pluck('action')->all());
        $this->assertNull($audits[1]->old_values['cancelled_at']);
        $this->assertNotNull($audits[1]->new_values['cancelled_at']);
        $this->assertNotNull($audits[2]->old_values['cancelled_at']);
        $this->assertNull($audits[2]->new_values['cancelled_at']);
        $this->assertSame([$teacher->id, $teacher->id], $audits->slice(1)->pluck('user_id')->all());
    }

    public function test_a_status_and_remark_change_records_the_values_before_and_after(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(2);
        $work = $this->work($classroom, $students);
        $teacher = $this->teacher();

        $this->actingAs($teacher)
            ->post("/teacher/works/{$work->id}/statuses", ['statuses' => [
                ['student_id' => $students[0]->id, 'status' => 'complete', 'remark' => 'Neat work'],
                ['student_id' => $students[1]->id, 'status' => 'pending', 'remark' => null],
            ]])
            ->assertSessionHasNoErrors();

        $this->actingAs($teacher)
            ->post("/teacher/works/{$work->id}/statuses", ['statuses' => [
                ['student_id' => $students[0]->id, 'status' => 'complete', 'remark' => 'Neat work, well done'],
            ]])
            ->assertSessionHasNoErrors();

        $changes = $this->statusOf($work, $students[0])->audits()->where('action', 'updated')->oldest('id')->get();

        $this->assertCount(2, $changes);
        $this->assertSame(['status' => 'pending', 'remark' => null], $changes[0]->old_values);
        $this->assertSame(['status' => 'complete', 'remark' => 'Neat work'], $changes[0]->new_values);
        $this->assertSame(['remark' => 'Neat work'], $changes[1]->old_values);
        $this->assertSame(['remark' => 'Neat work, well done'], $changes[1]->new_values);
        $this->assertSame([$teacher->id, $teacher->id], $changes->pluck('user_id')->all());

        // The unchanged student only has the record of being assigned.
        $this->assertSame(['created'], $this->statusOf($work, $students[1])->audits()->pluck('action')->all());
    }

    public function test_the_teacher_sees_each_entrys_history_on_the_coin_history_screen(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(1);
        $teacher = User::factory()->teacher()->create(['name' => 'Ms Aishath']);
        $this->actingAs($teacher);
        $entry = $this->entry($classroom, $students[0], 5);
        $entry->update(['amount' => 2]);

        $this->get("/teacher/classes/{$classroom->id}/students/{$students[0]->id}/coins")
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->has('entries.0.audits', 2)
                ->where('entries.0.audits.0.label', 'Given')
                ->where('entries.0.audits.1.label', 'Corrected')
                ->where('entries.0.audits.1.by', 'Ms Aishath')
                ->where('entries.0.audits.1.changes', [['field' => 'Amount', 'from' => '+5', 'to' => '+2']])
                ->etc());
    }

    public function test_the_teacher_sees_a_students_status_history_on_a_class_work(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(1);
        $work = $this->work($classroom, $students);
        $teacher = User::factory()->teacher()->create(['name' => 'Ms Aishath']);
        $this->actingAs($teacher);
        $this->statusOf($work, $students[0])->update(['status' => WorkStatus::CompleteLate, 'remark' => 'Two days late']);

        $this->getJson("/teacher/works/{$work->id}/students/{$students[0]->id}/history")
            ->assertOk()
            ->assertJsonCount(2, 'audits')
            ->assertJsonPath('audits.1.label', 'Changed')
            ->assertJsonPath('audits.1.by', 'Ms Aishath')
            ->assertJsonPath('audits.1.changes', [
                ['field' => 'Status', 'from' => 'Pending', 'to' => 'Complete late'],
                ['field' => 'Remark', 'from' => null, 'to' => 'Two days late'],
            ]);
    }

    public function test_students_and_parents_cannot_open_the_status_history(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(1);
        $work = $this->work($classroom, $students);

        $this->actingAs($students[0])
            ->getJson("/teacher/works/{$work->id}/students/{$students[0]->id}/history")
            ->assertForbidden();

        $this->actingAs($this->parentOf($students[0]))
            ->getJson("/teacher/works/{$work->id}/students/{$students[0]->id}/history")
            ->assertForbidden();
    }

    public function test_the_student_and_parent_pages_carry_no_audit_data(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(1);
        $student = $students[0];
        $this->actingAs($this->teacher());
        $entry = $this->entry($classroom, $student, 5);
        $entry->update(['amount' => 6]);
        $work = $this->work($classroom, $students);
        $this->statusOf($work, $student)->update(['status' => WorkStatus::Complete]);
        $this->assertGreaterThan(0, AuditLog::count());

        $base = "/students/{$student->id}/classes/{$classroom->id}";

        foreach ([$student, $this->parentOf($student)] as $viewer) {
            foreach (['', '/coins', '/works', "/works/{$work->id}"] as $path) {
                $this->assertNoAuditData($this->actingAs($viewer)->get($base.$path)->assertOk());
            }
        }
    }

    private function assertNoAuditData(TestResponse $response): void
    {
        $props = json_encode($response->viewData('page')['props']);

        foreach (['audits', 'old_values', 'new_values'] as $needle) {
            $this->assertStringNotContainsString($needle, $props);
        }
    }

    private function entry(Classroom $classroom, User $student, int $amount): CoinEntry
    {
        return CoinEntry::create([
            'classroom_id' => $classroom->id,
            'season_id' => $classroom->currentSeason()->id,
            'student_id' => $student->id,
            'amount' => $amount,
            'reason' => 'Homework',
            'entry_date' => now()->toDateString(),
        ]);
    }

    /**
     * @param  Collection<int, User>  $students
     */
    private function work(Classroom $classroom, Collection $students): ClassWork
    {
        $work = $classroom->classWorks()->create([
            'title' => 'Algebra worksheet 3',
            'assigned_on' => now()->toDateString(),
            'due_on' => now()->addDays(2)->toDateString(),
        ]);

        foreach ($students as $student) {
            $work->statuses()->create(['student_id' => $student->id, 'status' => WorkStatus::Pending]);
        }

        return $work;
    }

    private function statusOf(ClassWork $work, User $student): ClassWorkStatus
    {
        return $work->statuses()->where('student_id', $student->id)->firstOrFail();
    }
}
