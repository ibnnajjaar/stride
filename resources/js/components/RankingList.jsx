import { cx } from '../lib/format';
import { Empty } from './ui';

const medal = {
    1: 'bg-amber-400 text-stone-950',
    2: 'bg-stone-300 text-stone-900',
    3: 'bg-orange-300 text-stone-900',
};

export function RankBadge({ rank }) {
    return (
        <span
            className={cx(
                'grid size-8 shrink-0 place-items-center rounded-full text-sm font-semibold tabular-nums',
                medal[rank] ?? 'bg-stone-100 text-stone-600',
            )}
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
        return <Empty>No students in this ranking yet.</Empty>;
    }

    return (
        <ol className="divide-y divide-stone-100 overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-stone-200">
            {ranking.map((row) => (
                <li
                    key={row.student_id}
                    className={cx('flex items-center gap-3 px-3 py-2.5', row.student_id === highlightId && 'bg-amber-50')}
                >
                    <RankBadge rank={row.rank} />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">
                        {row.name}
                        {row.student_id === highlightId && (
                            <span className="ml-2 text-xs font-normal text-amber-700">{highlightLabel}</span>
                        )}
                    </span>
                    <span className="text-sm font-semibold tabular-nums">{row.total}</span>
                    {renderAction && renderAction(row)}
                </li>
            ))}
        </ol>
    );
}
