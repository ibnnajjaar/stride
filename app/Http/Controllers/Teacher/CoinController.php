<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Classroom;
use App\Models\CoinEntry;
use App\Models\CoinReason;
use App\Models\Season;
use App\Models\User;
use App\Support\Ranking;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\URL;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class CoinController extends Controller
{
    public function show(Classroom $classroom): Response
    {
        $season = $classroom->currentSeason();

        $recent = CoinEntry::query()
            ->with('student:id,name')
            ->where('season_id', $season->id)
            ->latest('id')
            ->limit(12)
            ->get()
            ->map(fn (CoinEntry $entry) => [
                'id' => $entry->id,
                'student_id' => $entry->student_id,
                'student' => $entry->student?->name,
                'date' => $entry->entry_date->toDateString(),
                'amount' => $entry->amount,
                'reason' => $entry->reason,
                'cancelled' => $entry->isCancelled(),
            ]);

        return Inertia::render('Teacher/Coins/Show', [
            'classroom' => $classroom->summary(),
            'season' => $season->summary(),
            'ranking' => Ranking::for($classroom, $season),
            'reasons' => CoinReason::query()
                ->where('is_active', true)
                ->orderByDesc('amount')
                ->orderBy('label')
                ->get(['id', 'label', 'amount']),
            'recent' => $recent,
            'today' => now()->toDateString(),
        ]);
    }

    public function store(Request $request, Classroom $classroom): RedirectResponse
    {
        abort_if($classroom->isArchived(), 403, 'This class is archived.');

        $data = $request->validate([
            'student_ids' => ['required', 'array', 'min:1'],
            'student_ids.*' => ['integer'],
            'coin_reason_id' => ['nullable', 'integer', 'exists:coin_reasons,id'],
            'amount' => ['nullable', 'required_without:coin_reason_id', 'integer', 'between:-1000,1000', 'not_in:0'],
            'reason' => ['nullable', 'required_without:coin_reason_id', 'string', 'max:255'],
            'note' => ['nullable', 'string', 'max:500'],
            'entry_date' => ['required', 'date', 'before_or_equal:today'],
        ]);

        $preset = isset($data['coin_reason_id']) ? CoinReason::find($data['coin_reason_id']) : null;
        $amount = (int) ($data['amount'] ?? $preset?->amount ?? 0);
        $reason = $data['reason'] ?? $preset?->label;

        if ($amount === 0 || blank($reason)) {
            throw ValidationException::withMessages(['amount' => 'Choose a preset or enter an amount and a reason.']);
        }

        $studentIds = $classroom->students()
            ->whereIn('users.id', $data['student_ids'])
            ->pluck('users.id');

        if ($studentIds->isEmpty()) {
            throw ValidationException::withMessages(['student_ids' => 'Choose at least one student in this class.']);
        }

        $season = $classroom->currentSeason();

        $entryIds = DB::transaction(function () use ($studentIds, $classroom, $season, $preset, $amount, $reason, $data, $request) {
            return $studentIds->map(fn (int $studentId) => CoinEntry::create([
                'classroom_id' => $classroom->id,
                'season_id' => $season->id,
                'student_id' => $studentId,
                'coin_reason_id' => $preset?->id,
                'amount' => $amount,
                'reason' => $reason,
                'note' => $data['note'] ?? null,
                'entry_date' => $data['entry_date'],
                'created_by' => $request->user()->id,
            ])->id)->all();
        });

        $count = $studentIds->count();
        $sign = $amount > 0 ? '+' : '';

        return back()
            ->with('success', "{$sign}{$amount} for {$reason}: {$count} ".($count === 1 ? 'student' : 'students').'.')
            ->with('undo', [
                'url' => URL::temporarySignedRoute(
                    'teacher.coins.undo',
                    now()->addMinutes(15),
                    ['entries' => implode(',', $entryIds)],
                    absolute: false,
                ),
                'method' => 'post',
            ]);
    }

    /**
     * Cancel the entries one award just created. The entry ids come from a
     * signed link handed out with that award, so they cannot be swapped.
     */
    public function undo(Request $request): RedirectResponse
    {
        $ids = array_filter(array_map('intval', explode(',', (string) $request->query('entries'))));

        $entries = CoinEntry::query()
            ->whereIn('id', $ids)
            ->whereNull('cancelled_at')
            ->get();

        DB::transaction(function () use ($entries, $request) {
            $entries->each(fn (CoinEntry $entry) => $entry->update([
                'cancelled_at' => now(),
                'updated_by' => $request->user()->id,
            ]));
        });

        $count = $entries->count();

        return back()->with('success', $count === 0
            ? 'Nothing to undo.'
            : 'Undone: '.$count.' '.($count === 1 ? 'entry' : 'entries').' cancelled.');
    }

    public function history(Request $request, Classroom $classroom, User $student): Response
    {
        $seasons = $classroom->seasons()->latest('id')->get();
        $season = $seasons->firstWhere('id', (int) $request->query('season')) ?? $classroom->currentSeason();
        $entries = Ranking::history($season, $student, includeCancelled: true);

        $audits = AuditLog::query()
            ->with('user:id,name')
            ->where('auditable_type', (new CoinEntry)->getMorphClass())
            ->whereIn('auditable_id', array_column($entries, 'id'))
            ->oldest('id')
            ->get()
            ->groupBy('auditable_id');

        return Inertia::render('Teacher/Coins/History', [
            'classroom' => $classroom->summary(),
            'student' => ['id' => $student->id, 'name' => $student->name],
            'seasons' => $seasons->map(fn (Season $item) => $item->summary())->values(),
            'season' => $season->summary(),
            'entries' => array_map(fn (array $entry) => [
                ...$entry,
                'audits' => $audits->get($entry['id'], collect())->map(fn (AuditLog $audit) => $audit->present())->values(),
            ], $entries),
            'today' => now()->toDateString(),
        ]);
    }

    public function update(Request $request, CoinEntry $entry): RedirectResponse
    {
        $data = $request->validate([
            'amount' => ['required', 'integer', 'between:-1000,1000', 'not_in:0'],
            'reason' => ['required', 'string', 'max:255'],
            'note' => ['nullable', 'string', 'max:500'],
            'entry_date' => ['required', 'date', 'before_or_equal:today'],
        ]);

        $entry->update([...$data, 'updated_by' => $request->user()->id]);

        return back()->with('success', 'Entry corrected.');
    }

    public function toggleCancel(Request $request, CoinEntry $entry): RedirectResponse
    {
        $entry->update([
            'cancelled_at' => $entry->isCancelled() ? null : now(),
            'updated_by' => $request->user()->id,
        ]);

        return back()->with('success', $entry->isCancelled() ? 'Entry cancelled.' : 'Entry restored.');
    }
}
