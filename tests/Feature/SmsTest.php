<?php

namespace Tests\Feature;

use App\Enums\WorkStatus;
use App\Models\SmsMessage;
use App\Models\SmsRecipient;
use App\Models\User;
use App\Sms\SmsGateway;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use RuntimeException;
use Tests\TestCase;

class SmsTest extends TestCase
{
    use RefreshDatabase;

    /** @var list<array{0: string, 1: string}> */
    private array $sent = [];

    protected function setUp(): void
    {
        parent::setUp();

        $this->sent = [];

        $this->app->instance(SmsGateway::class, new class($this->sent) implements SmsGateway
        {
            /**
             * @param  list<array{0: string, 1: string}>  $sent
             */
            public function __construct(private array &$sent) {}

            public function send(string $mobile, string $message): void
            {
                if ($mobile === '7000000') {
                    throw new RuntimeException('Rejected by the provider');
                }

                $this->sent[] = [$mobile, $message];
            }
        });
    }

    public function test_the_teacher_sends_to_students_and_their_parents(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(2);
        $parent = $this->parentOf($students[0], $students[1]);

        $this->actingAs($this->teacher())
            ->post("/teacher/classes/{$classroom->id}/sms", [
                'body' => 'New material: Algebra past paper',
                'audience' => 'both',
            ])
            ->assertRedirect("/teacher/classes/{$classroom->id}/sms");

        // Two students plus one parent, who is messaged once for both children.
        $this->assertCount(3, $this->sent);
        $this->assertContains([$parent->mobile, 'New material: Algebra past paper'], $this->sent);
        $this->assertSame(3, SmsRecipient::where('status', SmsRecipient::SENT)->count());
    }

    public function test_parents_only_and_selected_students(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(2);
        $parent = $this->parentOf($students[0]);
        $this->parentOf($students[1]);

        $this->actingAs($this->teacher())
            ->post("/teacher/classes/{$classroom->id}/sms", [
                'body' => 'Please check the homework',
                'audience' => 'parents',
                'student_ids' => [$students[0]->id],
            ])
            ->assertSessionHasNoErrors();

        $this->assertSame([[$parent->mobile, 'Please check the homework']], $this->sent);
    }

    public function test_accounts_without_a_mobile_number_are_skipped_and_recorded(): void
    {
        [$classroom] = $this->classroomWithStudents(1);
        $noMobile = User::factory()->withoutMobile()->create();
        $classroom->enrol($noMobile);

        $this->actingAs($this->teacher())
            ->post("/teacher/classes/{$classroom->id}/sms", [
                'body' => 'Hello',
                'audience' => 'students',
            ])
            ->assertSessionHasNoErrors();

        $this->assertCount(1, $this->sent);
        $this->assertDatabaseHas('sms_recipients', ['user_id' => $noMobile->id, 'status' => SmsRecipient::SKIPPED]);
    }

    public function test_a_provider_failure_is_recorded_and_the_rest_still_send(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(2);
        $students[0]->update(['mobile' => '7000000']);

        $this->actingAs($this->teacher())
            ->post("/teacher/classes/{$classroom->id}/sms", [
                'body' => 'Hello',
                'audience' => 'students',
            ])
            ->assertSessionHasNoErrors();

        $this->assertCount(1, $this->sent);
        $this->assertDatabaseHas('sms_recipients', [
            'user_id' => $students[0]->id,
            'status' => SmsRecipient::FAILED,
            'error' => 'Rejected by the provider',
        ]);
    }

    public function test_every_send_is_logged_with_its_text(): void
    {
        [$classroom] = $this->classroomWithStudents(1);

        $this->actingAs($this->teacher())
            ->post("/teacher/classes/{$classroom->id}/sms", ['body' => 'Hello class', 'audience' => 'students']);

        $message = SmsMessage::firstOrFail();

        $this->assertSame('Hello class', $message->body);
        $this->assertSame($classroom->id, $message->classroom_id);
        $this->assertSame(1, $message->recipients()->count());
    }

    public function test_students_cannot_send_sms(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(1);

        $this->actingAs($students[0])
            ->post("/teacher/classes/{$classroom->id}/sms", ['body' => 'Hello', 'audience' => 'students'])
            ->assertForbidden();

        $this->assertSame([], $this->sent);
    }

    public function test_notifying_about_limited_work_suggests_only_its_students(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(3);
        $work = $classroom->classWorks()->create([
            'title' => 'Catch-up sheet',
            'assigned_on' => now()->toDateString(),
            'due_on' => now()->addDay()->toDateString(),
        ]);
        $work->statuses()->create(['student_id' => $students[1]->id, 'status' => WorkStatus::Pending]);

        $this->actingAs($this->teacher())
            ->get("/teacher/classes/{$classroom->id}/sms?work={$work->id}")
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('draft.student_ids', [$students[1]->id])
                ->where('draft.related_id', $work->id)
                ->etc());
    }

    public function test_notifying_about_whole_class_work_suggests_the_whole_class(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(2);
        $work = $classroom->classWorks()->create([
            'title' => 'Worksheet',
            'assigned_on' => now()->toDateString(),
            'due_on' => now()->addDay()->toDateString(),
        ]);
        $students->each(fn (User $student) => $work->statuses()->create(['student_id' => $student->id, 'status' => WorkStatus::Pending]));

        $this->actingAs($this->teacher())
            ->get("/teacher/classes/{$classroom->id}/sms?work={$work->id}")
            ->assertInertia(fn (AssertableInertia $page) => $page->where('draft.student_ids', null)->etc());
    }

    public function test_the_log_names_who_was_skipped(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(2);
        $students[0]->update(['mobile' => null]);

        $teacher = $this->teacher();
        $this->actingAs($teacher)->post("/teacher/classes/{$classroom->id}/sms", [
            'body' => 'Hello',
            'audience' => 'students',
        ]);

        $this->actingAs($teacher)
            ->get("/teacher/classes/{$classroom->id}/sms")
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('log.0.skipped', [$students[0]->name])
                ->where('log.0.failed', [])
                ->etc());
    }
}
