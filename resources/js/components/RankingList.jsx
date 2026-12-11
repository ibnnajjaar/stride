import { Trophy } from 'lucide-react';
import { cx } from '../lib/format';
import { Avatar, CoinTotal, Empty } from './ui';

const medal = {
    1: 'bg-gradient-to-br from-coin-300 to-coin-500 text-coin-950 ring-coin-600/30 shadow-sm',
    2: 'bg-gradient-to-br from-stone-200 to-stone-300 text-stone-800 ring-stone-400/40',
    3: 'bg-gradient-to-br from-orange-200 to-orange-300 text-orange-900 ring-orange-400/40',
};

export function RankBadge({ rank, className }) {
    return (
        <span
            className={cx(
                'grid size-8 shrink-0 place-items-center rounded-full font-numeric text-sm font-bold ring-1',
                medal[rank] ?? 'bg-stone-100 text-stone-600 ring-stone-200',
                className,
            )}
            aria-label={`Rank ${rank}`}
        >
            {rank}
        </span>
    );
}

/**
 * The class ranking. `highlightId` marks the viewer's own row;
 * `renderAction` adds something at the end of each row.
 */
export default function RankingList({ ranking, highlightId = null, highlightLabel = 'You', renderAction = null }) {
    if (ranking.length === 0) {
        return (
            <Empty icon={Trophy} title="No ranking yet">
                The ranking fills up as soon as the first coins are given.
            </Empty>
        );
    }

    return (
        <ol className="divide-y divide-stone-100 overflow-hidden rounded-card bg-white shadow-card ring-1 ring-stone-200/80">
            {ranking.map((row) => {
                const isHighlighted = row.student_id === highlightId;

                return (
                    <li
                        key={row.student_id}
                        className={cx(
                            'flex items-center gap-3 px-3 py-2.5',
                            isHighlighted && 'bg-lagoon-50 shadow-[inset_3px_0_0_var(--color-lagoon-600)]',
                        )}
                    >
                        <RankBadge rank={row.rank} />
                        <Avatar name={row.name} id={row.student_id} size="sm" />
                        <span className="min-w-0 flex-1 truncate text-sm font-medium text-stone-900">
                            {row.name}
                            {isHighlighted && (
                                <span className="ml-2 rounded-full bg-lagoon-600 px-1.5 py-0.5 text-[0.65rem] font-semibold text-white">
                                    {highlightLabel}
                                </span>
                            )}
                        </span>
                        <CoinTotal total={row.total} className="text-sm" />
                        {renderAction && renderAction(row)}
                    </li>
                );
            })}
        </ol>
    );
}
