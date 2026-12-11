<?php

namespace App\Http\Controllers\Teacher;

use App\Enums\WorkStatus;
use App\Http\Controllers\Controller;
use App\Models\Classroom;
use App\Models\ClassWork;
use App\Models\ClassWorkStatus;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ClassWorkController extends Controller
{
    private const MAX_LINKS = 10;

    private const MAX_ATTACHMENTS = 10;

    public function index(Classroom $classroom): Response
    {
        $works = $classroom->classWorks()
            ->with('attachments')
            ->withCount([
                'statuses',
                'statuses as pending_count' => fn ($query) => $query->where('status', WorkStatus::Pending->value),
                'statuses as done_count' => fn ($query) => $query->whereIn('status', [
                    WorkStatus::Complete->value,
                    WorkStatus::CompleteLate->value,
                ]),
            ])
            ->orderByDesc('due_on')
            ->orderByDesc('id')
            ->get();

        return Inertia::render('Teacher/Works/Index', [
            'classroom' => $classroom->summary(),
            'works' => $works->map(fn (ClassWork $work) => [
                ...$work->summary(),
                'assigned_count' => $work->statuses_count,
                'pending_count' => $work->pending_count,
                'done_count' => $work->done_count,
            ]),
            'students' => $classroom->students()->orderBy('name')->get(['users.id', 'users.name']),
            'today' => now()->toDateString(),
        ]);
    }

    public function store(Request $request, Classroom $classroom): RedirectResponse
    {
        abort_if($classroom->isArchived(), 403, 'This class is archived.');

        $data = $request->validate([
            ...$this->rules(),
            'student_ids' => ['nullable', 'array'],
            'student_ids.*' => ['integer'],
        ]);

        $students = $classroom->students()
            ->when(! empty($data['student_ids']), fn ($query) => $query->whereIn('users.id', $data['student_ids']))
            ->pluck('users.id');

        $work = DB::transaction(function () use ($request, $classroom, $data, $students) {
            $work = $classroom->classWorks()->create([
                'title' => $data['title'],
                'description' => $data['description'] ?? null,
                'assigned_on' => $data['assigned_on'],
                'due_on' => $data['due_on'],
                'links' => $this->cleanLinks($data['links'] ?? []),
            ]);

            $this->storeAttachments($request, $work);

            foreach ($students as $studentId) {
                $work->statuses()->create([
                    'student_id' => $studentId,
                    'status' => WorkStatus::Pending,
                ]);
            }

            return $work;
        });

        return redirect()->route('teacher.works.show', $work)
            ->with('success', 'Class work assigned to '.$students->count().' students.');
    }

    public function show(ClassWork $work): Response
    {
        $work->load(['classroom', 'attachments', 'statuses.student:id,name']);

        return Inertia::render('Teacher/Works/Show', [
            'classroom' => $work->classroom->summary(),
            'work' => $work->summary(),
            'statuses' => $work->statuses
                ->sortBy(fn (ClassWorkStatus $status) => $status->student?->name)
                ->values()
                ->map(fn (ClassWorkStatus $status) => [
                    'student_id' => $status->student_id,
                    'name' => $status->student?->name,
                    'status' => $status->status->value,
                    'remark' => $status->remark,
                ]),
            'statusOptions' => array_map(
                fn (WorkStatus $status) => ['value' => $status->value, 'label' => $status->label()],
                WorkStatus::cases(),
            ),
        ]);
    }

    public function update(Request $request, ClassWork $work): RedirectResponse
    {
        $data = $request->validate([
            ...$this->rules(),
            'remove_attachment_ids' => ['nullable', 'array'],
            'remove_attachment_ids.*' => ['integer'],
        ]);

        DB::transaction(function () use ($request, $work, $data) {
            $work->update([
                'title' => $data['title'],
                'description' => $data['description'] ?? null,
                'assigned_on' => $data['assigned_on'],
                'due_on' => $data['due_on'],
                'links' => $this->cleanLinks($data['links'] ?? []),
            ]);

            if (! empty($data['remove_attachment_ids'])) {
                $work->attachments()->whereIn('id', $data['remove_attachment_ids'])->get()->each->delete();
            }

            $this->storeAttachments($request, $work);
        });

        return back()->with('success', 'Class work saved.');
    }

    public function destroy(ClassWork $work): RedirectResponse
    {
        $classroomId = $work->classroom_id;

        $work->deleteAttachments();
        $work->delete();

        return redirect()->route('teacher.works.index', $classroomId)
            ->with('success', 'Class work deleted.');
    }

    /**
     * Save the status and remark of several students at once.
     */
    public function updateStatuses(Request $request, ClassWork $work): RedirectResponse
    {
        $data = $request->validate([
            'statuses' => ['required', 'array', 'min:1'],
            'statuses.*.student_id' => ['required', 'integer'],
            'statuses.*.status' => ['required', Rule::in(WorkStatus::values())],
            'statuses.*.remark' => ['nullable', 'string', 'max:500'],
        ]);

        $existing = $work->statuses()->get()->keyBy('student_id');
        $changed = 0;

        DB::transaction(function () use ($data, $existing, $request, &$changed) {
            foreach ($data['statuses'] as $row) {
                $status = $existing->get($row['student_id']);

                if (! $status) {
                    continue;
                }

                $status->fill([
                    'status' => $row['status'],
                    'remark' => $row['remark'] ?? null,
                ]);

                if ($status->isDirty()) {
                    $status->marked_at = now();
                    $status->marked_by = $request->user()->id;
                    $status->save();
                    $changed++;
                }
            }
        });

        return back()->with('success', $changed === 0 ? 'Nothing changed.' : "Saved {$changed} ".($changed === 1 ? 'student' : 'students').'.');
    }

    /**
     * @return array<string, list<mixed>>
     */
    private function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:5000'],
            'assigned_on' => ['required', 'date'],
            'due_on' => ['required', 'date', 'after_or_equal:assigned_on'],
            'links' => ['nullable', 'array', 'max:'.self::MAX_LINKS],
            'links.*' => ['nullable', 'url', 'max:2000'],
            'attachments' => ['nullable', 'array', 'max:'.self::MAX_ATTACHMENTS],
            'attachments.*' => ['file', 'max:20480'],
        ];
    }

    /**
     * Drops blank and repeated links, keeping the teacher's order.
     *
     * @param  array<int, string|null>  $links
     * @return list<string>
     */
    private function cleanLinks(array $links): array
    {
        return array_values(array_unique(array_filter(array_map('trim', array_map('strval', $links)))));
    }

    private function storeAttachments(Request $request, ClassWork $work): void
    {
        foreach ($request->file('attachments', []) as $file) {
            $work->attachments()->create([
                'path' => $file->store('class-works', 'local'),
                'name' => $file->getClientOriginalName(),
                'size' => $file->getSize(),
            ]);
        }
    }
}
