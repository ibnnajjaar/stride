import { Link } from '@inertiajs/react';
import { PortalNav } from '../../components/ClassNav';
import Layout from '../../components/Layout';
import WorkResources from '../../components/WorkResources';
import { Badge, Card, StatusBadge } from '../../components/ui';
import { formatDate } from '../../lib/format';

export default function Work({ student, classroom, isOwn, work }) {
    const base = `/students/${student.id}/classes/${classroom.id}/works`;

    return (
        <Layout title={work.title}>
            <PortalNav student={student} classroom={classroom} isOwn={isOwn} />

            <Link href={base} className="mb-2 inline-block text-sm text-stone-500 hover:text-stone-800">
                ← Class works
            </Link>

            <Card>
                <div className="flex flex-wrap items-start justify-between gap-2">
                    <h2 className="text-lg font-semibold">{work.title}</h2>
                    <div className="flex gap-1.5">
                        {work.overdue && <Badge tone="red">Overdue</Badge>}
                        <StatusBadge status={work.status} />
                    </div>
                </div>

                <p className="mt-0.5 text-sm text-stone-500">
                    Assigned {formatDate(work.assigned_on)} · Due {formatDate(work.due_on)}
                </p>

                {work.description && <p className="mt-4 text-sm whitespace-pre-line text-stone-700">{work.description}</p>}

                <WorkResources work={work} />

                {work.remark && (
                    <div className="mt-4 rounded-lg bg-stone-50 px-3 py-2 text-sm ring-1 ring-stone-200">
                        <p className="text-xs font-medium text-stone-500">Teacher's remark</p>
                        <p className="mt-0.5">{work.remark}</p>
                    </div>
                )}
            </Card>
        </Layout>
    );
}
