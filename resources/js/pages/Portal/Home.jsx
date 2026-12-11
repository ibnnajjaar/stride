import { Link, usePage } from '@inertiajs/react';
import { CalendarClock, ChevronRight, PartyPopper, School } from 'lucide-react';
import Layout from '../../components/Layout';
import { Avatar, classColour, CoinTotal, Empty, PageHeader } from '../../components/ui';
import { cx, formatDate } from '../../lib/format';

export default function Home({ contexts }) {
    const { auth } = usePage().props;
    const isParent = auth.user.role === 'parent';
    const firstName = auth.user.name.split(' ')[0];

    return (
        <Layout title="My classes">
            <PageHeader
                eyebrow={`Hello, ${firstName}`}
                title={isParent ? "Your children's classes" : 'Your classes'}
            />

            {contexts.length === 0 ? (
                <Empty icon={School} title="No classes yet">
                    {isParent
                        ? 'Ask the teacher to link your account to your child.'
                        : 'Ask your teacher to add you to a class.'}
                </Empty>
            ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                    {contexts.map((context) => (
                        <ClassCard key={`${context.student.id}-${context.classroom.id}`} context={context} isParent={isParent} />
                    ))}
                </div>
            )}
        </Layout>
    );
}

function ClassCard({ context, isParent }) {
    const colour = classColour(context.classroom.id);
    const work = context.next_work;

    return (
        <Link
            href={`/students/${context.student.id}/classes/${context.classroom.id}`}
            className="group relative flex flex-col overflow-hidden rounded-card bg-white shadow-card ring-1 ring-stone-200/80 transition hover:-translate-y-0.5 hover:shadow-lift"
        >
            <span aria-hidden="true" className={cx('h-1.5', colour.bar)} />
            <div className="flex flex-1 flex-col gap-4 p-4">
                <div className="flex items-start gap-3">
                    {isParent && <Avatar name={context.student.name} id={context.student.id} size="lg" />}
                    <div className="min-w-0 flex-1">
                        <p className="font-display text-lg leading-tight font-bold text-stone-950">{context.classroom.name}</p>
                        {isParent && <p className="text-sm text-stone-600">{context.student.name}</p>}
                    </div>
                    <ChevronRight
                        aria-hidden="true"
                        className="size-5 text-stone-400 transition group-hover:translate-x-0.5 group-hover:text-lagoon-700"
                    />
                </div>

                <div className="flex items-end justify-between gap-3">
                    <div>
                        <p className="text-xs text-stone-600">Coins</p>
                        <CoinTotal total={context.total} className="text-2xl" />
                    </div>
                    {context.rank && (
                        <div className="rounded-xl bg-stone-100 px-3 py-1.5 text-right">
                            <p className="text-xs text-stone-600">Rank</p>
                            <p className="font-numeric text-lg font-bold text-stone-900">
                                #{context.rank}
                                <span className="text-sm font-medium text-stone-600"> of {context.of}</span>
                            </p>
                        </div>
                    )}
                </div>

                <div
                    className={cx(
                        'mt-auto flex items-center gap-2 rounded-xl px-3 py-2 text-sm',
                        !work && 'bg-emerald-50 text-emerald-800',
                        work && !work.overdue && 'bg-stone-100 text-stone-700',
                        work?.overdue && 'bg-red-50 text-red-700',
                    )}
                >
                    {work ? (
                        <>
                            <CalendarClock aria-hidden="true" className="size-4 shrink-0" />
                            <span className="min-w-0 flex-1 truncate">
                                <span className="font-medium">{work.title}</span>
                            </span>
                            <span className="shrink-0 text-xs font-semibold">
                                {work.overdue ? 'Overdue' : `Due ${formatDate(work.due_on)}`}
                            </span>
                        </>
                    ) : (
                        <>
                            <PartyPopper aria-hidden="true" className="size-4 shrink-0" />
                            No work waiting
                        </>
                    )}
                </div>
            </div>
        </Link>
    );
}
