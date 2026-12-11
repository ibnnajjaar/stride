import { Link, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import { LazyAuditTrail } from '../../../components/AuditTrail';
import { ClassNav } from '../../../components/ClassNav';
import Layout from '../../../components/Layout';
import WorkForm from '../../../components/WorkForm';
import WorkResources from '../../../components/WorkResources';
import { Button, Card, Empty, Input, SectionTitle, Select } from '../../../components/ui';
import { cx, formatDate } from '../../../lib/format';

const activeTone = {
    pending: 'bg-stone-700 text-white ring-stone-700',
    incomplete: 'bg-red-600 text-white ring-red-600',
    complete: 'bg-emerald-600 text-white ring-emerald-600',
    complete_late: 'bg-amber-500 text-stone-950 ring-amber-500',
};

const shortLabels = {
    pending: 'Pending',
    incomplete: 'Incomplete',
    complete: 'Complete',
    complete_late: 'Late',
};

function Details({ work, classroom }) {
    const [editing, setEditing] = useState(false);
    const form = useForm({
        title: work.title,
        description: work.description ?? '',
        assigned_on: work.assigned_on,
        due_on: work.due_on,
        links: work.links,
        attachments: [],
        remove_attachment_ids: [],
    });

    const save = (event) => {
        event.preventDefault();
        form.post(`/teacher/works/${work.id}`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setEditing(false);
                form.setData((data) => ({ ...data, attachments: [], remove_attachment_ids: [] }));
            },
        });
    };

    const destroy = () => {
        if (window.confirm(`Delete "${work.title}" and every student's status for it? This cannot be undone.`)) {
            router.delete(`/teacher/works/${work.id}`);
        }
    };

    if (editing) {
        return (
            <Card className="mb-6">
                <WorkForm
                    form={form}
                    onSubmit={save}
                    submitLabel="Save"
                    currentAttachments={work.attachments}
                    onCancel={() => setEditing(false)}
                />
            </Card>
        );
    }

    return (
        <Card className="mb-6">
            <h2 className="text-lg font-semibold">{work.title}</h2>
            <p className="mt-0.5 text-sm text-stone-500">
                Assigned {formatDate(work.assigned_on)} · Due {formatDate(work.due_on)}
            </p>

            {work.description && <p className="mt-3 text-sm whitespace-pre-line text-stone-700">{work.description}</p>}

            <WorkResources work={work} className="mt-3" />

            <div className="mt-4 flex flex-wrap gap-2">
                {!classroom.archived && (
                    <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
                        Edit
                    </Button>
                )}
                <Link href={`/teacher/classes/${classroom.id}/sms?work=${work.id}`}>
                    <Button variant="accent" size="sm">
                        Notify by SMS
                    </Button>
                </Link>
                {!classroom.archived && (
                    <Button variant="danger" size="sm" onClick={destroy}>
                        Delete
                    </Button>
                )}
            </div>
        </Card>
    );
}

export default function Show({ classroom, work, statuses, statusOptions }) {
    const [rows, setRows] = useState(statuses);
    const [saving, setSaving] = useState(false);
    const [bulk, setBulk] = useState('');
    const [picked, setPicked] = useState([]);

    const dirty = rows.some((row, index) => {
        const original = statuses[index];

        return row.status !== original.status || (row.remark ?? '') !== (original.remark ?? '');
    });

    const update = (studentId, changes) => {
        setRows((current) => current.map((row) => (row.student_id === studentId ? { ...row, ...changes } : row)));
    };

    const togglePicked = (studentId) => {
        setPicked((current) => (current.includes(studentId) ? current.filter((id) => id !== studentId) : [...current, studentId]));
    };

    /** Sets the ticked students, or everyone still pending when nobody is ticked. */
    const applyBulk = (status) => {
        setBulk('');

        if (!status) {
            return;
        }

        setRows((current) =>
            current.map((row) => {
                const target = picked.length > 0 ? picked.includes(row.student_id) : row.status === 'pending';

                return target ? { ...row, status } : row;
            }),
        );
        setPicked([]);
    };

    const save = () => {
        setSaving(true);

        router.post(
            `/teacher/works/${work.id}/statuses`,
            { statuses: rows.map(({ student_id, status, remark }) => ({ student_id, status, remark })) },
            { preserveScroll: true, onFinish: () => setSaving(false) },
        );
    };

    return (
        <Layout title={work.title}>
            <ClassNav classroom={classroom} current="works" />

            <Link href={`/teacher/classes/${classroom.id}/works`} className="mb-2 inline-block text-sm text-stone-500 hover:text-stone-800">
                ← Class works
            </Link>

            <Details work={work} classroom={classroom} />

            <SectionTitle
                action={
                    !classroom.archived &&
                    rows.length > 0 && (
                        <Select
                            className="w-auto py-1.5 text-xs"
                            value={bulk}
                            onChange={(event) => applyBulk(event.target.value)}
                            aria-label={picked.length > 0 ? 'Set the ticked students to' : 'Set everyone still pending to'}
                        >
                            <option value="">{picked.length > 0 ? `Set ${picked.length} ticked to…` : 'Set all pending to…'}</option>
                            {statusOptions
                                .filter((option) => option.value !== 'pending')
                                .map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                        </Select>
                    )
                }
            >
                Status by student
            </SectionTitle>

            {rows.length === 0 ? (
                <Empty>This class work is not assigned to anyone.</Empty>
            ) : (
                <Card className="divide-y divide-stone-100 p-0">
                    {rows.map((row) => (
                        <div key={row.student_id} className="space-y-2 px-3 py-3">
                            <label className="flex items-center gap-2 text-sm font-medium">
                                {!classroom.archived && (
                                    <input
                                        type="checkbox"
                                        checked={picked.includes(row.student_id)}
                                        onChange={() => togglePicked(row.student_id)}
                                        className="size-4 rounded border-stone-300 text-amber-600 accent-amber-600"
                                        aria-label={`Tick ${row.name}`}
                                    />
                                )}
                                {row.name}
                            </label>
                            <div className="grid grid-cols-4 gap-1">
                                {statusOptions.map((option) => (
                                    <button
                                        key={option.value}
                                        type="button"
                                        disabled={classroom.archived}
                                        onClick={() => update(row.student_id, { status: option.value })}
                                        aria-pressed={row.status === option.value}
                                        title={option.label}
                                        className={cx(
                                            'rounded-lg px-1 py-1.5 text-xs font-medium ring-1 ring-inset',
                                            row.status === option.value
                                                ? activeTone[option.value]
                                                : 'bg-white text-stone-600 ring-stone-300 hover:bg-stone-100',
                                        )}
                                    >
                                        {shortLabels[option.value] ?? option.label}
                                    </button>
                                ))}
                            </div>
                            <Input
                                value={row.remark ?? ''}
                                disabled={classroom.archived}
                                onChange={(event) => update(row.student_id, { remark: event.target.value })}
                                placeholder="Remark for the student and parents (optional)"
                                maxLength={500}
                                className="py-1.5 text-xs"
                            />
                            <LazyAuditTrail url={`/teacher/works/${work.id}/students/${row.student_id}/history`} />
                        </div>
                    ))}
                </Card>
            )}

            {dirty && <div className="h-20" />}

            {dirty && (
                <div className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white shadow-[0_-8px_24px_rgba(0,0,0,0.08)]">
                    <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-3">
                        <span className="text-sm text-stone-600">You have unsaved changes.</span>
                        <Button variant="ghost" size="sm" className="ml-auto" onClick={() => setRows(statuses)}>
                            Discard
                        </Button>
                        <Button onClick={save} disabled={saving}>
                            Save statuses
                        </Button>
                    </div>
                </div>
            )}
        </Layout>
    );
}
