import { History, SearchX } from 'lucide-react';
import { useState } from 'react';
import { PortalNav } from '../../components/ClassNav';
import Layout from '../../components/Layout';
import { WeeklyTrend } from '../../components/PortalProgress';
import SeasonSelect from '../../components/SeasonSelect';
import {
    Button,
    Card,
    CoinIcon,
    Coins as CoinAmount,
    Empty,
    Field,
    Input,
    SectionTitle,
    SegmentedControl,
} from '../../components/ui';
import { formatDate } from '../../lib/format';

const kinds = [
    { value: 'all', label: 'All' },
    { value: 'gains', label: 'Gained' },
    { value: 'deductions', label: 'Lost' },
];

export default function Coins({ student, classroom, isOwn, seasons, season, entries, total, trend }) {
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

    const clear = () => {
        setKind('all');
        setFrom('');
        setTo('');
    };

    return (
        <Layout title={`${classroom.name} · coins`}>
            <PortalNav student={student} classroom={classroom} isOwn={isOwn} />

            <div className="mb-6 grid gap-3 sm:grid-cols-[minmax(0,15rem)_1fr]">
                <section className="relative flex flex-col justify-between overflow-hidden rounded-card bg-lagoon-900 p-4 text-white shadow-lift">
                    <div className="bg-dots absolute inset-0" aria-hidden="true" />
                    <p className="relative text-sm text-lagoon-200">
                        {isOwn ? 'Your coins' : `${student.name}'s coins`}
                        <span className="block text-xs text-lagoon-300">{season.name}</span>
                    </p>
                    <p className="relative mt-4 flex items-center gap-2 font-numeric text-4xl font-bold">
                        <CoinIcon className="size-8" />
                        <span key={total} className="animate-coin-pop">
                            {total}
                        </span>
                    </p>
                </section>
                {season.open && <WeeklyTrend trend={trend} />}
            </div>

            <SectionTitle icon={History} action={<SeasonSelect seasons={seasons} season={season} href={base} />}>
                Coin history
            </SectionTitle>

            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end">
                <SegmentedControl label="Show entries" value={kind} onChange={setKind} options={kinds} className="self-start" />
                <div className="grid grid-cols-2 gap-2 sm:ml-auto sm:w-80">
                    <Field label="From">
                        <Input type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
                    </Field>
                    <Field label="To">
                        <Input type="date" value={to} onChange={(event) => setTo(event.target.value)} />
                    </Field>
                </div>
            </div>

            {filtered.length === 0 ? (
                filtering ? (
                    <Empty
                        icon={SearchX}
                        title="No entries match"
                        action={
                            <Button variant="secondary" size="sm" onClick={clear}>
                                Clear filters
                            </Button>
                        }
                    >
                        Try a wider date range or show all entries.
                    </Empty>
                ) : (
                    <Empty icon={History} title="No coins yet this season">
                        Coins given or taken in class show up here with the reason and date.
                    </Empty>
                )
            ) : (
                <Card className="divide-y divide-stone-100 p-0">
                    {filtered.map((entry) => (
                        <div key={entry.id} className="flex items-center gap-3 px-3 py-3 text-sm">
                            <span
                                className={
                                    entry.amount >= 0
                                        ? 'grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-50'
                                        : 'grid size-10 shrink-0 place-items-center rounded-xl bg-red-50'
                                }
                            >
                                <CoinAmount amount={entry.amount} className="text-sm" />
                            </span>
                            <div className="min-w-0 flex-1">
                                <p className="font-medium text-stone-900">{entry.reason}</p>
                                <p className="text-xs text-stone-600">
                                    {formatDate(entry.date)}
                                    {entry.note && ` · ${entry.note}`}
                                </p>
                            </div>
                            <div className="text-right">
                                <p className="text-xs text-stone-600">Total</p>
                                <p className="font-numeric text-sm font-semibold text-stone-900">{entry.running_total}</p>
                            </div>
                        </div>
                    ))}
                </Card>
            )}
        </Layout>
    );
}
