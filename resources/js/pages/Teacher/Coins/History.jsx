import { Link, router, useForm } from '@inertiajs/react';
import { Ban, ChevronLeft, History as HistoryIcon, Pencil, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { AuditTrail } from '../../../components/AuditTrail';
import { ClassNav } from '../../../components/ClassNav';
import { confirmAction } from '../../../components/feedback';
import Layout from '../../../components/Layout';
import SeasonSelect from '../../../components/SeasonSelect';
import { Avatar, Badge, Button, Card, Coins, CoinTotal, Empty, Field, Input } from '../../../components/ui';
import { cx, formatDate } from '../../../lib/format';

function Entry({ entry, today, readOnly }) {
    const [editing, setEditing] = useState(false);
    const form = useForm({
        amount: entry.amount,
        reason: entry.reason,
        note: entry.note ?? '',
        entry_date: entry.date,
    });

    const save = (event) => {
        event.preventDefault();
        form.put(`/teacher/coins/${entry.id}`, {
            preserveScroll: true,
            onSuccess: () => setEditing(false),
        });
    };

    const toggleCancel = async () => {
        const confirmed = await confirmAction(
            entry.cancelled
                ? {
                      title: 'Restore this entry?',
                      message: 'It counts towards the total again.',
                      confirmLabel: 'Restore entry',
                      tone: 'primary',
                  }
                : {
                      title: 'Cancel this entry?',
                      message: 'It stops counting and is hidden from the student and parents. You can restore it later.',
                      confirmLabel: 'Cancel entry',
                  },
        );

        if (confirmed) {
            router.post(`/teacher/coins/${entry.id}/cancel`, {}, { preserveScroll: true });
        }
    };

    if (editing) {
        return (
            <form onSubmit={save} className="grid grid-cols-2 gap-3 bg-lagoon-50/40 px-3 py-3 sm:px-4">
                <Field label="Amount" error={form.errors.amount}>
                    <Input
                        type="number"
                        value={form.data.amount}
                        onChange={(event) => form.setData('amount', event.target.value)}
                        required
                    />
                </Field>
                <Field label="Date" error={form.errors.entry_date}>
                    <Input
                        type="date"
                        max={today}
                        value={form.data.entry_date}
                        onChange={(event) => form.setData('entry_date', event.target.value)}
                        required
                    />
                </Field>
                <Field label="Reason" error={form.errors.reason} className="col-span-2">
                    <Input
                        value={form.data.reason}
                        onChange={(event) => form.setData('reason', event.target.value)}
                        required
                    />
                </Field>
                <Field label="Note" error={form.errors.note} className="col-span-2">
                    <Input value={form.data.note} onChange={(event) => form.setData('note', event.target.value)} />
                </Field>
                <div className="col-span-2 flex gap-2">
                    <Button type="submit" size="sm" disabled={form.processing}>
                        Save correction
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
                        Discard changes
                    </Button>
                </div>
            </form>
        );
    }

    return (
        <div className={cx('flex items-start gap-3 px-3 py-3 text-sm sm:px-4', entry.cancelled && 'bg-stone-50')}>
            <div className="w-14 shrink-0 pt-0.5">
                {entry.cancelled ? <Badge>Cancelled</Badge> : <Coins amount={entry.amount} icon />}
            </div>
            <div className="min-w-0 flex-1">
                <p className={cx('font-medium text-stone-900', entry.cancelled && 'text-stone-600 line-through')}>
                    {entry.reason}
                </p>
                <p className="text-xs text-stone-600">
                    {formatDate(entry.date)}
                    {entry.note && ` · ${entry.note}`}
                    <span className="tabular-nums"> · total {entry.running_total}</span>
                </p>
                {entry.audits && (
                    <div className="mt-1.5">
                        <AuditTrail audits={entry.audits} />
                    </div>
                )}
            </div>
            {!readOnly && (
                <div className="flex shrink-0 items-center gap-0.5">
                    {!entry.cancelled && (
                        <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Correct entry: ${entry.reason}`}
                            title="Correct"
                            onClick={() => setEditing(true)}
                        >
                            <Pencil aria-hidden="true" className="size-4" />
                        </Button>
                    )}
                    <Button
                        variant="ghost"
                        size="icon"
                        className={entry.cancelled ? 'text-emerald-700 hover:bg-emerald-50' : 'text-red-600 hover:bg-red-50'}
                        aria-label={entry.cancelled ? `Restore entry: ${entry.reason}` : `Cancel entry: ${entry.reason}`}
                        title={entry.cancelled ? 'Restore entry' : 'Cancel entry'}
                        onClick={toggleCancel}
                    >
                        {entry.cancelled ? (
                            <RotateCcw aria-hidden="true" className="size-4" />
                        ) : (
                            <Ban aria-hidden="true" className="size-4" />
                        )}
                    </Button>
                </div>
            )}
        </div>
    );
}

export default function History({ classroom, student, seasons, season, entries, today }) {
    const base = `/teacher/classes/${classroom.id}/students/${student.id}/coins`;
    const total = entries.length > 0 ? entries[0].running_total : 0;

    return (
        <Layout title={`${student.name} · coins`}>
            <ClassNav classroom={classroom} current="coins" />

            <Link
                href={`/teacher/classes/${classroom.id}`}
                className="mb-2 inline-flex min-h-8 items-center gap-1 text-sm text-stone-600 hover:text-stone-900"
            >
                <ChevronLeft aria-hidden="true" className="size-4" />
                Coins
            </Link>

            <Card className="mb-5 flex flex-wrap items-center gap-4">
                <Avatar name={student.name} id={student.id} size="lg" />
                <div className="min-w-0 flex-1">
                    <h2 className="truncate text-xl font-bold">{student.name}</h2>
                    <p className="text-sm text-stone-600">{season.name}</p>
                </div>
                <div className="text-right">
                    <CoinTotal total={total} className="text-3xl" />
                    <p className="text-xs text-stone-600">coins this season</p>
                </div>
                <SeasonSelect seasons={seasons} season={season} href={base} />
            </Card>

            {entries.length === 0 ? (
                <Empty icon={HistoryIcon} title="No entries in this season">
                    Coins given to {student.name} in {season.name} will be listed here.
                </Empty>
            ) : (
                <Card className="divide-y divide-stone-100 p-0">
                    {entries.map((entry) => (
                        <Entry key={entry.id} entry={entry} today={today} readOnly={classroom.archived} />
                    ))}
                </Card>
            )}
        </Layout>
    );
}
