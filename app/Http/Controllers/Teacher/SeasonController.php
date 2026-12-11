<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\Classroom;
use App\Models\Season;
use App\Support\Ranking;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class SeasonController extends Controller
{
    public function index(Request $request, Classroom $classroom): Response
    {
        $current = $classroom->currentSeason();
        $seasons = $classroom->seasons()->latest('id')->get();
        $selected = $seasons->firstWhere('id', (int) $request->query('season')) ?? $current;

        return Inertia::render('Teacher/Seasons/Index', [
            'classroom' => $classroom->summary(),
            'seasons' => $seasons->map(fn (Season $season) => $season->summary())->values(),
            'selected' => $selected->summary(),
            'ranking' => Ranking::for($classroom, $selected),
            'suggestedName' => 'Season '.($seasons->count() + 1),
        ]);
    }

    /**
     * Close the open season and start a new one at zero.
     */
    public function store(Request $request, Classroom $classroom): RedirectResponse
    {
        abort_if($classroom->isArchived(), 403, 'This class is archived.');

        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
        ]);

        DB::transaction(function () use ($classroom, $data) {
            $classroom->seasons()->whereNull('ended_at')->update(['ended_at' => now()]);

            $classroom->seasons()->create([
                'name' => trim($data['name']),
                'started_at' => now(),
            ]);
        });

        return redirect()->route('teacher.classes.show', $classroom)
            ->with('success', "{$data['name']} has started. Everyone is back to zero.");
    }
}
