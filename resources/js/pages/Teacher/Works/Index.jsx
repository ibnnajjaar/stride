import { Link, useForm } from '@inertiajs/react';
import { useState } from 'react';
import { ClassNav } from '../../../components/ClassNav';
import Layout from '../../../components/Layout';
import WorkForm from '../../../components/WorkForm';
import { Badge, Button, Card, Empty, SectionTitle } from '../../../components/ui';
import { formatDate } from '../../../lib/format';

export default function Index({ classroom, works, students, today }) {
    const [creating, setCreating] = useState(false);
    const form = useForm({
        title: '',
        description: '',
        assigned_on: today,
        due_on: today,
        links: [],
        attachments: [],
        remove_attachment_ids: [],
        whole_class: true,
        student_ids: [],
    });

    const submit = (event) => {
        event.preventDefault();

        if (!form.data.whole_class && form.data.student_ids.length === 0) {
            form.setError('student_ids', 'Choose at least one student, or assign to the whole class.');

            return;
        }

        form.transform((data) => ({
            ...data,
            student_ids: data.whole_class ? [] : data.student_ids,
        }));

        form.post(`/teacher/classes/${classroom.id}/works`, { forceFormData: true });
    };

    return (
        <Layout title={`${classroom.name} · class works`}>
            <ClassNav classroom={classroom} current="works" />

            <SectionTitle
                action={
                    !classroom.archived &&
                    !creating && (
                        <Button size="sm" onClick={() => setCreating(true)} disabled={students.length === 0}>
                            New class work
                        </Button>
                    )
                }
            >
                Class works
            </SectionTitle>

            {students.length === 0 && (
                <p className="mb-3 text-sm text-stone-500">Add students to the class before assigning work.</p>
            )}

            {creating && (
                <Card className="mb-6">
                    <WorkForm
                        form={form}
                        onSubmit={submit}
                        submitLabel="Assign"
                        students={students}
                        onCancel={() => setCreating(false)}
                    />
                </Card>
            )}

            {works.length === 0 ? (
                <Empty>No class works yet.</Empty>
            ) : (
                <Card className="divide-y divide-stone-100 p-0">
                    {works.map((work) => (
                        <Link
                            key={work.id}
                            href={`/teacher/works/${work.id}`}
                            className="flex items-center gap-3 px-3 py-3 text-sm hover:bg-stone-50"
                        >
                            <span className="min-w-0 flex-1">
                                <span className="block truncate font-medium">{work.title}</span>
                                <span className="block text-xs text-stone-500">Due {formatDate(work.due_on)}</span>
                            </span>
                            {work.pending_count > 0 ? (
                                <Badge>{work.pending_count} to check</Badge>
                            ) : (
                                <Badge tone="green">All checked</Badge>
                            )}
                            <span className="text-xs text-stone-500 tabular-nums">
                                {work.done_count}/{work.assigned_count} done
                            </span>
                        </Link>
                    ))}
                </Card>
            )}
        </Layout>
    );
}
