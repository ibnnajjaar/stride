<?php

namespace Tests\Feature;

use App\Models\CoinEntry;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class PortalAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_student_sees_the_full_class_ranking(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(3);

        $this->actingAs($students[0])
            ->get("/students/{$students[0]->id}/classes/{$classroom->id}")
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->has('ranking', 3)
                ->where('isOwn', true)
                ->etc());
    }

    public function test_a_student_sees_their_own_coin_history_without_cancelled_entries(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(1);
        $season = $classroom->currentSeason();

        foreach ([['amount' => 2, 'cancelled_at' => null], ['amount' => 9, 'cancelled_at' => now()]] as $row) {
            CoinEntry::create([
                'classroom_id' => $classroom->id,
                'season_id' => $season->id,
                'student_id' => $students[0]->id,
                'reason' => 'Test entry',
                'entry_date' => now()->toDateString(),
                ...$row,
            ]);
        }

        $this->actingAs($students[0])
            ->get("/students/{$students[0]->id}/classes/{$classroom->id}/coins")
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->has('entries', 1)
                ->where('total', 2)
                ->etc());
    }

    public function test_a_student_cannot_open_a_classmates_pages(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(2);
        $base = "/students/{$students[1]->id}/classes/{$classroom->id}";

        $this->actingAs($students[0])->get($base)->assertForbidden();
        $this->actingAs($students[0])->get("{$base}/coins")->assertForbidden();
        $this->actingAs($students[0])->get("{$base}/works")->assertForbidden();
        $this->actingAs($students[0])->get("{$base}/materials")->assertForbidden();
    }

    public function test_a_parent_sees_their_child_but_not_other_students(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(2);
        $parent = $this->parentOf($students[0]);

        $this->actingAs($parent)
            ->get("/students/{$students[0]->id}/classes/{$classroom->id}/coins")
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->where('isOwn', false)->etc());

        $this->actingAs($parent)
            ->get("/students/{$students[1]->id}/classes/{$classroom->id}/coins")
            ->assertForbidden();
    }

    public function test_a_student_cannot_open_a_class_they_are_not_in(): void
    {
        [, $students] = $this->classroomWithStudents(1);
        [$other] = $this->classroomWithStudents(1, 'Another class');

        $this->actingAs($students[0])
            ->get("/students/{$students[0]->id}/classes/{$other->id}")
            ->assertForbidden();
    }

    public function test_a_removed_student_loses_access_to_the_class(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(2);

        $this->actingAs($this->teacher())
            ->delete("/teacher/classes/{$classroom->id}/students/{$students[0]->id}")
            ->assertSessionHasNoErrors();

        $this->actingAs($students[0])
            ->get("/students/{$students[0]->id}/classes/{$classroom->id}")
            ->assertForbidden();

        $this->assertSame(1, $classroom->students()->count());
    }

    public function test_home_goes_straight_to_the_class_when_there_is_only_one(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(1);

        $this->actingAs($students[0])
            ->get('/home')
            ->assertRedirect("/students/{$students[0]->id}/classes/{$classroom->id}");
    }

    public function test_a_parent_with_two_children_gets_a_list_to_choose_from(): void
    {
        [, $students] = $this->classroomWithStudents(2);
        $parent = $this->parentOf($students[0], $students[1]);

        $this->actingAs($parent)
            ->get('/home')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->has('contexts', 2)->etc());
    }

    public function test_a_teacher_is_kept_out_of_the_student_pages(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(1);

        $this->actingAs($this->teacher())
            ->get("/students/{$students[0]->id}/classes/{$classroom->id}")
            ->assertForbidden();
    }

    public function test_the_teacher_creates_accounts_and_links_a_parent(): void
    {
        $teacher = $this->teacher();
        $child = User::factory()->create();

        $this->actingAs($teacher)
            ->post('/teacher/people', [
                'role' => 'parent',
                'name' => 'Aminath Parent',
                'username' => 'Aminath.P',
                'mobile' => '7771234',
                'child_ids' => [$child->id],
            ])
            ->assertSessionHasNoErrors()
            ->assertSessionHas('credentials');

        $parent = User::where('username', 'aminath.p')->firstOrFail();

        $this->assertTrue($parent->isGuardian());
        $this->assertTrue($parent->must_change_password);
        $this->assertSame([$child->id], $parent->accessibleStudentIds());
    }

    public function test_usernames_are_unique(): void
    {
        User::factory()->create(['username' => 'leena']);

        $this->actingAs($this->teacher())
            ->post('/teacher/people', ['role' => 'student', 'name' => 'Leena Two', 'username' => 'leena'])
            ->assertSessionHasErrors('username');
    }
}
