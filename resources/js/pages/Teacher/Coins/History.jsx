import { Link, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import { AuditTrail } from '../../../components/AuditTrail';
import { ClassNav } from '../../../components/ClassNav';
import Layout from '../../../components/Layout';
import { Badge, Button, Card, Coins, Empty, Field, Input, Select } from '../../../components/ui';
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

    const toggleCancel = () => {
        const question = entry.cancelled
            ? 'Restore this entry? It counts towards the total again.'
            : 'Cancel this entry? It stops counting and is hidden from the student and parents.';

        if (window.confirm(question)) {
            router.post(`/teacher/coins/${entry.id}/cancel`, {}, { preserveScroll: true });
        }
    };

    if (editing) {
        return (
            <form onSubmit={save} className="grid grid-cols-2 gap-3 px-3 py-3">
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
                        Save
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
                        Cancel
                    </Button>
                </div>
            </form>
        );
    }

    return (
        <div className={cx('flex items-start gap-3 px-3 py-2.5 text-sm', entry.cancelled && 'bg-stone-50')}>
            <div className="min-w-0 flex-1">
                <p className={cx('font-medium', entry.cancelled && 'text-stone-400 line-through')}>{entry.reason}</p>
                <p className="text-xs text-stone-500">
                    {formatDate(entry.date)}
                    {entry.note && ` · ${entry.note}`}
                </p>
                {!readOnly && (
                    <div className="mt-1.5 flex gap-2">
                        {!entry.cancelled && (
                            <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
                                Correct
                            </Button>
                        )}
                        <Button variant="ghost" size="sm" onClick={toggleCancel}>
                            {entry.cancelled ? 'Restore' : 'Cancel entry'}
                        </Button>
                    </div>
                )}
                {entry.audits && (
                    <div className="mt-1.5">
                        <AuditTrail audits={entry.audits} />
                    </div>
                )}
            </div>
            <div className="text-right">
                {entry.cancelled ? <Badge>Cancelled</Badge> : <Coins amount={entry.amount} />}
                <p className="text-xs text-stone-500 tabular-nums">Total {entry.running_total}</p>
            </div>
        </div>
    );
}

export default function History({ classroom, student, seasons, season, entries, today }) {
    const base = `/teacher/classes/${classroom.id}/students/${student.id}/coins`;
    const total = entries.length > 0 ? entries[0].running_total : 0;

    return (
        <Layout title={`${student.name} · coins`}>
            <ClassNav classroom={classroom} current="coins" />

            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                    <Link href={`/teacher/classes/${classroom.id}`} className="text-sm text-stone-500 hover:text-stone-800">
                        ← Ranking
                    </Link>
                    <h2 className="text-lg font-semibold">{student.name}</h2>
                    <p className="text-sm text-stone-500">
                        {total} coins in {season.name}
                    </p>
                </div>

                {seasons.length > 1 && (
                    <Select
                        className="w-auto"
                        value={season.id}
                        onChange={(event) => router.get(base, { season: event.target.value }, { preserveScroll: true })}
                        aria-label="Season"
                    >
                        {seasons.map((item) => (
                            <option key={item.id} value={item.id}>
                                {item.name}
                                {item.open ? ' (current)' : ''}
                            </option>
                        ))}
                    </Select>
                )}
            </div>

            {entries.length === 0 ? (
                <Empty>No entries in this season.</Empty>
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
