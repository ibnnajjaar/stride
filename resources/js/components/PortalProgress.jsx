import { Crown, Target, TrendingUp } from 'lucide-react';
import { cx, formatDate } from '../lib/format';
import { RankBadge } from './RankingList';
import { Avatar, CoinIcon } from './ui';

/**
 * The student's standing in their class: total, rank, the next student to
 * pass and this week's gains. Students in the lower third see their progress
 * first, not their position.
 */
export function StandingHero({ standing, student, isOwn, season }) {
    const subject = isOwn ? 'You' : student.name.split(' ')[0];
    const top = standing.gap_to_next === null;

    const headline = top
        ? standing.total > 0
            ? `${isOwn ? 'You are' : `${subject} is`} top of the class`
            : 'Everyone starts level'
        : standing.lower_third
          ? `${standing.gap_to_next} ${standing.gap_to_next === 1 ? 'coin' : 'coins'} to pass ${standing.next_name}`
          : `#${standing.rank} of ${standing.of}`;

    return (
        <section className="relative mb-6 overflow-hidden rounded-3xl bg-lagoon-900 p-5 text-white shadow-lift sm:p-6">
            <div className="bg-dots absolute inset-0" aria-hidden="true" />
            <div
                aria-hidden="true"
                className="absolute -top-16 -right-10 size-48 rounded-full bg-coin-400/15 blur-2xl"
            />

            <div className="relative flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                    <p className="text-sm text-lagoon-200">
                        {isOwn ? 'Your coins' : `${student.name}'s coins`} · {season.name}
                    </p>
                    <p className="mt-1 flex items-center gap-2 font-numeric text-5xl font-bold">
                        <CoinIcon className="size-10 animate-coin-pop" />
                        <span key={standing.total} className="animate-coin-pop">
                            {standing.total}
                        </span>
                    </p>
                    <p className="mt-3 flex items-center gap-2 font-display text-lg font-semibold">
                        {top ? (
                            <Crown aria-hidden="true" className="size-5 text-coin-300" />
                        ) : (
                            <Target aria-hidden="true" className="size-5 text-coin-300" />
                        )}
                        {headline}
                    </p>
                    {!top && !standing.lower_third && (
                        <p className="mt-0.5 text-sm text-lagoon-100">
                            {standing.gap_to_next} {standing.gap_to_next === 1 ? 'coin' : 'coins'} to pass{' '}
                            {standing.next_name}
                        </p>
                    )}
                </div>

                {season.open && (
                    <div className="rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/15">
                        <p className="flex items-center gap-1.5 text-xs text-lagoon-100">
                            <TrendingUp aria-hidden="true" className="size-4" />
                            This week
                        </p>
                        <p className="font-numeric text-2xl font-bold text-coin-300">+{standing.week_gains}</p>
                    </div>
                )}
            </div>

            {standing.nearby.length > 1 && (
                <div className="relative mt-5">
                    <p className="mb-2 text-xs font-medium tracking-wide text-lagoon-200 uppercase">Near {isOwn ? 'you' : subject}</p>
                    <ol className="space-y-1">
                        {standing.nearby.map((row) => {
                            const self = row.student_id === student.id;

                            return (
                                <li
                                    key={row.student_id}
                                    className={cx(
                                        'flex items-center gap-3 rounded-xl px-2.5 py-1.5 text-sm',
                                        self ? 'bg-white text-stone-900' : 'text-lagoon-50',
                                    )}
                                >
                                    <RankBadge rank={row.rank} className="size-7 text-xs" />
                                    <Avatar name={row.name} id={row.student_id} size="sm" />
                                    <span className="min-w-0 flex-1 truncate font-medium">
                                        {self ? (isOwn ? 'You' : row.name) : row.name}
                                    </span>
                                    <span className="font-numeric font-semibold">{row.total}</span>
                                </li>
                            );
                        })}
                    </ol>
                </div>
            )}
        </section>
    );
}

/** Gains and deductions per week as small paired bars, with a text summary. */
export function WeeklyTrend({ trend }) {
    const max = Math.max(1, ...trend.map((week) => Math.max(week.gains, week.deductions)));
    const totalGains = trend.reduce((sum, week) => sum + week.gains, 0);
    const totalDeductions = trend.reduce((sum, week) => sum + week.deductions, 0);
    const height = 64;

    return (
        <figure className="rounded-card bg-white p-4 shadow-card ring-1 ring-stone-200/80">
            <figcaption className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-display text-sm font-semibold text-stone-900">Last 8 weeks</span>
                <span className="flex gap-3 text-xs text-stone-600">
                    <span className="flex items-center gap-1">
                        <span aria-hidden="true" className="size-2.5 rounded-sm bg-emerald-500" />
                        Gained {totalGains}
                    </span>
                    <span className="flex items-center gap-1">
                        <span aria-hidden="true" className="size-2.5 rounded-sm bg-red-400" />
                        Lost {totalDeductions}
                    </span>
                </span>
            </figcaption>

            <svg
                viewBox={`0 0 ${trend.length * 40} ${height + 16}`}
                className="h-24 w-full"
                role="img"
                aria-label={`Over the last 8 weeks: ${totalGains} coins gained and ${totalDeductions} lost.`}
                preserveAspectRatio="none"
            >
                {trend.map((week, index) => {
                    const gain = (week.gains / max) * height;
                    const loss = (week.deductions / max) * height;
                    const x = index * 40 + 8;

                    return (
                        <g key={week.start}>
                            <title>{`Week of ${formatDate(week.start)}: +${week.gains}, -${week.deductions}`}</title>
                            <rect x={x} y={height - gain} width="11" height={Math.max(gain, 1.5)} rx="2.5" className="fill-emerald-500" />
                            <rect x={x + 13} y={height - loss} width="11" height={Math.max(loss, 1.5)} rx="2.5" className="fill-red-400" />
                        </g>
                    );
                })}
                <line x1="0" x2={trend.length * 40} y1={height + 0.5} y2={height + 0.5} className="stroke-stone-200" />
            </svg>
            <div className="mt-1 flex justify-between text-[0.65rem] text-stone-500">
                <span>{formatDate(trend[0].start)}</span>
                <span>This week</span>
            </div>
        </figure>
    );
}
