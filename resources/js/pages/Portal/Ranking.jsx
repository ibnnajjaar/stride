import { PortalNav } from '../../components/ClassNav';
import Layout from '../../components/Layout';
import RankingList, { RankBadge } from '../../components/RankingList';
import SeasonSelect from '../../components/SeasonSelect';
import { Card, SectionTitle } from '../../components/ui';

export default function Ranking({ student, classroom, isOwn, seasons, season, ranking }) {
    const base = `/students/${student.id}/classes/${classroom.id}`;
    const mine = ranking.find((row) => row.student_id === student.id);

    return (
        <Layout title={`${classroom.name} · ranking`}>
            <PortalNav student={student} classroom={classroom} isOwn={isOwn} />

            {mine && (
                <Card className="mb-5 flex items-center gap-3 bg-amber-50 ring-amber-200">
                    <RankBadge rank={mine.rank} />
                    <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">
                            {isOwn ? 'You are' : `${student.name} is`} number {mine.rank} of {ranking.length}
                        </p>
                        <p className="text-xs text-stone-600">{season.name}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-2xl font-semibold tabular-nums">{mine.total}</p>
                        <p className="text-xs text-stone-600">coins</p>
                    </div>
                </Card>
            )}

            <SectionTitle action={<SeasonSelect seasons={seasons} season={season} href={base} />}>
                {season.open ? 'Class ranking' : 'Final ranking'}
            </SectionTitle>

            <RankingList ranking={ranking} highlightId={student.id} highlightLabel={isOwn ? 'You' : 'Your child'} />
        </Layout>
    );
}
