import { useState } from 'react';
import { PortalNav } from '../../components/ClassNav';
import Layout from '../../components/Layout';
import SeasonSelect from '../../components/SeasonSelect';
import { Button, Card, Coins as CoinAmount, Empty, Field, Input, SectionTitle } from '../../components/ui';
import { formatDate } from '../../lib/format';

const kinds = [
    { value: 'all', label: 'All' },
    { value: 'gains', label: 'Gained' },
    { value: 'deductions', label: 'Lost' },
];

export default function Coins({ student, classroom, isOwn, seasons, season, entries, total }) {
    const base = `/students/${student.id}/classes/${classroom.id}/coins`;
    const [kind, setKind] = useState('all');
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');

    const filtered = entries.filter((entry) => {
        if (kind === 'gains' && entry.amount < 0) {
            return false;
        }

        if (kind === 'deductions' && entry.amount > 0) {
            return false;
        }

        if (from && entry.date < from) {
            return false;
        }

        return !(to && entry.date > to);
    });

    const filtering = kind !== 'all' || from !== '' || to !== '';

    return (
        <Layout title={`${classroom.name} · coins`}>
            <PortalNav student={student} classroom={classroom} isOwn={isOwn} />

            <Card className="mb-5 flex items-center justify-between bg-amber-50 ring-amber-200">
                <div>
                    <p className="text-sm font-semibold">{isOwn ? 'Your coins' : `${student.name}'s coins`}</p>
                    <p className="text-xs text-stone-600">{season.name}</p>
                </div>
                <p className="text-2xl font-semibold tabular-nums">{total}</p>
            </Card>

            <SectionTitle action={<SeasonSelect seasons={seasons} season={season} href={base} />}>
                Coin history
            </SectionTitle>

            <div className="mb-3 flex flex-wrap items-end gap-2">
                <div className="flex gap-1">
                    {kinds.map((item) => (
                        <Button
                            key={item.value}
                            size="sm"
                            variant={kind === item.value ? 'primary' : 'secondary'}
                            onClick={() => setKind(item.value)}
                        >
                            {item.label}
                        </Button>
                    ))}
                </div>
                <Field label="From" className="w-36">
                    <Input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="py-1.5 text-xs" />
                </Field>
                <Field label="To" className="w-36">
                    <Input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="py-1.5 text-xs" />
                </Field>
            </div>

            {filtered.length === 0 ? (
                <Empty>{filtering ? 'No entries match these filters.' : 'No coins given or taken in this season yet.'}</Empty>
            ) : (
                <Card className="divide-y divide-stone-100 p-0">
                    {filtered.map((entry) => (
                        <div key={entry.id} className="flex items-start gap-3 px-3 py-2.5 text-sm">
                            <div className="min-w-0 flex-1">
                                <p className="font-medium">{entry.reason}</p>
                                <p className="text-xs text-stone-500">
                                    {formatDate(entry.date)}
                                    {entry.note && ` · ${entry.note}`}
                                </p>
                            </div>
                            <div className="text-right">
                                <CoinAmount amount={entry.amount} />
                                <p className="text-xs text-stone-500 tabular-nums">Total {entry.running_total}</p>
                            </div>
                        </div>
                    ))}
                </Card>
            )}
        </Layout>
    );
}
