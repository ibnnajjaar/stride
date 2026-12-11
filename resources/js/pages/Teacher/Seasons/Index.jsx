import { router, useForm } from '@inertiajs/react';
import { ClassNav } from '../../../components/ClassNav';
import Layout from '../../../components/Layout';
import RankingList from '../../../components/RankingList';
import { Badge, Button, Card, Field, Input, SectionTitle } from '../../../components/ui';
import { cx, formatDate } from '../../../lib/format';

export default function Index({ classroom, seasons, selected, ranking, suggestedName }) {
    const base = `/teacher/classes/${classroom.id}/seasons`;
    const form = useForm({ name: suggestedName });

    const start = (event) => {
        event.preventDefault();

        const question = `Start "${form.data.name}"? The current season closes and every student starts again from zero. Past seasons stay viewable.`;

        if (window.confirm(question)) {
            form.post(base);
        }
    };

    return (
        <Layout title={`${classroom.name} · seasons`}>
            <ClassNav classroom={classroom} current="seasons" />

            {!classroom.archived && (
                <Card className="mb-6">
                    <SectionTitle>Start a new season</SectionTitle>
                    <p className="mb-3 text-sm text-stone-500">
                        Coin totals restart at zero. The season that is open now is closed and kept with its final
                        ranking.
                    </p>
                    <form onSubmit={start} className="flex flex-col gap-3 sm:flex-row sm:items-end">
                        <Field label="Name of the new season" error={form.errors.name} className="flex-1">
                            <Input
                                value={form.data.name}
                                onChange={(event) => form.setData('name', event.target.value)}
                                placeholder="For example, Term 2"
                                required
                            />
                        </Field>
                        <Button type="submit" variant="accent" disabled={form.processing}>
                            Start new season
                        </Button>
                    </form>
                </Card>
            )}

            <SectionTitle>Seasons</SectionTitle>
            <div className="mb-6 flex flex-wrap gap-2">
                {seasons.map((season) => (
                    <button
                        key={season.id}
                        type="button"
                        onClick={() => router.get(base, { season: season.id }, { preserveScroll: true })}
                        className={cx(
                            'rounded-lg px-3 py-2 text-left text-sm ring-1 ring-inset',
                            season.id === selected.id
                                ? 'bg-stone-900 text-white ring-stone-900'
                                : 'bg-white text-stone-700 ring-stone-300 hover:bg-stone-100',
                        )}
                    >
                        <span className="block font-medium">
                            {season.name} {season.open && <Badge tone="green">Current</Badge>}
                        </span>
                        <span className="block text-xs opacity-70">
                            {formatDate(season.started_on)} to {season.ended_on ? formatDate(season.ended_on) : 'now'}
                        </span>
                    </button>
                ))}
            </div>

            <SectionTitle>
                {selected.open ? 'Ranking so far' : 'Final ranking'}{' '}
                <span className="font-normal text-stone-500">· {selected.name}</span>
            </SectionTitle>
            <RankingList ranking={ranking} />
        </Layout>
    );
}
