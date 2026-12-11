<?php

namespace Tests\Feature;

use App\Enums\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Reader\XLSX\Reader as XlsxReader;
use OpenSpout\Writer\XLSX\Writer as XlsxWriter;
use Tests\TestCase;

class StudentImportTest extends TestCase
{
    use RefreshDatabase;

    public function test_the_teacher_imports_students_from_an_excel_file(): void
    {
        [$classroom] = $this->classroomWithStudents(0);

        $file = $this->xlsx([
            ['name', 'username', 'mobile'],
            ['Aisha Ali', 'aisha.ali', 7771234],
            [],
            ['Hassan Musa', 'Hassan-M', ''],
        ]);

        $this->actingAs($this->teacher())
            ->post("/teacher/classes/{$classroom->id}/students/import", ['file' => $file])
            ->assertSessionHas('success', '2 students imported.')
            ->assertSessionHas('credentials', fn (array $credentials) => count($credentials) === 2);

        $aisha = User::where('username', 'aisha.ali')->firstOrFail();

        $this->assertSame(Role::Student, $aisha->role);
        $this->assertSame('7771234', $aisha->mobile);
        $this->assertNull(User::where('username', 'hassan-m')->firstOrFail()->mobile);
        $this->assertEqualsCanonicalizing(['aisha.ali', 'hassan-m'], $classroom->students()->pluck('username')->all());
    }

    public function test_an_excel_file_with_an_invalid_row_imports_nothing_and_names_the_row(): void
    {
        [$classroom] = $this->classroomWithStudents(0);
        $users = User::count();

        $file = $this->xlsx([
            ['name', 'username', 'mobile'],
            ['Aisha Ali', 'aisha.ali', '7771234'],
            [],
            ['Bad Name', 'no spaces allowed', ''],
        ]);

        $this->actingAs($this->teacher())
            ->post("/teacher/classes/{$classroom->id}/students/import", ['file' => $file])
            ->assertSessionHas('error', fn (string $error) => str_starts_with($error, 'Nothing was imported.')
                && str_contains($error, 'Row 4:'));

        $this->assertSame($users + 1, User::count(), 'Only the teacher account should have been added.');
        $this->assertSame(0, $classroom->students()->count());
    }

    public function test_a_csv_file_still_imports(): void
    {
        [$classroom] = $this->classroomWithStudents(0);

        $file = UploadedFile::fake()->createWithContent('students.csv', "name,username,mobile\nAisha Ali,aisha.ali,7771234\n");

        $this->actingAs($this->teacher())
            ->post("/teacher/classes/{$classroom->id}/students/import", ['file' => $file])
            ->assertSessionHas('success', '1 student imported.');

        $this->assertSame(['aisha.ali'], $classroom->students()->pluck('username')->all());
    }

    public function test_other_file_types_are_rejected(): void
    {
        [$classroom] = $this->classroomWithStudents(0);

        $this->actingAs($this->teacher())
            ->post("/teacher/classes/{$classroom->id}/students/import", [
                'file' => UploadedFile::fake()->create('students.pdf', 10, 'application/pdf'),
            ])
            ->assertSessionHasErrors('file');
    }

    public function test_the_teacher_downloads_the_import_template(): void
    {
        $response = $this->actingAs($this->teacher())
            ->get('/teacher/students/import-template')
            ->assertOk()
            ->assertDownload('student-import-template.xlsx');

        $reader = new XlsxReader;
        $reader->open($response->getFile()->getPathname());

        foreach ($reader->getSheetIterator() as $sheet) {
            foreach ($sheet->getRowIterator() as $row) {
                $this->assertSame(['name', 'username', 'mobile'], $row->toArray());

                break 2;
            }
        }

        $reader->close();
    }

    public function test_students_cannot_download_the_import_template(): void
    {
        [, $students] = $this->classroomWithStudents(1);

        $this->actingAs($students->first())
            ->get('/teacher/students/import-template')
            ->assertForbidden();
    }

    /**
     * @param  list<list<string|int>>  $rows
     */
    private function xlsx(array $rows): UploadedFile
    {
        $path = tempnam(sys_get_temp_dir(), 'import').'.xlsx';

        $writer = new XlsxWriter;
        $writer->openToFile($path);

        foreach ($rows as $values) {
            $writer->addRow(Row::fromValues($values));
        }

        $writer->close();

        return new UploadedFile($path, 'students.xlsx', null, null, true);
    }
}
