import { Link, usePage } from '@inertiajs/react';
import Layout from '../../components/Layout';
import { Card, Empty, SectionTitle } from '../../components/ui';

export default function Home({ contexts }) {
    const { auth } = usePage().props;
    const isParent = auth.user.role === 'parent';

    return (
        <Layout title="My classes">
            <SectionTitle>{isParent ? "Your children's classes" : 'Your classes'}</SectionTitle>

            {contexts.length === 0 ? (
                <Empty>
                    {isParent
                        ? 'No classes to show yet. Ask the teacher to link your account to your child.'
                        : 'You are not in a class yet. Ask your teacher to add you.'}
                </Empty>
            ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                    {contexts.map((context) => (
                        <Link
                            key={`${context.student.id}-${context.classroom.id}`}
                            href={`/students/${context.student.id}/classes/${context.classroom.id}`}
                        >
                            <Card className="transition hover:ring-amber-400">
                                <span className="block text-base font-semibold">{context.classroom.name}</span>
                                {isParent && <span className="text-sm text-stone-500">{context.student.name}</span>}
                            </Card>
                        </Link>
                    ))}
                </div>
            )}
        </Layout>
    );
}
