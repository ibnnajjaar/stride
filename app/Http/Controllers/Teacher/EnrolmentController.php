<?php

namespace App\Http\Controllers\Teacher;

use App\Enums\Role;
use App\Http\Controllers\Controller;
use App\Models\Classroom;
use App\Models\User;
use App\Support\Accounts;
use DateTimeInterface;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Common\Exception\OpenSpoutException;
use OpenSpout\Reader\XLSX\Options as XlsxOptions;
use OpenSpout\Reader\XLSX\Reader as XlsxReader;
use OpenSpout\Writer\XLSX\Writer as XlsxWriter;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class EnrolmentController extends Controller
{
    public function index(Classroom $classroom): Response
    {
        $students = $classroom->students()
            ->with('guardians:id,name')
            ->orderBy('name')
            ->get();

        $available = User::query()
            ->where('role', Role::Student)
            ->where('is_active', true)
            ->whereNotIn('id', $students->pluck('id'))
            ->orderBy('name')
            ->get(['id', 'name', 'username']);

        return Inertia::render('Teacher/Students/Index', [
            'classroom' => $classroom->summary(),
            'students' => $students->map(fn (User $student) => [
                'id' => $student->id,
                'name' => $student->name,
                'username' => $student->username,
                'mobile' => $student->mobile,
                'is_active' => $student->is_active,
                'parents' => $student->guardians->pluck('name')->values(),
            ]),
            'available' => $available,
        ]);
    }

    /**
     * Enrol students who already have an account.
     */
    public function store(Request $request, Classroom $classroom): RedirectResponse
    {
        abort_if($classroom->isArchived(), 403, 'This class is archived.');

        $data = $request->validate([
            'student_ids' => ['required', 'array', 'min:1'],
            'student_ids.*' => ['integer'],
        ]);

        $students = User::query()
            ->where('role', Role::Student)
            ->whereIn('id', $data['student_ids'])
            ->get();

        $students->each(fn (User $student) => $classroom->enrol($student));

        return back()->with('success', $students->count().' '.Str::plural('student', $students->count()).' added to the class.');
    }

    /**
     * Create a student account and enrol it in one step.
     */
    public function storeNew(Request $request, Classroom $classroom): RedirectResponse
    {
        abort_if($classroom->isArchived(), 403, 'This class is archived.');

        $data = $request->validate(Accounts::rules());

        [$student, $credentials] = Accounts::create(Role::Student, $data);
        $classroom->enrol($student);

        return back()
            ->with('success', "{$student->name} was created and added to the class.")
            ->with('credentials', [$credentials]);
    }

    /**
     * Create and enrol many students from a CSV or Excel (.xlsx) file with
     * the columns name, username and mobile (mobile is optional).
     */
    public function import(Request $request, Classroom $classroom): RedirectResponse
    {
        abort_if($classroom->isArchived(), 403, 'This class is archived.');

        $request->validate([
            'file' => ['required', 'file', 'mimes:csv,txt,xlsx', 'max:1024'],
        ], [
            'file.mimes' => 'Upload a CSV or Excel (.xlsx) file.',
        ]);

        $file = $request->file('file');

        try {
            $rows = $file->guessExtension() === 'xlsx'
                ? $this->readSpreadsheet($file->getRealPath())
                : $this->readCsv($file->getRealPath());
        } catch (OpenSpoutException) {
            return back()->with('error', 'The Excel file could not be read. Save it again as .xlsx or CSV and retry.');
        }

        if ($rows === []) {
            return back()->with('error', 'The file has no student rows.');
        }

        $errors = [];
        $seen = [];

        foreach ($rows as $line => $row) {
            $validator = Validator::make($row, Accounts::rules());

            if ($validator->fails()) {
                $errors[] = "Row {$line}: ".$validator->errors()->first();
            } elseif (in_array(Str::lower($row['username']), $seen, true)) {
                $errors[] = "Row {$line}: the username {$row['username']} appears twice in the file.";
            }

            $seen[] = Str::lower($row['username']);
        }

        if ($errors !== []) {
            return back()->with('error', 'Nothing was imported. '.implode(' ', array_slice($errors, 0, 5)));
        }

        $credentials = DB::transaction(function () use ($rows, $classroom) {
            $created = [];

            foreach ($rows as $row) {
                [$student, $login] = Accounts::create(Role::Student, $row);
                $classroom->enrol($student);
                $created[] = $login;
            }

            return $created;
        });

        return back()
            ->with('success', count($credentials).' '.Str::plural('student', count($credentials)).' imported.')
            ->with('credentials', $credentials);
    }

    public function destroy(Classroom $classroom, User $student): RedirectResponse
    {
        $classroom->unenrol($student);

        return back()->with('success', "{$student->name} was removed from the class. Their past records are kept.");
    }

    /**
     * Download an Excel template with the import columns.
     */
    public function template(): BinaryFileResponse
    {
        $path = tempnam(sys_get_temp_dir(), 'stride-template');

        $writer = new XlsxWriter;
        $writer->openToFile($path);
        $writer->addRow(Row::fromValues(['name', 'username', 'mobile']));
        $writer->close();

        return response()
            ->download($path, 'student-import-template.xlsx', [
                'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            ])
            ->deleteFileAfterSend();
    }

    /**
     * @return array<int, array{name: string, username: string, mobile: string}>
     */
    private function readCsv(string $path): array
    {
        $lines = [];
        $handle = fopen($path, 'r');
        $line = 0;

        while (($cells = fgetcsv($handle, null, ',', '"', '')) !== false) {
            $lines[++$line] = array_map(fn ($cell) => (string) $cell, $cells);
        }

        fclose($handle);

        return $this->studentRows($lines);
    }

    /**
     * Read the first sheet of an .xlsx file, keyed by spreadsheet row number.
     *
     * @return array<int, array{name: string, username: string, mobile: string}>
     */
    private function readSpreadsheet(string $path): array
    {
        $reader = new XlsxReader(new XlsxOptions(SHOULD_PRESERVE_EMPTY_ROWS: true));
        $reader->open($path);
        $lines = [];

        foreach ($reader->getSheetIterator() as $sheet) {
            foreach ($sheet->getRowIterator() as $line => $row) {
                $lines[$line] = array_map($this->cellText(...), $row->toArray());
            }

            break;
        }

        $reader->close();

        return $this->studentRows($lines);
    }

    /**
     * Turn a spreadsheet cell into text. Excel stores a mobile number typed
     * without a leading plus as a number, so whole numbers lose the ".0".
     */
    private function cellText(mixed $value): string
    {
        return match (true) {
            $value === null => '',
            is_float($value) && floor($value) === $value => number_format($value, 0, '', ''),
            $value instanceof DateTimeInterface => $value->format('Y-m-d'),
            is_scalar($value) => (string) $value,
            default => '',
        };
    }

    /**
     * Map raw rows of cells to student rows, skipping a header row and blank rows.
     *
     * @param  array<int, list<string>>  $lines
     * @return array<int, array{name: string, username: string, mobile: string}>
     */
    private function studentRows(array $lines): array
    {
        $rows = [];

        foreach ($lines as $line => $cells) {
            $cells = array_map(fn (string $cell) => trim($cell), $cells);

            if ($line === array_key_first($lines) && $cells !== []) {
                // Strip a UTF-8 byte order mark and skip a header row.
                $cells[0] = preg_replace('/^\xEF\xBB\xBF/', '', $cells[0]);

                if (Str::lower($cells[0]) === 'name') {
                    continue;
                }
            }

            if (implode('', $cells) === '') {
                continue;
            }

            $rows[$line] = [
                'name' => $cells[0] ?? '',
                'username' => $cells[1] ?? '',
                'mobile' => $cells[2] ?? '',
            ];
        }

        return $rows;
    }
}
