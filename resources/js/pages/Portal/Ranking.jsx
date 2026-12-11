import { PortalNav } from '../../components/ClassNav';
import Layout from '../../components/Layout';
import { StandingHero } from '../../components/PortalProgress';
import RankingList from '../../components/RankingList';
import SeasonSelect from '../../components/SeasonSelect';
import { SectionTitle } from '../../components/ui';
import { Trophy } from 'lucide-react';

export default function Ranking({ student, classroom, isOwn, seasons, season, ranking, standing }) {
    const base = `/students/${student.id}/classes/${classroom.id}`;

    return (
        <Layout title={`${classroom.name} · ranking`}>
            <PortalNav student={student} classroom={classroom} isOwn={isOwn} />

            {standing && <StandingHero standing={standing} student={student} isOwn={isOwn} season={season} />}

            <SectionTitle icon={Trophy} action={<SeasonSelect seasons={seasons} season={season} href={base} />}>
                {season.open ? 'Class ranking' : 'Final ranking'}
            </SectionTitle>

            <RankingList ranking={ranking} highlightId={student.id} highlightLabel={isOwn ? 'You' : 'Your child'} />
        </Layout>
    );
}
