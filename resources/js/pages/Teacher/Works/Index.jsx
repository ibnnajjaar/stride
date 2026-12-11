import { Link, useForm } from '@inertiajs/react';
import { AlertTriangle, CalendarClock, CheckCircle2, ChevronRight, ClipboardCheck, Plus, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { ClassNav } from '../../../components/ClassNav';
import Layout from '../../../components/Layout';
import WorkForm from '../../../components/WorkForm';
import { Badge, Button, ButtonLink, Card, Empty, SectionTitle } from '../../../components/ui';
import { cx, formatDate } from '../../../lib/format';

const DAY = 24 * 60 * 60 * 1000;

/** How a work's due date relates to today, for emphasis in the list. */
function dueState(work, today) {
    const days = Math.round((new Date(`${work.due_on}T00:00:00`) - new Date(`${today}T00:00:00`)) / DAY);

    if (work.pending_count === 0) {
        return { tone: 'done', label: `Due ${formatDate(work.due_on)}` };
    }

    if (days < 0) {
        return { tone: 'overdue', label: `Was due ${formatDate(work.due_on)}` };
    }

    if (days === 0) {
        return { tone: 'soon', label: 'Due today' };
    }

    if (days <= 2) {
        return { tone: 'soon', label: days === 1 ? 'Due tomorrow' : `Due in ${days} days` };
    }

    return { tone: 'later', label: `Due ${formatDate(work.due_on)}` };
}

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
                icon={ClipboardCheck}
                action={
                    !classroom.archived &&
                    !creating &&
                    students.length > 0 && (
                        <Button size="sm" onClick={() => setCreating(true)}>
                            <Plus aria-hidden="true" className="size-4" />
                            New class work
                        </Button>
                    )
                }
            >
                Class works
            </SectionTitle>

            {creating && (
                <Card className="mb-6">
                    <h2 className="mb-4 text-lg font-semibold">New class work</h2>
                    <WorkForm
                        form={form}
                        onSubmit={submit}
                        submitLabel="Assign"
                        students={students}
                        onCancel={() => setCreating(false)}
                    />
                </Card>
            )}

            {students.length === 0 && !classroom.archived ? (
                <Empty
                    icon={UserPlus}
                    title="Add students first"
                    action={
                        <ButtonLink href={`/teacher/classes/${classroom.id}/students`}>
                            <UserPlus aria-hidden="true" className="size-4" />
                            Add students
                        </ButtonLink>
                    }
                >
                    Class works are assigned to the students in the class, so add them before assigning work.
                </Empty>
            ) : works.length === 0 ? (
                <Empty
                    icon={ClipboardCheck}
                    title="No class works yet"
                    action={
                        !classroom.archived &&
                        !creating && (
                            <Button onClick={() => setCreating(true)}>
                                <Plus aria-hidden="true" className="size-4" />
                                Assign the first one
                            </Button>
                        )
                    }
                >
                    Assign homework here, then mark each student's status once you have checked it.
                </Empty>
            ) : (
                <Card className="divide-y divide-stone-100 p-0">
                    {works.map((work) => {
                        const due = dueState(work, today);
                        const progress = work.assigned_count > 0 ? (work.done_count / work.assigned_count) * 100 : 0;

                        return (
                            <Link
                                key={work.id}
                                href={`/teacher/works/${work.id}`}
                                className={cx(
                                    'flex items-center gap-3 px-3 py-3 text-sm transition hover:bg-stone-50',
                                    due.tone === 'overdue' && 'shadow-[inset_3px_0_0_var(--color-red-500)]',
                                    due.tone === 'soon' && 'shadow-[inset_3px_0_0_var(--color-coin-500)]',
                                )}
                            >
                                <span
                                    className={cx(
                                        'grid size-10 shrink-0 place-items-center rounded-xl',
                                        due.tone === 'overdue' && 'bg-red-50 text-red-600',
                                        due.tone === 'soon' && 'bg-coin-50 text-coin-700',
                                        due.tone === 'later' && 'bg-lagoon-50 text-lagoon-700',
                                        due.tone === 'done' && 'bg-emerald-50 text-emerald-700',
                                    )}
                                >
                                    {due.tone === 'overdue' ? (
                                        <AlertTriangle aria-hidden="true" className="size-5" />
                                    ) : due.tone === 'done' ? (
                                        <CheckCircle2 aria-hidden="true" className="size-5" />
                                    ) : (
                                        <CalendarClock aria-hidden="true" className="size-5" />
                                    )}
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate font-medium text-stone-900">{work.title}</span>
                                    <span
                                        className={cx(
                                            'block text-xs',
                                            due.tone === 'overdue' ? 'font-medium text-red-700' : 'text-stone-600',
                                            due.tone === 'soon' && 'font-medium text-coin-800',
                                        )}
                                    >
                                        {due.label}
                                    </span>
                                    <span className="mt-1.5 flex items-center gap-2">
                                        <span className="h-1.5 w-24 overflow-hidden rounded-full bg-stone-200" aria-hidden="true">
                                            <span className="block h-full rounded-full bg-emerald-500" style={{ width: `${progress}%` }} />
                                        </span>
                                        <span className="font-numeric text-xs text-stone-600">
                                            {work.done_count}/{work.assigned_count} done
                                        </span>
                                    </span>
                                </span>
                                {work.pending_count > 0 ? (
                                    <Badge tone={due.tone === 'overdue' ? 'red' : 'stone'}>{work.pending_count} to check</Badge>
                                ) : (
                                    <Badge tone="green" icon={CheckCircle2}>
                                        All checked
                                    </Badge>
                                )}
                                <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-stone-400" />
                            </Link>
                        );
                    })}
                </Card>
            )}
        </Layout>
    );
}
