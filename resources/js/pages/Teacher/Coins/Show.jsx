import { Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { ClassNav } from '../../../components/ClassNav';
import Layout from '../../../components/Layout';
import { RankBadge } from '../../../components/RankingList';
import { Button, Card, Coins, Empty, Field, Input, SectionTitle } from '../../../components/ui';
import { cx, formatDate, plural, signed } from '../../../lib/format';

export default function Show({ classroom, season, ranking, reasons, recent, today }) {
    const [selected, setSelected] = useState([]);
    const [date, setDate] = useState(today);
    const [showCustom, setShowCustom] = useState(false);
    const [custom, setCustom] = useState({ amount: '', reason: '', note: '' });
    const [errors, setErrors] = useState({});
    const [sending, setSending] = useState(false);

    const toggle = (id) => {
        setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
    };

    const allSelected = ranking.length > 0 && selected.length === ranking.length;

    const give = (payload) => {
        setSending(true);

        router.post(
            `/teacher/classes/${classroom.id}/coins`,
            { student_ids: selected, entry_date: date, ...payload },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSelected([]);
                    setShowCustom(false);
                    setCustom({ amount: '', reason: '', note: '' });
                    setErrors({});
                },
                onError: (failed) => setErrors(failed),
                onFinish: () => setSending(false),
            },
        );
    };

    const submitCustom = (event) => {
        event.preventDefault();
        give({ amount: custom.amount, reason: custom.reason, note: custom.note });
    };

    const errorText = Object.values(errors)[0];

    return (
        <Layout title={classroom.name}>
            <ClassNav classroom={classroom} current="coins" />

            <SectionTitle
                action={
                    !classroom.archived &&
                    ranking.length > 0 && (
                        <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setSelected(allSelected ? [] : ranking.map((row) => row.student_id))}
                        >
                            {allSelected ? 'Clear all' : 'Select all'}
                        </Button>
                    )
                }
            >
                Ranking <span className="font-normal text-stone-500">· {season.name}</span>
            </SectionTitle>

            {ranking.length === 0 && classroom.archived ? (
                <Empty>No students in this season.</Empty>
            ) : ranking.length === 0 ? (
                <Empty>
                    No students yet.{' '}
                    <Link href={`/teacher/classes/${classroom.id}/students`} className="font-medium text-amber-700 underline">
                        Add students
                    </Link>{' '}
                    to start giving coins.
                </Empty>
            ) : (
                <>
                    {!classroom.archived && (
                        <p className="mb-2 text-xs text-stone-500">Tap students, then tap a reason to give or take coins.</p>
                    )}

                    <ol className="divide-y divide-stone-100 overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-stone-200">
                        {ranking.map((row) => {
                            const isSelected = selected.includes(row.student_id);

                            return (
                                <li key={row.student_id} className={cx('flex items-center', isSelected && 'bg-amber-50')}>
                                    <button
                                        type="button"
                                        disabled={classroom.archived}
                                        onClick={() => toggle(row.student_id)}
                                        aria-pressed={isSelected}
                                        className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 text-left"
                                    >
                                        <span
                                            className={cx(
                                                'grid size-5 shrink-0 place-items-center rounded border text-xs',
                                                isSelected
                                                    ? 'border-amber-500 bg-amber-500 text-white'
                                                    : 'border-stone-300 bg-white text-transparent',
                                            )}
                                        >
                                            ✓
                                        </span>
                                        <RankBadge rank={row.rank} />
                                        <span className="min-w-0 flex-1 truncate text-sm font-medium">{row.name}</span>
                                        <span className="text-sm font-semibold tabular-nums">{row.total}</span>
                                    </button>
                                    <Link
                                        href={`/teacher/classes/${classroom.id}/students/${row.student_id}/coins`}
                                        className="px-3 py-2.5 text-xs font-medium text-stone-500 hover:text-stone-900"
                                    >
                                        History
                                    </Link>
                                </li>
                            );
                        })}
                    </ol>
                </>
            )}

            <div className="mt-8">
                <SectionTitle>Latest entries</SectionTitle>

                {recent.length === 0 ? (
                    <Empty>No coins given in this season yet.</Empty>
                ) : (
                    <Card className="divide-y divide-stone-100 p-0">
                        {recent.map((entry) => (
                            <Link
                                key={entry.id}
                                href={`/teacher/classes/${classroom.id}/students/${entry.student_id}/coins`}
                                className={cx('flex items-center gap-3 px-3 py-2 text-sm', entry.cancelled && 'opacity-50')}
                            >
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate font-medium">{entry.student}</span>
                                    <span className={cx('block truncate text-xs text-stone-500', entry.cancelled && 'line-through')}>
                                        {formatDate(entry.date)} · {entry.reason}
                                    </span>
                                </span>
                                <Coins amount={entry.amount} />
                            </Link>
                        ))}
                    </Card>
                )}
            </div>

            {/* Leaves room for the action bar so it never covers the last rows. */}
            {selected.length > 0 && <div className="h-72" />}

            {selected.length > 0 && (
                <div className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white shadow-[0_-8px_24px_rgba(0,0,0,0.08)]">
                    <div className="mx-auto max-w-4xl space-y-3 px-4 py-3">
                        <div className="flex items-center gap-3">
                            <span className="text-sm font-semibold">{plural(selected.length, 'student')} selected</span>
                            <Input
                                type="date"
                                value={date}
                                max={today}
                                onChange={(event) => setDate(event.target.value)}
                                className="ml-auto w-auto py-1.5"
                                aria-label="Date"
                            />
                            <Button variant="ghost" size="sm" onClick={() => setSelected([])}>
                                Clear
                            </Button>
                        </div>

                        {errorText && <p className="text-xs text-red-600">{errorText}</p>}

                        {showCustom ? (
                            <form onSubmit={submitCustom} className="grid grid-cols-3 gap-2">
                                <Input
                                    type="number"
                                    placeholder="+ or -"
                                    value={custom.amount}
                                    onChange={(event) => setCustom({ ...custom, amount: event.target.value })}
                                    required
                                    autoFocus
                                />
                                <Input
                                    className="col-span-2"
                                    placeholder="Reason"
                                    value={custom.reason}
                                    onChange={(event) => setCustom({ ...custom, reason: event.target.value })}
                                    required
                                />
                                <Input
                                    className="col-span-3"
                                    placeholder="Note (optional)"
                                    value={custom.note}
                                    onChange={(event) => setCustom({ ...custom, note: event.target.value })}
                                />
                                <Button type="submit" variant="accent" className="col-span-2" disabled={sending}>
                                    Save entry
                                </Button>
                                <Button variant="secondary" onClick={() => setShowCustom(false)}>
                                    Back
                                </Button>
                            </form>
                        ) : (
                            <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto">
                                {reasons.map((reason) => (
                                    <button
                                        key={reason.id}
                                        type="button"
                                        disabled={sending}
                                        onClick={() => give({ coin_reason_id: reason.id })}
                                        className={cx(
                                            'rounded-full px-3 py-1.5 text-sm font-medium ring-1 ring-inset disabled:opacity-50',
                                            reason.amount > 0
                                                ? 'bg-emerald-50 text-emerald-800 ring-emerald-200 hover:bg-emerald-100'
                                                : 'bg-red-50 text-red-700 ring-red-200 hover:bg-red-100',
                                        )}
                                    >
                                        {reason.label} {signed(reason.amount)}
                                    </button>
                                ))}
                                <button
                                    type="button"
                                    onClick={() => setShowCustom(true)}
                                    className="rounded-full px-3 py-1.5 text-sm font-medium text-stone-700 ring-1 ring-stone-300 ring-inset hover:bg-stone-100"
                                >
                                    Custom…
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </Layout>
    );
}
