import { Link, router } from '@inertiajs/react';
import {
    ArrowDownAZ,
    CalendarDays,
    Check,
    History,
    LayoutGrid,
    List,
    Minus,
    PencilLine,
    Plus,
    RotateCcw,
    Trophy,
    Undo2,
    UserPlus,
    X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ClassNav } from '../../../components/ClassNav';
import Layout from '../../../components/Layout';
import { RankBadge } from '../../../components/RankingList';
import {
    Avatar,
    Button,
    ButtonLink,
    Card,
    CoinIcon,
    Coins,
    CoinTotal,
    Empty,
    Field,
    Input,
    SearchInput,
    SectionTitle,
    SegmentedControl,
} from '../../../components/ui';
import { cx, formatDate, plural, signed } from '../../../lib/format';

/** Keeps a small view preference in the browser between visits. */
function useStoredState(key, initial) {
    const [value, setValue] = useState(() => {
        try {
            return window.localStorage.getItem(key) ?? initial;
        } catch {
            return initial;
        }
    });

    useEffect(() => {
        try {
            window.localStorage.setItem(key, value);
        } catch {
            // Private browsing: the preference just isn't kept.
        }
    }, [key, value]);

    return [value, setValue];
}

export default function Show({ classroom, season, ranking, reasons, recent, today }) {
    const [selected, setSelected] = useState([]);
    const [date, setDate] = useState(today);
    const [showCustom, setShowCustom] = useState(false);
    const [custom, setCustom] = useState({ amount: '', reason: '', note: '' });
    const [errors, setErrors] = useState({});
    const [sending, setSending] = useState(false);
    const [query, setQuery] = useState('');
    const [order, setOrder] = useStoredState('stride.coins.order', 'rank');
    const [view, setView] = useStoredState('stride.coins.view', 'list');
    const [celebrate, setCelebrate] = useState(null);

    const students = useMemo(() => {
        const needle = query.trim().toLowerCase();
        const rows = needle ? ranking.filter((row) => row.name.toLowerCase().includes(needle)) : ranking;

        return order === 'name' ? [...rows].sort((a, b) => a.name.localeCompare(b.name)) : rows;
    }, [ranking, query, order]);

    useEffect(() => {
        if (!celebrate) {
            return undefined;
        }

        const timer = window.setTimeout(() => setCelebrate(null), 1100);

        return () => window.clearTimeout(timer);
    }, [celebrate]);

    const toggle = (id) => {
        setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
    };

    const visibleIds = students.map((row) => row.student_id);
    const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selected.includes(id));

    const toggleAllVisible = () => {
        setSelected((current) =>
            allVisibleSelected
                ? current.filter((id) => !visibleIds.includes(id))
                : [...new Set([...current, ...visibleIds])],
        );
    };

    const give = (payload, amount) => {
        const awarded = selected;
        setSending(true);

        router.post(
            `/teacher/classes/${classroom.id}/coins`,
            { student_ids: awarded, entry_date: date, ...payload },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setCelebrate({ ids: awarded, amount: Number(amount), key: Date.now() });
                    setSelected([]);
                    setShowCustom(false);
                    setCustom({ amount: '', reason: '', note: '' });
                    setErrors({});
                    setQuery('');
                },
                onError: (failed) => setErrors(failed),
                onFinish: () => setSending(false),
            },
        );
    };

    const submitCustom = (event) => {
        event.preventDefault();
        give({ amount: custom.amount, reason: custom.reason, note: custom.note }, custom.amount);
    };

    const toggleEntry = (entry) => {
        router.post(`/teacher/coins/${entry.id}/cancel`, {}, { preserveScroll: true });
    };

    const errorText = Object.values(errors)[0];
    const gains = reasons.filter((reason) => reason.amount > 0);
    const deductions = reasons.filter((reason) => reason.amount < 0);
    const historyHref = (studentId) => `/teacher/classes/${classroom.id}/students/${studentId}/coins`;
    const celebrating = (id) => celebrate && celebrate.ids.includes(id);

    return (
        <Layout title={classroom.name}>
            <ClassNav classroom={classroom} current="coins" />

            <SectionTitle icon={Trophy}>
                Ranking <span className="font-sans text-sm font-normal text-stone-600">· {season.name}</span>
            </SectionTitle>

            {ranking.length === 0 && classroom.archived ? (
                <Empty icon={Trophy} title="No students this season">
                    This class is archived, so its ranking is read-only.
                </Empty>
            ) : ranking.length === 0 ? (
                <Empty
                    icon={UserPlus}
                    title="No students yet"
                    action={
                        <ButtonLink href={`/teacher/classes/${classroom.id}/students`}>
                            <UserPlus aria-hidden="true" className="size-4" />
                            Add students
                        </ButtonLink>
                    }
                >
                    Add students to this class to start giving coins.
                </Empty>
            ) : (
                <>
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                        <SearchInput
                            label="Find a student"
                            placeholder="Find a student"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            className="min-w-48 flex-1"
                        />
                        <SegmentedControl
                            label="Order"
                            value={order}
                            onChange={setOrder}
                            options={[
                                { value: 'rank', label: 'Rank', icon: Trophy },
                                { value: 'name', label: 'A–Z', icon: ArrowDownAZ },
                            ]}
                        />
                        <SegmentedControl
                            label="Layout"
                            value={view}
                            onChange={setView}
                            options={[
                                { value: 'list', label: <span className="sr-only">List</span>, icon: List },
                                { value: 'grid', label: <span className="sr-only">Grid</span>, icon: LayoutGrid },
                            ]}
                        />
                    </div>

                    {!classroom.archived && (
                        <div className="mb-2 flex items-center justify-between gap-3">
                            <p className="text-sm text-stone-600">Tap students, then tap a reason.</p>
                            {students.length > 0 && (
                                <Button variant="ghost" size="sm" onClick={toggleAllVisible}>
                                    {allVisibleSelected ? 'Clear' : query ? `Select ${students.length} shown` : 'Select all'}
                                </Button>
                            )}
                        </div>
                    )}

                    {students.length === 0 ? (
                        <Empty title="No match">No student in this class matches “{query}”.</Empty>
                    ) : view === 'grid' ? (
                        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
                            {students.map((row) => {
                                const isSelected = selected.includes(row.student_id);

                                return (
                                    <li key={row.student_id} className="relative">
                                        <button
                                            type="button"
                                            disabled={classroom.archived}
                                            onClick={() => toggle(row.student_id)}
                                            aria-pressed={isSelected}
                                            className={cx(
                                                'flex w-full flex-col items-center gap-1.5 rounded-card bg-white px-2 pt-4 pb-3 text-center shadow-card ring-1 transition',
                                                isSelected
                                                    ? 'bg-lagoon-50 ring-2 ring-lagoon-600'
                                                    : 'ring-stone-200/80 hover:ring-lagoon-300',
                                            )}
                                        >
                                            {isSelected && (
                                                <span className="absolute top-2 right-2 grid size-5 place-items-center rounded-full bg-lagoon-600 text-white">
                                                    <Check aria-hidden="true" className="size-3.5" />
                                                </span>
                                            )}
                                            <span className="absolute top-2 left-2 font-numeric text-xs font-semibold text-stone-500">
                                                #{row.rank}
                                            </span>
                                            <Avatar
                                                name={row.name}
                                                id={row.student_id}
                                                size="lg"
                                                className={cx(celebrating(row.student_id) && 'animate-coin-pop')}
                                            />
                                            <span className="line-clamp-2 min-h-[2.5em] text-xs leading-tight font-medium text-stone-900">
                                                {row.name}
                                            </span>
                                            <CoinTotal total={row.total} className="text-sm" />
                                        </button>
                                        {celebrating(row.student_id) && (
                                            <FloatingAmount key={celebrate.key} amount={celebrate.amount} className="top-1 left-1/2 -translate-x-1/2" />
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    ) : (
                        <ol className="divide-y divide-stone-100 overflow-hidden rounded-card bg-white shadow-card ring-1 ring-stone-200/80">
                            {students.map((row) => {
                                const isSelected = selected.includes(row.student_id);

                                return (
                                    <li
                                        key={row.student_id}
                                        className={cx('relative flex items-center transition-colors', isSelected && 'bg-lagoon-50')}
                                    >
                                        <button
                                            type="button"
                                            disabled={classroom.archived}
                                            onClick={() => toggle(row.student_id)}
                                            aria-pressed={isSelected}
                                            className="flex min-h-14 min-w-0 flex-1 items-center gap-3 px-3 py-2 text-left"
                                        >
                                            {!classroom.archived && (
                                                <span
                                                    className={cx(
                                                        'grid size-6 shrink-0 place-items-center rounded-full border-2 transition',
                                                        isSelected
                                                            ? 'border-lagoon-600 bg-lagoon-600 text-white'
                                                            : 'border-stone-300 bg-white text-transparent',
                                                    )}
                                                >
                                                    <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />
                                                </span>
                                            )}
                                            <RankBadge rank={row.rank} />
                                            <Avatar name={row.name} id={row.student_id} />
                                            <span className="min-w-0 flex-1 truncate text-sm font-medium text-stone-900">
                                                {row.name}
                                            </span>
                                            <span className={cx('relative', celebrating(row.student_id) && 'animate-coin-pop')}>
                                                <CoinTotal total={row.total} className="text-base" />
                                            </span>
                                        </button>
                                        {celebrating(row.student_id) && (
                                            <FloatingAmount key={celebrate.key} amount={celebrate.amount} className="top-1 right-16" />
                                        )}
                                        <Link
                                            href={historyHref(row.student_id)}
                                            aria-label={`${row.name}: coin history`}
                                            title="Coin history"
                                            className="mr-1 grid size-11 shrink-0 place-items-center rounded-xl text-stone-500 hover:bg-stone-100 hover:text-stone-900"
                                        >
                                            <History aria-hidden="true" className="size-4" />
                                        </Link>
                                    </li>
                                );
                            })}
                        </ol>
                    )}
                </>
            )}

            <div className="mt-10">
                <SectionTitle icon={History}>Latest entries</SectionTitle>

                {recent.length === 0 ? (
                    <Empty icon={CoinIcon} title="No coins yet this season">
                        Entries appear here as you give or take coins, with a quick undo.
                    </Empty>
                ) : (
                    <Card className="divide-y divide-stone-100 p-0">
                        {recent.map((entry) => (
                            <div key={entry.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                                <Avatar
                                    name={entry.student}
                                    id={entry.student_id}
                                    size="sm"
                                    className={cx(entry.cancelled && 'opacity-50')}
                                />
                                <Link
                                    href={historyHref(entry.student_id)}
                                    className={cx('min-w-0 flex-1 hover:underline', entry.cancelled && 'opacity-60')}
                                >
                                    <span className="block truncate font-medium text-stone-900">{entry.student}</span>
                                    <span className={cx('block truncate text-xs text-stone-600', entry.cancelled && 'line-through')}>
                                        {formatDate(entry.date)} · {entry.reason}
                                    </span>
                                </Link>
                                <Coins amount={entry.amount} className={cx(entry.cancelled && 'line-through opacity-60')} />
                                {!classroom.archived && (
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => toggleEntry(entry)}
                                        aria-label={entry.cancelled ? `Restore entry for ${entry.student}` : `Undo entry for ${entry.student}`}
                                    >
                                        {entry.cancelled ? (
                                            <RotateCcw aria-hidden="true" className="size-4" />
                                        ) : (
                                            <Undo2 aria-hidden="true" className="size-4" />
                                        )}
                                        <span className="hidden sm:inline">{entry.cancelled ? 'Restore' : 'Undo'}</span>
                                    </Button>
                                )}
                            </div>
                        ))}
                    </Card>
                )}
            </div>

            {/* Leaves room for the action sheet so it never covers the last rows. */}
            {selected.length > 0 && <div className="h-80" />}

            {selected.length > 0 && (
                <div className="fixed inset-x-0 bottom-0 z-40 animate-toast-in rounded-t-3xl bg-white pb-[env(safe-area-inset-bottom)] shadow-pop ring-1 ring-stone-200">
                    <div className="mx-auto max-w-5xl space-y-3 px-4 pt-3 pb-4 sm:px-6">
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="flex -space-x-2">
                                {selected.slice(0, 4).map((id) => {
                                    const row = ranking.find((item) => item.student_id === id);

                                    return row ? (
                                        <Avatar key={id} name={row.name} id={id} size="sm" className="ring-2 ring-white" />
                                    ) : null;
                                })}
                            </div>
                            <span className="text-sm font-semibold text-stone-900">{plural(selected.length, 'student')}</span>

                            <label className="ml-auto flex items-center gap-1.5 text-sm text-stone-700">
                                <CalendarDays aria-hidden="true" className="size-4 text-lagoon-700" />
                                <span className="sr-only sm:not-sr-only">Date</span>
                                <Input
                                    type="date"
                                    value={date}
                                    max={today}
                                    onChange={(event) => setDate(event.target.value)}
                                    className={cx('w-auto py-1.5', date !== today && 'ring-2 ring-coin-400')}
                                />
                            </label>
                            <Button variant="ghost" size="icon" onClick={() => setSelected([])} aria-label="Clear selection">
                                <X aria-hidden="true" className="size-5" />
                            </Button>
                        </div>

                        {date !== today && (
                            <p className="text-xs font-medium text-coin-800">Entries will be dated {formatDate(date)}, not today.</p>
                        )}
                        {errorText && (
                            <p role="alert" className="text-xs font-medium text-red-600">
                                {errorText}
                            </p>
                        )}

                        {showCustom ? (
                            <form onSubmit={submitCustom} className="grid grid-cols-3 gap-3">
                                <Field label="Coins" hint="Use - to take away">
                                    <Input
                                        type="number"
                                        inputMode="numeric"
                                        value={custom.amount}
                                        onChange={(event) => setCustom({ ...custom, amount: event.target.value })}
                                        required
                                        autoFocus
                                    />
                                </Field>
                                <Field label="Reason" className="col-span-2">
                                    <Input
                                        value={custom.reason}
                                        onChange={(event) => setCustom({ ...custom, reason: event.target.value })}
                                        required
                                    />
                                </Field>
                                <Field label="Note (optional)" className="col-span-3">
                                    <Input
                                        value={custom.note}
                                        onChange={(event) => setCustom({ ...custom, note: event.target.value })}
                                    />
                                </Field>
                                <Button type="submit" className="col-span-2" disabled={sending}>
                                    Save entry
                                </Button>
                                <Button variant="secondary" onClick={() => setShowCustom(false)}>
                                    Back
                                </Button>
                            </form>
                        ) : (
                            <div className="max-h-[45vh] space-y-3 overflow-y-auto">
                                <PresetGroup title="Give" icon={Plus} reasons={gains} sending={sending} onPick={give} />
                                <PresetGroup title="Take away" icon={Minus} reasons={deductions} sending={sending} onPick={give} />
                                <Button variant="secondary" size="sm" onClick={() => setShowCustom(true)}>
                                    <PencilLine aria-hidden="true" className="size-4" />
                                    Custom amount
                                </Button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </Layout>
    );
}

function PresetGroup({ title, icon: Icon, reasons, sending, onPick }) {
    if (reasons.length === 0) {
        return null;
    }

    const positive = reasons[0].amount > 0;

    return (
        <div>
            <p className="mb-1.5 flex items-center gap-1 text-xs font-semibold tracking-wide text-stone-600 uppercase">
                <Icon aria-hidden="true" className="size-3.5" />
                {title}
            </p>
            <div className="flex flex-wrap gap-2">
                {reasons.map((reason) => (
                    <button
                        key={reason.id}
                        type="button"
                        disabled={sending}
                        onClick={() => onPick({ coin_reason_id: reason.id }, reason.amount)}
                        className={cx(
                            'inline-flex min-h-11 items-center gap-2 rounded-xl px-3.5 text-sm font-medium ring-1 transition ring-inset active:scale-[0.97] disabled:opacity-50',
                            positive
                                ? 'bg-emerald-50 text-emerald-900 ring-emerald-200 hover:bg-emerald-100'
                                : 'bg-red-50 text-red-800 ring-red-200 hover:bg-red-100',
                        )}
                    >
                        {reason.label}
                        <span
                            className={cx(
                                'rounded-lg px-1.5 py-0.5 font-numeric text-xs font-bold',
                                positive ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white',
                            )}
                        >
                            {signed(reason.amount)}
                        </span>
                    </button>
                ))}
            </div>
        </div>
    );
}

/** "+2" rising from a row that just received coins. */
function FloatingAmount({ amount, className }) {
    if (!amount) {
        return null;
    }

    return (
        <span
            aria-hidden="true"
            className={cx(
                'pointer-events-none absolute z-10 inline-flex animate-float-up items-center gap-1 rounded-full px-2 py-0.5 font-numeric text-sm font-bold shadow-sm',
                amount > 0 ? 'bg-coin-300 text-coin-900' : 'bg-red-100 text-red-700',
                className,
            )}
        >
            {amount > 0 && <CoinIcon className="size-3.5" />}
            {signed(amount)}
        </span>
    );
}
