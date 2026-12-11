import { Link } from '@inertiajs/react';
import { CalendarClock, CheckCircle2, ChevronRight, CircleDashed, ClipboardCheck, XCircle } from 'lucide-react';
import { useState } from 'react';
import { PortalNav } from '../../components/ClassNav';
import Layout from '../../components/Layout';
import { Badge, Card, Empty, SectionTitle, SegmentedControl, StatusBadge } from '../../components/ui';
import { cx, formatDate } from '../../lib/format';

const statusIcons = {
    pending: { icon: CircleDashed, className: 'bg-stone-100 text-stone-600' },
    incomplete: { icon: XCircle, className: 'bg-red-50 text-red-600' },
    complete: { icon: CheckCircle2, className: 'bg-emerald-50 text-emerald-700' },
    complete_late: { icon: CheckCircle2, className: 'bg-coin-50 text-coin-700' },
};

const filters = {
    todo: (work) => work.status === 'pending',
    done: (work) => work.status === 'complete' || work.status === 'complete_late',
    incomplete: (work) => work.status === 'incomplete',
    all: () => true,
};

export default function Works({ student, classroom, isOwn, works }) {
    const base = `/students/${student.id}/classes/${classroom.id}/works`;
    const [filter, setFilter] = useState('todo');

    const count = (key) => works.filter(filters[key]).length;
    const filtered = works.filter(filters[filter]);
    const overdue = works.filter((work) => work.overdue).length;

    const emptyMessages = {
        todo: { title: 'All caught up', body: 'There is no work waiting to be checked.' },
        done: { title: 'Nothing completed yet', body: 'Completed work shows up here once the teacher checks it.' },
        incomplete: { title: 'Nothing incomplete', body: 'Work marked incomplete would show up here.' },
        all: { title: 'No class works yet', body: 'Work the teacher assigns will show up here.' },
    };

    return (
        <Layout title={`${classroom.name} · class works`}>
            <PortalNav student={student} classroom={classroom} isOwn={isOwn} />

            <SectionTitle icon={ClipboardCheck}>Class works</SectionTitle>

            {overdue > 0 && (
                <p className="mb-3 flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-700 ring-1 ring-red-200">
                    <CalendarClock aria-hidden="true" className="size-4" />
                    {overdue} {overdue === 1 ? 'work is' : 'works are'} past the due date.
                </p>
            )}

            <div className="-mx-4 mb-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                <SegmentedControl
                    label="Show class works"
                    value={filter}
                    onChange={setFilter}
                    className="flex-nowrap"
                    options={[
                        { value: 'todo', label: 'To do', count: count('todo') },
                        { value: 'done', label: 'Done', count: count('done') },
                        { value: 'incomplete', label: 'Incomplete', count: count('incomplete') },
                        { value: 'all', label: 'All', count: works.length },
                    ]}
                />
            </div>

            {filtered.length === 0 ? (
                <Empty icon={ClipboardCheck} title={emptyMessages[filter].title}>
                    {emptyMessages[filter].body}
                </Empty>
            ) : (
                <Card className="divide-y divide-stone-100 p-0">
                    {filtered.map((work) => {
                        const { icon: Icon, className } = statusIcons[work.status] ?? statusIcons.pending;

                        return (
                            <Link
                                key={work.id}
                                href={`${base}/${work.id}`}
                                className="flex min-h-16 items-center gap-3 px-3 py-3 text-sm transition first:rounded-t-card last:rounded-b-card hover:bg-stone-50"
                            >
                                <span className={cx('grid size-10 shrink-0 place-items-center rounded-xl', className)}>
                                    <Icon aria-hidden="true" className="size-5" />
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate font-medium text-stone-900">{work.title}</span>
                                    <span className={cx('block text-xs', work.overdue ? 'font-medium text-red-700' : 'text-stone-600')}>
                                        Due {formatDate(work.due_on)}
                                    </span>
                                </span>
                                {work.overdue ? <Badge tone="red">Overdue</Badge> : <StatusBadge status={work.status} />}
                                <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-stone-400" />
                            </Link>
                        );
                    })}
                </Card>
            )}
        </Layout>
    );
}
