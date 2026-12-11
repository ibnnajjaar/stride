<?php

namespace App\Http\Controllers\Portal;

use App\Enums\WorkStatus;
use App\Http\Controllers\Controller;
use App\Models\Classroom;
use App\Models\ClassWork;
use App\Models\ClassWorkStatus;
use App\Models\Material;
use App\Models\Season;
use App\Models\User;
use App\Support\Ranking;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

class PortalController extends Controller
{
    /**
     * The classes this student, or this parent's children, belong to.
     */
    public function home(Request $request): Response|RedirectResponse
    {
        $viewer = $request->user();

        $students = $viewer->isStudent()
            ? collect([$viewer])
            : $viewer->children()->orderBy('name')->get();

        $students->each->load(['classrooms' => fn ($query) => $query->orderBy('name')]);

        $contexts = $students->flatMap(fn (User $student) => $student->classrooms->map(fn (Classroom $classroom) => [
            'student' => ['id' => $student->id, 'name' => $student->name],
            'classroom' => $classroom->summary(),
        ]))->values();

        if ($contexts->count() === 1) {
            return redirect()->route('portal.ranking', [
                $contexts[0]['student']['id'],
                $contexts[0]['classroom']['id'],
            ]);
        }

        return Inertia::render('Portal/Home', [
            'contexts' => $contexts,
        ]);
    }

    public function ranking(Request $request, User $student, Classroom $classroom): Response
    {
        $this->authorise($request, $student, $classroom);

        [$seasons, $season] = $this->seasons($request, $classroom);

        return Inertia::render('Portal/Ranking', [
            ...$this->context($request, $student, $classroom),
            'seasons' => $seasons,
            'season' => $season->summary(),
            'ranking' => Ranking::for($classroom, $season),
        ]);
    }

    public function coins(Request $request, User $student, Classroom $classroom): Response
    {
        $this->authorise($request, $student, $classroom);

        [$seasons, $season] = $this->seasons($request, $classroom);
        $entries = Ranking::history($season, $student);

        return Inertia::render('Portal/Coins', [
            ...$this->context($request, $student, $classroom),
            'seasons' => $seasons,
            'season' => $season->summary(),
            'entries' => $entries,
            'total' => $entries[0]['running_total'] ?? 0,
        ]);
    }

    public function works(Request $request, User $student, Classroom $classroom): Response
    {
        $this->authorise($request, $student, $classroom);

        $statuses = ClassWorkStatus::query()
            ->where('student_id', $student->id)
            ->whereHas('classWork', fn ($query) => $query->where('classroom_id', $classroom->id))
            ->with('classWork')
            ->get()
            ->sortByDesc(fn (ClassWorkStatus $status) => $status->classWork->due_on->timestamp)
            ->values();

        return Inertia::render('Portal/Works', [
            ...$this->context($request, $student, $classroom),
            'works' => $statuses->map(fn (ClassWorkStatus $status) => $this->workRow($status)),
        ]);
    }

    public function work(Request $request, User $student, Classroom $classroom, ClassWork $work): Response
    {
        $this->authorise($request, $student, $classroom);
        abort_unless($work->classroom_id === $classroom->id, 404);

        $status = $work->statuses()->where('student_id', $student->id)->firstOrFail();
        $status->setRelation('classWork', $work);

        return Inertia::render('Portal/Work', [
            ...$this->context($request, $student, $classroom),
            'work' => [
                ...$this->workRow($status),
                'description' => $work->description,
                'links' => $work->links ?? [],
                'attachments' => $work->attachments->map->summary()->values()->all(),
            ],
        ]);
    }

    public function materials(Request $request, User $student, Classroom $classroom): Response
    {
        $this->authorise($request, $student, $classroom);

        $materials = $classroom->materials()
            ->where('is_hidden', false)
            ->latest('materials.id')
            ->get();

        return Inertia::render('Portal/Materials', [
            ...$this->context($request, $student, $classroom),
            'materials' => $materials->map(fn (Material $material) => $material->summary()),
        ]);
    }

    /**
     * The viewer must be the student or one of their parents, and the
     * student must be enrolled in the class.
     */
    private function authorise(Request $request, User $student, Classroom $classroom): void
    {
        abort_unless($student->isStudent(), 404);
        abort_unless(in_array($student->id, $request->user()->accessibleStudentIds(), true), 403);
        abort_unless($student->classrooms()->whereKey($classroom->id)->exists(), 403);
    }

    /**
     * @return array<string, mixed>
     */
    private function context(Request $request, User $student, Classroom $classroom): array
    {
        return [
            'student' => ['id' => $student->id, 'name' => $student->name],
            'classroom' => $classroom->summary(),
            'isOwn' => $request->user()->id === $student->id,
        ];
    }

    /**
     * @return array{0: Collection<int, array<string, mixed>>, 1: Season}
     */
    private function seasons(Request $request, Classroom $classroom): array
    {
        $current = $classroom->currentSeason();
        $seasons = $classroom->seasons()->latest('id')->get();
        $selected = $seasons->firstWhere('id', (int) $request->query('season')) ?? $current;

        return [$seasons->map(fn (Season $season) => $season->summary())->values(), $selected];
    }

    /**
     * @return array<string, mixed>
     */
    private function workRow(ClassWorkStatus $status): array
    {
        $work = $status->classWork;

        return [
            'id' => $work->id,
            'title' => $work->title,
            'assigned_on' => $work->assigned_on->toDateString(),
            'due_on' => $work->due_on->toDateString(),
            'status' => $status->status->value,
            'status_label' => $status->status->label(),
            'overdue' => $status->status === WorkStatus::Pending && $work->due_on->isBefore(today()),
            'remark' => $status->remark,
        ];
    }
}
