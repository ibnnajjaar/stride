import { useForm } from '@inertiajs/react';
import { CalendarRange, Flag, RotateCcw, TriangleAlert, Trophy } from 'lucide-react';
import { ClassNav } from '../../../components/ClassNav';
import { confirmAction } from '../../../components/feedback';
import Layout from '../../../components/Layout';
import RankingList from '../../../components/RankingList';
import SeasonSelect from '../../../components/SeasonSelect';
import { Badge, Button, Card, Field, Input, SectionTitle } from '../../../components/ui';
import { cx, formatDate } from '../../../lib/format';

function seasonDates(season) {
    return `${formatDate(season.started_on)} to ${season.ended_on ? formatDate(season.ended_on) : 'now'}`;
}

export default function Index({ classroom, seasons, selected, ranking, suggestedName }) {
    const base = `/teacher/classes/${classroom.id}/seasons`;
    const form = useForm({ name: suggestedName });

    const start = async (event) => {
        event.preventDefault();

        const confirmed = await confirmAction({
            title: `Start "${form.data.name}"?`,
            message: 'The current season closes and every student starts again from zero. Past seasons stay viewable.',
            confirmLabel: 'Start season',
        });

        if (confirmed) {
            form.post(base);
        }
    };

    return (
        <Layout title={`${classroom.name} · seasons`}>
            <ClassNav classroom={classroom} current="seasons" />

            <SectionTitle icon={Trophy} action={<SeasonSelect seasons={seasons} season={selected} href={base} />}>
                {selected.open ? 'Ranking so far' : 'Final ranking'}
            </SectionTitle>
            <p className="-mt-2 mb-3 flex flex-wrap items-center gap-2 text-sm text-stone-600">
                <span className="font-medium text-stone-800">{selected.name}</span>
                {selected.open ? <Badge tone="green">Current</Badge> : <Badge>Closed</Badge>}
                <span>{seasonDates(selected)}</span>
            </p>
            <RankingList ranking={ranking} />

            <div className="mt-8">
                <SectionTitle icon={CalendarRange}>Season history</SectionTitle>
            </div>
            <ol className="relative mb-8 space-y-3 border-l-2 border-stone-200 pl-5">
                {seasons.map((season) => (
                    <li key={season.id} className="relative">
                        <span
                            aria-hidden="true"
                            className={cx(
                                'absolute top-1.5 -left-[1.6rem] size-3 rounded-full ring-4 ring-stone-100',
                                season.open ? 'bg-emerald-500' : 'bg-stone-400',
                            )}
                        />
                        <p
                            className={cx(
                                'flex flex-wrap items-center gap-2 text-sm font-medium',
                                season.id === selected.id ? 'text-lagoon-800' : 'text-stone-900',
                            )}
                        >
                            <Flag aria-hidden="true" className="size-3.5" />
                            {season.name}
                            {season.open && <Badge tone="green">Current</Badge>}
                            {season.id === selected.id && <span className="text-xs font-normal">(showing)</span>}
                        </p>
                        <p className="text-xs text-stone-600">{seasonDates(season)}</p>
                    </li>
                ))}
            </ol>

            {!classroom.archived && (
                <Card className="bg-red-50/40 ring-red-200">
                    <div className="flex gap-3">
                        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-red-100 text-red-700">
                            <TriangleAlert aria-hidden="true" className="size-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                            <h2 className="font-semibold text-red-900">Start a new season</h2>
                            <p className="mt-0.5 text-sm text-stone-700">
                                Every student's total restarts at zero. The open season closes and is kept with its
                                final ranking. This cannot be undone.
                            </p>
                            <form onSubmit={start} className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
                                <Field label="Name of the new season" error={form.errors.name} className="flex-1">
                                    <Input
                                        value={form.data.name}
                                        onChange={(event) => form.setData('name', event.target.value)}
                                        placeholder="For example, Term 2"
                                        required
                                    />
                                </Field>
                                <Button type="submit" variant="danger-solid" disabled={form.processing}>
                                    <RotateCcw aria-hidden="true" className="size-4" />
                                    Start new season
                                </Button>
                            </form>
                        </div>
                    </div>
                </Card>
            )}
        </Layout>
    );
}
