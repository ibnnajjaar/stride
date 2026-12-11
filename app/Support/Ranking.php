<?php

namespace App\Support;

use App\Models\Classroom;
use App\Models\CoinEntry;
use App\Models\Season;
use App\Models\User;

class Ranking
{
    /**
     * The ranking of a class for one season, highest total first.
     * Students with equal totals share the same rank.
     *
     * @return list<array{student_id: int, name: string, total: int, rank: int}>
     */
    public static function for(Classroom $classroom, Season $season): array
    {
        $totals = CoinEntry::query()
            ->where('season_id', $season->id)
            ->whereNull('cancelled_at')
            ->selectRaw('student_id, SUM(amount) as total')
            ->groupBy('student_id')
            ->pluck('total', 'student_id');

        // The open season lists exactly the students enrolled now, including
        // those with no coins yet; removed students keep their entries but
        // drop out of it. A closed season lists whoever earned or lost coins in it.
        $studentIds = $season->isOpen()
            ? $classroom->students()->pluck('users.id')
            : $totals->keys();

        $rows = User::query()
            ->whereIn('id', $studentIds)
            ->get(['id', 'name'])
            ->map(fn (User $student) => [
                'student_id' => $student->id,
                'name' => $student->name,
                'total' => (int) ($totals[$student->id] ?? 0),
            ])
            ->sort(fn (array $a, array $b) => [$b['total'], $a['name']] <=> [$a['total'], $b['name']])
            ->values();

        $ranked = [];
        $rank = 0;
        $previousTotal = null;

        foreach ($rows as $index => $row) {
            if ($row['total'] !== $previousTotal) {
                $rank = $index + 1;
                $previousTotal = $row['total'];
            }

            $ranked[] = [...$row, 'rank' => $rank];
        }

        return $ranked;
    }

    /**
     * One student's entries in a season with a running total, newest first.
     *
     * @return list<array<string, mixed>>
     */
    public static function history(Season $season, User $student, bool $includeCancelled = false): array
    {
        $entries = CoinEntry::query()
            ->where('season_id', $season->id)
            ->where('student_id', $student->id)
            ->when(! $includeCancelled, fn ($query) => $query->whereNull('cancelled_at'))
            ->orderBy('entry_date')
            ->orderBy('id')
            ->get();

        $running = 0;
        $rows = [];

        foreach ($entries as $entry) {
            if (! $entry->isCancelled()) {
                $running += $entry->amount;
            }

            $rows[] = [
                'id' => $entry->id,
                'date' => $entry->entry_date->toDateString(),
                'amount' => $entry->amount,
                'reason' => $entry->reason,
                'note' => $entry->note,
                'cancelled' => $entry->isCancelled(),
                'running_total' => $running,
            ];
        }

        return array_reverse($rows);
    }
}
