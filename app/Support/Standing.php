<?php

namespace App\Support;

use App\Models\CoinEntry;
use App\Models\Season;
use App\Models\User;
use Illuminate\Support\Carbon;

/**
 * Where one student stands in a class ranking, framed for the student and
 * their parents: progress and the next goal rather than only a position.
 */
class Standing
{
    /**
     * How many students either side of the viewer the "near you" window shows.
     */
    private const NEARBY = 2;

    /**
     * @param  list<array{student_id: int, name: string, total: int, rank: int}>  $ranking
     * @return array{rank: int, total: int, of: int, gap_to_next: ?int, next_name: ?string, week_gains: int, lower_third: bool, nearby: list<array{student_id: int, name: string, total: int, rank: int}>}|null
     */
    public static function for(array $ranking, User $student, Season $season): ?array
    {
        $index = collect($ranking)->search(fn (array $row) => $row['student_id'] === $student->id);

        if ($index === false) {
            return null;
        }

        $mine = $ranking[$index];

        // The student to pass is the lowest placed one with a higher total.
        $ahead = collect($ranking)
            ->filter(fn (array $row) => $row['total'] > $mine['total'])
            ->last();

        $count = count($ranking);

        return [
            'rank' => $mine['rank'],
            'total' => $mine['total'],
            'of' => $count,
            'gap_to_next' => $ahead ? $ahead['total'] - $mine['total'] + 1 : null,
            'next_name' => $ahead ? self::firstName($ahead['name']) : null,
            'week_gains' => $season->isOpen() ? self::weekGains($season, $student) : 0,
            'lower_third' => $count >= 3 && $mine['rank'] > (int) ceil($count * 2 / 3),
            'nearby' => array_values(array_slice(
                $ranking,
                max(0, $index - self::NEARBY),
                min($index, self::NEARBY) + self::NEARBY + 1,
            )),
        ];
    }

    /**
     * Coins gained (not lost) in the last seven days, today included.
     */
    public static function weekGains(Season $season, User $student): int
    {
        return (int) CoinEntry::query()
            ->where('season_id', $season->id)
            ->where('student_id', $student->id)
            ->whereNull('cancelled_at')
            ->where('amount', '>', 0)
            ->whereDate('entry_date', '>=', today()->subDays(6))
            ->sum('amount');
    }

    /**
     * Gains and deductions per week for the last `$weeks` weeks, oldest first.
     * Weeks start on Monday.
     *
     * @param  list<array{date: string, amount: int, cancelled: bool}>  $entries
     * @return list<array{start: string, gains: int, deductions: int}>
     */
    public static function weeklyTrend(array $entries, int $weeks = 8): array
    {
        $firstWeek = today()->startOfWeek(Carbon::MONDAY)->subWeeks($weeks - 1);
        $trend = [];

        for ($week = 0; $week < $weeks; $week++) {
            $trend[$firstWeek->copy()->addWeeks($week)->toDateString()] = ['gains' => 0, 'deductions' => 0];
        }

        foreach ($entries as $entry) {
            if ($entry['cancelled']) {
                continue;
            }

            $start = Carbon::parse($entry['date'])->startOfWeek(Carbon::MONDAY)->toDateString();

            if (! isset($trend[$start])) {
                continue;
            }

            $trend[$start][$entry['amount'] >= 0 ? 'gains' : 'deductions'] += abs($entry['amount']);
        }

        return collect($trend)
            ->map(fn (array $totals, string $start) => ['start' => $start, ...$totals])
            ->values()
            ->all();
    }

    private static function firstName(string $name): string
    {
        return strtok(trim($name), ' ') ?: $name;
    }
}
