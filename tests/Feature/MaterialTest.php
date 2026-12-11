<?php

namespace Tests\Feature;

use App\Models\Material;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class MaterialTest extends TestCase
{
    use RefreshDatabase;

    public function test_the_teacher_adds_a_link(): void
    {
        [$classroom] = $this->classroomWithStudents(1);

        $this->actingAs($this->teacher())
            ->post("/teacher/classes/{$classroom->id}/materials", [
                'kind' => 'link',
                'title' => 'Algebra video',
                'type' => 'Video',
                'url' => 'https://example.com/algebra',
            ])
            ->assertSessionHasNoErrors();

        $material = Material::firstOrFail();

        $this->assertSame('link', $material->kind);
        $this->assertSame([$classroom->id], $material->classrooms()->pluck('classrooms.id')->all());
    }

    public function test_a_link_material_needs_a_valid_address(): void
    {
        [$classroom] = $this->classroomWithStudents(1);

        $this->actingAs($this->teacher())
            ->post("/teacher/classes/{$classroom->id}/materials", [
                'kind' => 'link',
                'title' => 'Algebra video',
                'type' => 'Video',
                'url' => 'not a link',
            ])
            ->assertSessionHasErrors('url');
    }

    public function test_an_uploaded_file_is_shared_with_several_classes_and_downloaded_by_their_students(): void
    {
        Storage::fake('local');

        [$classroom, $students] = $this->classroomWithStudents(1);
        [$second, $secondStudents] = $this->classroomWithStudents(1, 'Grade 10 Maths');
        [, $outsiders] = $this->classroomWithStudents(1, 'Grade 8 Maths');

        $this->actingAs($this->teacher())
            ->post("/teacher/classes/{$classroom->id}/materials", [
                'kind' => 'file',
                'title' => 'Past paper 2024',
                'type' => 'Past paper',
                'topic' => 'Algebra',
                'file' => UploadedFile::fake()->create('paper.pdf', 200, 'application/pdf'),
                'classroom_ids' => [$second->id],
            ])
            ->assertSessionHasNoErrors();

        $material = Material::firstOrFail();

        Storage::disk('local')->assertExists($material->file_path);
        $this->assertSame(2, $material->classrooms()->count());

        $url = "/materials/{$material->id}/download";

        $this->actingAs($students[0])->get($url)->assertOk();
        $this->actingAs($secondStudents[0])->get($url)->assertOk();
        $this->actingAs($this->parentOf($students[0]))->get($url)->assertOk();
        $this->actingAs($outsiders[0])->get($url)->assertForbidden();
    }

    public function test_files_cannot_be_downloaded_without_signing_in(): void
    {
        $material = Material::create([
            'title' => 'Notes', 'type' => 'Notes', 'kind' => 'file',
            'file_path' => 'materials/notes.pdf', 'file_name' => 'notes.pdf', 'file_size' => 10,
        ]);

        $this->get("/materials/{$material->id}/download")->assertRedirect('/login');
    }

    public function test_hidden_materials_disappear_for_students_but_not_for_the_teacher(): void
    {
        Storage::fake('local');
        Storage::disk('local')->put('materials/notes.pdf', 'content');

        [$classroom, $students] = $this->classroomWithStudents(1);
        $teacher = $this->teacher();

        $material = Material::create([
            'title' => 'Notes', 'type' => 'Notes', 'kind' => 'file',
            'file_path' => 'materials/notes.pdf', 'file_name' => 'notes.pdf', 'file_size' => 7,
        ]);
        $material->classrooms()->attach($classroom->id);

        $this->actingAs($teacher)
            ->post("/teacher/materials/{$material->id}/toggle-hidden")
            ->assertSessionHasNoErrors();

        $this->actingAs($students[0])
            ->get("/students/{$students[0]->id}/classes/{$classroom->id}/materials")
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->has('materials', 0)->etc());

        $this->actingAs($students[0])->get("/materials/{$material->id}/download")->assertNotFound();
        $this->actingAs($teacher)->get("/materials/{$material->id}/download")->assertOk();
    }

    public function test_deleting_a_material_removes_its_file(): void
    {
        Storage::fake('local');
        Storage::disk('local')->put('materials/notes.pdf', 'content');

        $material = Material::create([
            'title' => 'Notes', 'type' => 'Notes', 'kind' => 'file',
            'file_path' => 'materials/notes.pdf', 'file_name' => 'notes.pdf', 'file_size' => 7,
        ]);

        $this->actingAs($this->teacher())
            ->delete("/teacher/materials/{$material->id}")
            ->assertSessionHasNoErrors();

        Storage::disk('local')->assertMissing('materials/notes.pdf');
        $this->assertSame(0, Material::count());
    }

    public function test_a_material_shared_only_with_archived_classes_cannot_be_changed(): void
    {
        [$classroom] = $this->classroomWithStudents(1);
        $classroom->update(['archived_at' => now()]);
        $teacher = $this->teacher();

        $material = Material::create(['title' => 'Video', 'type' => 'Video', 'kind' => 'link', 'url' => 'https://example.com']);
        $material->classrooms()->attach($classroom->id);

        $this->actingAs($teacher)
            ->put("/teacher/materials/{$material->id}", ['title' => 'Renamed', 'type' => 'Video', 'url' => 'https://example.com'])
            ->assertForbidden();
        $this->actingAs($teacher)->post("/teacher/materials/{$material->id}/toggle-hidden")->assertForbidden();
        $this->actingAs($teacher)->delete("/teacher/materials/{$material->id}")->assertForbidden();

        $this->assertSame('Video', $material->fresh()->title);
        $this->assertFalse($material->fresh()->is_hidden);
    }

    public function test_a_material_still_shared_with_an_active_class_can_be_changed(): void
    {
        [$archived] = $this->classroomWithStudents(1, 'Old class');
        [$active] = $this->classroomWithStudents(1, 'New class');
        $archived->update(['archived_at' => now()]);

        $material = Material::create(['title' => 'Video', 'type' => 'Video', 'kind' => 'link', 'url' => 'https://example.com']);
        $material->classrooms()->attach([$archived->id, $active->id]);

        $this->actingAs($this->teacher())
            ->post("/teacher/materials/{$material->id}/toggle-hidden")
            ->assertSessionHasNoErrors();

        $this->assertTrue($material->fresh()->is_hidden);
    }
}
