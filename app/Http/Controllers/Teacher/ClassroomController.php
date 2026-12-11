<?php

namespace App\Http\Controllers\Teacher;

use App\Enums\WorkStatus;
use App\Http\Controllers\Controller;
use App\Models\Classroom;
use App\Models\ClassWorkStatus;
use App\Models\CoinEntry;
use App\Models\Season;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ClassroomController extends Controller
{
    public function index(): Response
    {
        $classes = Classroom::query()
            ->withCount('students')
            ->orderBy('name')
            ->get();

        $stats = $this->stats($classes->where(fn (Classroom $classroom) => ! $classroom->isArchived())->pluck('id')->all());

        $classes = $classes->map(fn (Classroom $classroom) => [
            ...$classroom->summary(),
            'students_count' => $classroom->students_count,
            ...($stats[$classroom->id] ?? ['to_check' => 0, 'coins_today' => 0, 'leader' => null]),
        ]);

        return Inertia::render('Teacher/Classes/Index', [
            'classes' => $classes->where('archived', false)->values(),
            'archivedClasses' => $classes->where('archived', true)->values(),
        ]);
    }

    /**
     * At-a-glance figures for each active class: statuses still pending on
     * works that are due, coins given today, and the current season leader.
     *
     * @param  list<int>  $classroomIds
     * @return array<int, array{to_check: int, coins_today: int, leader: array{id: int, name: string, total: int}|null}>
     */
    private function stats(array $classroomIds): array
    {
        if ($classroomIds === []) {
            return [];
        }

        $toCheck = ClassWorkStatus::query()
            ->join('class_works', 'class_works.id', '=', 'class_work_statuses.class_work_id')
            ->whereIn('class_works.classroom_id', $classroomIds)
            ->where('class_work_statuses.status', WorkStatus::Pending->value)
            ->whereDate('class_works.due_on', '<=', today())
            ->selectRaw('class_works.classroom_id, COUNT(*) as total')
            ->groupBy('class_works.classroom_id')
            ->pluck('total', 'classroom_id');

        $coinsToday = CoinEntry::query()
            ->whereIn('classroom_id', $classroomIds)
            ->whereNull('cancelled_at')
            ->where('amount', '>', 0)
            ->whereDate('entry_date', today())
            ->selectRaw('classroom_id, SUM(amount) as total')
            ->groupBy('classroom_id')
            ->pluck('total', 'classroom_id');

        $openSeasonIds = Season::query()
            ->whereIn('classroom_id', $classroomIds)
            ->whereNull('ended_at')
            ->pluck('id');

        $leaders = CoinEntry::query()
            ->whereIn('season_id', $openSeasonIds)
            ->whereNull('cancelled_at')
            ->selectRaw('classroom_id, student_id, SUM(amount) as total')
            ->groupBy('classroom_id', 'student_id')
            ->get()
            ->groupBy('classroom_id')
            ->map(fn ($rows) => $rows->sortByDesc('total')->first())
            ->filter(fn ($row) => $row->total > 0);

        $names = User::query()->whereIn('id', $leaders->pluck('student_id'))->pluck('name', 'id');

        $stats = [];

        foreach ($classroomIds as $id) {
            $leader = $leaders->get($id);

            $stats[$id] = [
                'to_check' => (int) ($toCheck[$id] ?? 0),
                'coins_today' => (int) ($coinsToday[$id] ?? 0),
                'leader' => $leader ? ['id' => (int) $leader->student_id, 'name' => $names[$leader->student_id] ?? '', 'total' => (int) $leader->total] : null,
            ];
        }

        return $stats;
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
        ]);

        $classroom = Classroom::create(['name' => trim($data['name'])]);
        $classroom->currentSeason();

        return redirect()->route('teacher.classes.show', $classroom)
            ->with('success', 'Class created. Add students to get started.');
    }

    public function update(Request $request, Classroom $classroom): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
        ]);

        $classroom->update(['name' => trim($data['name'])]);

        return back()->with('success', 'Class renamed.');
    }

    public function toggleArchive(Classroom $classroom): RedirectResponse
    {
        $classroom->update([
            'archived_at' => $classroom->isArchived() ? null : now(),
        ]);

        return back()->with('success', $classroom->isArchived() ? 'Class archived.' : 'Class restored.');
    }
}
