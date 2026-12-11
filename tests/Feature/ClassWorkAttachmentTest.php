<?php

namespace Tests\Feature;

use App\Enums\WorkStatus;
use App\Models\ClassWork;
use App\Models\ClassWorkAttachment;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class ClassWorkAttachmentTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('local');
    }

    public function test_a_class_work_takes_several_files_and_links(): void
    {
        [$classroom] = $this->classroomWithStudents(1);

        $this->actingAs($this->teacher())
            ->post("/teacher/classes/{$classroom->id}/works", $this->payload([
                'links' => ['https://example.com/a', '', 'https://example.com/b', 'https://example.com/a'],
                'attachments' => [
                    UploadedFile::fake()->create('worksheet.pdf', 100, 'application/pdf'),
                    UploadedFile::fake()->create('answers.docx', 50),
                ],
            ]))
            ->assertSessionHasNoErrors();

        $work = ClassWork::firstOrFail();

        $this->assertSame(['https://example.com/a', 'https://example.com/b'], $work->links);
        $this->assertSame(['worksheet.pdf', 'answers.docx'], $work->attachments->pluck('name')->all());
        $work->attachments->each(fn (ClassWorkAttachment $attachment) => Storage::disk('local')->assertExists($attachment->path));
    }

    public function test_links_must_be_web_addresses_and_files_at_most_20_mb(): void
    {
        [$classroom] = $this->classroomWithStudents(1);

        $this->actingAs($this->teacher())
            ->post("/teacher/classes/{$classroom->id}/works", $this->payload([
                'links' => ['not a link'],
                'attachments' => [UploadedFile::fake()->create('huge.pdf', 20481)],
            ]))
            ->assertSessionHasErrors(['links.0', 'attachments.0']);

        $this->assertSame(0, ClassWork::count());
    }

    public function test_editing_adds_and_removes_files_and_replaces_links(): void
    {
        [$classroom] = $this->classroomWithStudents(1);
        $teacher = $this->teacher();

        $this->actingAs($teacher)->post("/teacher/classes/{$classroom->id}/works", $this->payload([
            'links' => ['https://example.com/old'],
            'attachments' => [
                UploadedFile::fake()->create('keep.pdf', 10),
                UploadedFile::fake()->create('drop.pdf', 10),
            ],
        ]));

        $work = ClassWork::firstOrFail();
        $drop = $work->attachments->firstWhere('name', 'drop.pdf');

        $this->actingAs($teacher)
            ->post("/teacher/works/{$work->id}", $this->payload([
                'links' => ['https://example.com/new'],
                'remove_attachment_ids' => [$drop->id],
                'attachments' => [UploadedFile::fake()->create('extra.pdf', 10)],
            ]))
            ->assertSessionHasNoErrors();

        $work->refresh();

        $this->assertSame(['https://example.com/new'], $work->links);
        $this->assertSame(['keep.pdf', 'extra.pdf'], $work->attachments->pluck('name')->all());
        Storage::disk('local')->assertMissing($drop->path);
    }

    public function test_leaving_out_links_clears_them(): void
    {
        [$classroom] = $this->classroomWithStudents(1);
        $work = $classroom->classWorks()->create($this->payload(['links' => ['https://example.com/a']]));

        $this->actingAs($this->teacher())
            ->post("/teacher/works/{$work->id}", $this->payload())
            ->assertSessionHasNoErrors();

        $this->assertSame([], $work->refresh()->links);
    }

    public function test_deleting_a_class_work_deletes_its_files(): void
    {
        [$classroom] = $this->classroomWithStudents(1);
        $teacher = $this->teacher();

        $this->actingAs($teacher)->post("/teacher/classes/{$classroom->id}/works", $this->payload([
            'attachments' => [UploadedFile::fake()->create('worksheet.pdf', 10)],
        ]));

        $attachment = ClassWorkAttachment::firstOrFail();

        $this->actingAs($teacher)->delete("/teacher/works/{$attachment->class_work_id}")->assertRedirect();

        Storage::disk('local')->assertMissing($attachment->path);
        $this->assertSame(0, ClassWorkAttachment::count());
    }

    public function test_only_assigned_students_and_their_parents_download_attachments(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(2);

        $this->actingAs($this->teacher())
            ->post("/teacher/classes/{$classroom->id}/works", $this->payload([
                'student_ids' => [$students[0]->id],
                'attachments' => [
                    UploadedFile::fake()->create('worksheet.pdf', 100, 'application/pdf'),
                    UploadedFile::fake()->create('answers.pdf', 100, 'application/pdf'),
                ],
            ]))
            ->assertSessionHasNoErrors();

        $work = ClassWork::firstOrFail();

        foreach ($work->attachments as $attachment) {
            $url = "/works/{$work->id}/attachments/{$attachment->id}";

            $this->actingAs($students[0])->get($url)->assertOk()->assertDownload($attachment->name);
            $this->actingAs($this->parentOf($students[0]))->get($url)->assertOk();
            $this->actingAs($students[1])->get($url)->assertForbidden();
        }
    }

    public function test_an_attachment_cannot_be_fetched_through_another_work(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(1);
        $teacher = $this->teacher();

        $mine = $classroom->classWorks()->create($this->payload());
        $mine->statuses()->create(['student_id' => $students[0]->id, 'status' => WorkStatus::Pending]);

        $this->actingAs($teacher)->post("/teacher/classes/{$classroom->id}/works", $this->payload([
            'title' => 'Not assigned to them',
            'student_ids' => [],
            'attachments' => [UploadedFile::fake()->create('secret.pdf', 10)],
        ]));
        ClassWork::where('title', 'Not assigned to them')->firstOrFail()->statuses()->delete();
        $attachment = ClassWorkAttachment::firstOrFail();

        $this->actingAs($students[0])
            ->get("/works/{$mine->id}/attachments/{$attachment->id}")
            ->assertNotFound();
    }

    public function test_the_student_page_lists_every_link_and_file(): void
    {
        [$classroom, $students] = $this->classroomWithStudents(1);

        $this->actingAs($this->teacher())->post("/teacher/classes/{$classroom->id}/works", $this->payload([
            'links' => ['https://example.com/a', 'https://example.com/b'],
            'attachments' => [UploadedFile::fake()->create('worksheet.pdf', 10)],
        ]));

        $work = ClassWork::firstOrFail();

        $this->actingAs($students[0])
            ->get("/students/{$students[0]->id}/classes/{$classroom->id}/works/{$work->id}")
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('work.links', ['https://example.com/a', 'https://example.com/b'])
                ->has('work.attachments', 1)
                ->where('work.attachments.0.name', 'worksheet.pdf')
                ->etc());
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
}
