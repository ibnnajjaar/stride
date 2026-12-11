<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\Classroom;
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
            ->get()
            ->map(fn (Classroom $classroom) => [
                ...$classroom->summary(),
                'students_count' => $classroom->students_count,
            ]);

        return Inertia::render('Teacher/Classes/Index', [
            'classes' => $classes->where('archived', false)->values(),
            'archivedClasses' => $classes->where('archived', true)->values(),
        ]);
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
