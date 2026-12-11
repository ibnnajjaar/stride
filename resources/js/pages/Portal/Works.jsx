import { Link } from '@inertiajs/react';
import { useState } from 'react';
import { PortalNav } from '../../components/ClassNav';
import Layout from '../../components/Layout';
import { Badge, Button, Card, Empty, SectionTitle, StatusBadge, statusLabels } from '../../components/ui';
import { formatDate } from '../../lib/format';

export default function Works({ student, classroom, isOwn, works }) {
    const base = `/students/${student.id}/classes/${classroom.id}/works`;
    const [filter, setFilter] = useState('all');

    const filtered = filter === 'all' ? works : works.filter((work) => work.status === filter);
    const filters = [{ value: 'all', label: 'All' }, ...Object.entries(statusLabels).map(([value, label]) => ({ value, label }))];

    return (
        <Layout title={`${classroom.name} · class works`}>
            <PortalNav student={student} classroom={classroom} isOwn={isOwn} />

            <SectionTitle>Class works</SectionTitle>

            <div className="mb-3 flex gap-1 overflow-x-auto">
                {filters.map((item) => (
                    <Button
                        key={item.value}
                        size="sm"
                        variant={filter === item.value ? 'primary' : 'secondary'}
                        onClick={() => setFilter(item.value)}
                        className="whitespace-nowrap"
                    >
                        {item.label}
                    </Button>
                ))}
            </div>

            {filtered.length === 0 ? (
                <Empty>{filter === 'all' ? 'No class works assigned yet.' : 'No class works with this status.'}</Empty>
            ) : (
                <Card className="divide-y divide-stone-100 p-0">
                    {filtered.map((work) => (
                        <Link key={work.id} href={`${base}/${work.id}`} className="flex items-center gap-3 px-3 py-3 text-sm hover:bg-stone-50">
                            <span className="min-w-0 flex-1">
                                <span className="block truncate font-medium">{work.title}</span>
                                <span className="block text-xs text-stone-500">Due {formatDate(work.due_on)}</span>
                            </span>
                            {work.overdue && <Badge tone="red">Overdue</Badge>}
                            <StatusBadge status={work.status} />
                        </Link>
                    ))}
                </Card>
            )}
        </Layout>
    );
}
