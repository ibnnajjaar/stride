import { Link } from '@inertiajs/react';
import { CalendarCheck, CalendarClock, CheckCircle2, ChevronLeft, CircleDashed, MessageSquareQuote, XCircle } from 'lucide-react';
import { PortalNav } from '../../components/ClassNav';
import Layout from '../../components/Layout';
import WorkResources from '../../components/WorkResources';
import { Card } from '../../components/ui';
import { cx, formatDate } from '../../lib/format';

const heroes = {
    pending: { icon: CircleDashed, label: 'Not checked yet', className: 'bg-stone-100 text-stone-800 ring-stone-200' },
    incomplete: { icon: XCircle, label: 'Incomplete', className: 'bg-red-50 text-red-800 ring-red-200' },
    complete: { icon: CheckCircle2, label: 'Complete', className: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
    complete_late: { icon: CheckCircle2, label: 'Complete, after the due date', className: 'bg-coin-50 text-coin-900 ring-coin-200' },
};

export default function Work({ student, classroom, isOwn, work }) {
    const base = `/students/${student.id}/classes/${classroom.id}/works`;
    const hero = work.overdue
        ? { icon: CalendarClock, label: 'Overdue: past the due date', className: 'bg-red-50 text-red-800 ring-red-200' }
        : (heroes[work.status] ?? heroes.pending);
    const HeroIcon = hero.icon;

    return (
        <Layout title={work.title}>
            <PortalNav student={student} classroom={classroom} isOwn={isOwn} />

            <Link href={base} className="mb-3 inline-flex min-h-8 items-center gap-1 text-sm text-stone-600 hover:text-stone-900">
                <ChevronLeft aria-hidden="true" className="size-4" />
                Class works
            </Link>

            <div className={cx('mb-4 flex items-center gap-3 rounded-card px-4 py-3 ring-1', hero.className)}>
                <HeroIcon aria-hidden="true" className="size-6 shrink-0" />
                <p className="font-display text-base font-semibold">{hero.label}</p>
            </div>

            <Card>
                <h2 className="text-xl font-bold text-stone-950">{work.title}</h2>

                <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-stone-600">
                    <div className="flex items-center gap-1.5">
                        <CalendarCheck aria-hidden="true" className="size-4" />
                        <dt>Assigned</dt>
                        <dd className="font-medium text-stone-800">{formatDate(work.assigned_on)}</dd>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <CalendarClock aria-hidden="true" className="size-4" />
                        <dt>Due</dt>
                        <dd className={cx('font-medium', work.overdue ? 'text-red-700' : 'text-stone-800')}>
                            {formatDate(work.due_on)}
                        </dd>
                    </div>
                </dl>

                {work.description && (
                    <p className="mt-4 text-sm leading-relaxed whitespace-pre-line text-stone-800">{work.description}</p>
                )}

                <WorkResources work={work} />

                {work.remark && (
                    <figure className="mt-5 flex gap-3 rounded-xl bg-lagoon-50 px-4 py-3 ring-1 ring-lagoon-100">
                        <MessageSquareQuote aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-lagoon-700" />
                        <div>
                            <figcaption className="text-xs font-semibold text-lagoon-800">Teacher's remark</figcaption>
                            <blockquote className="mt-0.5 text-sm text-stone-800">{work.remark}</blockquote>
                        </div>
                    </figure>
                )}
            </Card>
        </Layout>
    );
}
