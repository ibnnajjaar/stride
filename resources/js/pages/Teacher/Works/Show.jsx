import { Link, router, useForm } from '@inertiajs/react';
import {
    AlarmClock,
    CalendarCheck,
    CalendarDays,
    CheckCircle2,
    ChevronLeft,
    Clock,
    MessageSquareText,
    Pencil,
    Trash2,
    UserX,
    XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { LazyAuditTrail } from '../../../components/AuditTrail';
import { ClassNav } from '../../../components/ClassNav';
import Layout from '../../../components/Layout';
import WorkForm from '../../../components/WorkForm';
import WorkResources from '../../../components/WorkResources';
import {
    Avatar,
    Badge,
    Button,
    ButtonLink,
    Card,
    Empty,
    Input,
    SearchInput,
    SectionTitle,
    SegmentedControl,
    Select,
    StatusBadge,
} from '../../../components/ui';
import { cx, formatDate } from '../../../lib/format';
import { confirmAction } from '../../../components/feedback';

const activeTone = {
    pending: 'bg-stone-700 text-white ring-stone-700',
    incomplete: 'bg-red-600 text-white ring-red-600',
    complete: 'bg-emerald-600 text-white ring-emerald-600',
    complete_late: 'bg-coin-500 text-stone-950 ring-coin-500',
};

const statusIcons = {
    pending: Clock,
    incomplete: XCircle,
    complete: CheckCircle2,
    complete_late: AlarmClock,
};

const barTone = {
    pending: 'bg-stone-300',
    incomplete: 'bg-red-500',
    complete: 'bg-emerald-500',
    complete_late: 'bg-coin-500',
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

    const destroy = async () => {
        const confirmed = await confirmAction({
            title: `Delete "${work.title}"?`,
            message: "Every student's status and remark for it is deleted too. This cannot be undone.",
            confirmLabel: 'Delete class work',
        });

        if (confirmed) {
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
            <h2 className="text-xl font-bold text-stone-950">{work.title}</h2>
            <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-stone-600">
                <span className="inline-flex items-center gap-1.5">
                    <CalendarDays aria-hidden="true" className="size-4 text-stone-500" />
                    Assigned {formatDate(work.assigned_on)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                    <CalendarCheck aria-hidden="true" className="size-4 text-stone-500" />
                    Due {formatDate(work.due_on)}
                </span>
            </p>

            {work.description && <p className="mt-3 text-sm whitespace-pre-line text-stone-700">{work.description}</p>}

            <WorkResources work={work} className="mt-3" />

            <div className="mt-4 flex flex-wrap gap-2">
                {!classroom.archived && (
                    <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
                        <Pencil aria-hidden="true" className="size-3.5" />
                        Edit
                    </Button>
                )}
                <ButtonLink href={`/teacher/classes/${classroom.id}/sms?work=${work.id}`} variant="accent" size="sm">
                    <MessageSquareText aria-hidden="true" className="size-3.5" />
                    Notify by SMS
                </ButtonLink>
                {!classroom.archived && (
                    <Button variant="danger" size="sm" onClick={destroy} className="ml-auto">
                        <Trash2 aria-hidden="true" className="size-3.5" />
                        Delete
                    </Button>
                )}
            </div>
        </Card>
    );
}

/** A bar of how many students are at each status. */
function Progress({ rows, statusOptions }) {
    const counts = Object.fromEntries(statusOptions.map((option) => [option.value, 0]));
    rows.forEach((row) => {
        counts[row.status] = (counts[row.status] ?? 0) + 1;
    });

    return (
        <div className="mb-4">
            <div className="flex h-2.5 overflow-hidden rounded-full bg-stone-200" aria-hidden="true">
                {statusOptions.map((option) =>
                    counts[option.value] > 0 ? (
                        <span
                            key={option.value}
                            className={cx('h-full transition-all', barTone[option.value])}
                            style={{ width: `${(counts[option.value] / rows.length) * 100}%` }}
                        />
                    ) : null,
                )}
            </div>
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-700">
                {statusOptions.map((option) => (
                    <li key={option.value} className="inline-flex items-center gap-1.5">
                        <span aria-hidden="true" className={cx('size-2.5 rounded-full', barTone[option.value])} />
                        {option.label} <span className="font-numeric font-semibold">{counts[option.value]}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export default function Show({ classroom, work, statuses, statusOptions }) {
    const [rows, setRows] = useState(statuses);
    const [saving, setSaving] = useState(false);
    const [bulk, setBulk] = useState('complete');
    const [picked, setPicked] = useState([]);
    const [query, setQuery] = useState('');
    const [filter, setFilter] = useState('all');
    const leaving = useRef(false);

    useEffect(() => setRows(statuses), [statuses]);

    const dirty = rows.some((row, index) => {
        const original = statuses[index];

        return !original || row.status !== original.status || (row.remark ?? '') !== (original.remark ?? '');
    });

    /** Warn before leaving the page, in the app or the browser, with unsaved statuses. */
    useEffect(() => {
        if (!dirty) {
            return undefined;
        }

        const onBeforeUnload = (event) => {
            event.preventDefault();
            event.returnValue = '';
        };

        const removeBefore = router.on('before', (event) => {
            const visit = event.detail.visit;

            if (leaving.current || visit.method !== 'get') {
                return true;
            }

            confirmAction({
                title: 'Leave without saving?',
                message: 'Your status and remark changes on this page have not been saved.',
                confirmLabel: 'Leave page',
                cancelLabel: 'Stay',
            }).then((confirmed) => {
                if (confirmed) {
                    leaving.current = true;
                    router.visit(visit.url);
                }
            });

            return false;
        });

        window.addEventListener('beforeunload', onBeforeUnload);

        return () => {
            window.removeEventListener('beforeunload', onBeforeUnload);
            removeBefore();
        };
    }, [dirty]);

    const visibleRows = useMemo(() => {
        const needle = query.trim().toLowerCase();

        return rows.filter(
            (row) =>
                (!needle || row.name.toLowerCase().includes(needle)) && (filter === 'all' || row.status === filter),
        );
    }, [rows, query, filter]);

    const update = (studentId, changes) => {
        setRows((current) => current.map((row) => (row.student_id === studentId ? { ...row, ...changes } : row)));
    };

    const togglePicked = (studentId) => {
        setPicked((current) => (current.includes(studentId) ? current.filter((id) => id !== studentId) : [...current, studentId]));
    };

    const pendingCount = rows.filter((row) => row.status === 'pending').length;
    const bulkTargetCount = picked.length > 0 ? picked.length : pendingCount;

    /** Sets the ticked students, or everyone still pending when nobody is ticked. */
    const applyBulk = () => {
        setRows((current) =>
            current.map((row) => {
                const target = picked.length > 0 ? picked.includes(row.student_id) : row.status === 'pending';

                return target ? { ...row, status: bulk } : row;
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

            <Link
                href={`/teacher/classes/${classroom.id}/works`}
                className="mb-2 inline-flex min-h-8 items-center gap-1 text-sm text-stone-600 hover:text-stone-900"
            >
                <ChevronLeft aria-hidden="true" className="size-4" />
                Class works
            </Link>

            <Details work={work} classroom={classroom} />

            <SectionTitle icon={CheckCircle2}>Status by student</SectionTitle>

            {rows.length === 0 ? (
                <Empty icon={UserX} title="Not assigned to anyone">
                    This class work has no students to mark.
                </Empty>
            ) : (
                <>
                    <Progress rows={rows} statusOptions={statusOptions} />

                    <div className="mb-3 flex flex-wrap items-center gap-2">
                        <SearchInput
                            label="Find a student"
                            placeholder="Find a student"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            className="min-w-48 flex-1"
                        />
                        <SegmentedControl
                            label="Show"
                            value={filter}
                            onChange={setFilter}
                            options={[
                                { value: 'all', label: 'All', count: rows.length },
                                { value: 'pending', label: 'To mark', count: pendingCount },
                            ]}
                        />
                    </div>

                    {!classroom.archived && (
                        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-card bg-stone-200/50 p-2 text-sm">
                            <label htmlFor="bulk-status" className="pl-1 text-stone-700">
                                {picked.length > 0 ? `Set ${picked.length} ticked to` : 'Set everyone still pending to'}
                            </label>
                            <Select
                                id="bulk-status"
                                className="w-auto py-1.5"
                                value={bulk}
                                onChange={(event) => setBulk(event.target.value)}
                            >
                                {statusOptions
                                    .filter((option) => option.value !== 'pending' || picked.length > 0)
                                    .map((option) => (
                                        <option key={option.value} value={option.value}>
                                            {option.label}
                                        </option>
                                    ))}
                            </Select>
                            <Button variant="secondary" size="sm" onClick={applyBulk} disabled={bulkTargetCount === 0}>
                                Apply to {bulkTargetCount}
                            </Button>
                            {picked.length > 0 && (
                                <Button variant="ghost" size="sm" onClick={() => setPicked([])}>
                                    Clear ticks
                                </Button>
                            )}
                        </div>
                    )}

                    {visibleRows.length === 0 ? (
                        <Empty title="No match">No student matches this search or filter.</Empty>
                    ) : (
                        <Card className="divide-y divide-stone-100 p-0">
                            {visibleRows.map((row) => {
                                const original = statuses.find((item) => item.student_id === row.student_id);
                                const changed =
                                    original &&
                                    (row.status !== original.status || (row.remark ?? '') !== (original.remark ?? ''));

                                return (
                                    <div
                                        key={row.student_id}
                                        className={cx(
                                            'grid gap-2.5 px-3 py-3 lg:grid-cols-[13rem_auto_minmax(0,1fr)] lg:items-center lg:gap-x-4',
                                            changed && 'bg-coin-50/60 shadow-[inset_3px_0_0_var(--color-coin-500)]',
                                        )}
                                    >
                                        <div className="flex min-w-0 items-center gap-2.5">
                                            {!classroom.archived && (
                                                <input
                                                    type="checkbox"
                                                    checked={picked.includes(row.student_id)}
                                                    onChange={() => togglePicked(row.student_id)}
                                                    className="size-5 rounded border-stone-300 accent-lagoon-600"
                                                    aria-label={`Tick ${row.name}`}
                                                />
                                            )}
                                            <Avatar name={row.name} id={row.student_id} size="sm" />
                                            <span className="min-w-0 flex-1 truncate text-sm font-medium text-stone-900">
                                                {row.name}
                                            </span>
                                            {changed ? (
                                                <Badge tone="amber">Unsaved</Badge>
                                            ) : (
                                                <span className="lg:hidden">
                                                    <StatusBadge status={row.status} />
                                                </span>
                                            )}
                                        </div>
                                        <div
                                            role="group"
                                            aria-label={`Status for ${row.name}`}
                                            className="grid grid-cols-4 gap-1 rounded-xl bg-stone-100 p-1"
                                        >
                                            {statusOptions.map((option) => {
                                                const Icon = statusIcons[option.value];
                                                const active = row.status === option.value;

                                                return (
                                                    <button
                                                        key={option.value}
                                                        type="button"
                                                        disabled={classroom.archived}
                                                        onClick={() => update(row.student_id, { status: option.value })}
                                                        aria-pressed={active}
                                                        title={option.label}
                                                        className={cx(
                                                            'flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg px-1 text-[0.7rem] font-medium transition sm:min-h-9 sm:flex-row sm:gap-1.5 sm:text-xs',
                                                            active
                                                                ? cx(activeTone[option.value], 'shadow-sm')
                                                                : 'text-stone-600 hover:bg-white hover:text-stone-900',
                                                        )}
                                                    >
                                                        {Icon && <Icon aria-hidden="true" className="size-4 shrink-0" />}
                                                        {shortLabels[option.value] ?? option.label}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                        <label className="block">
                                            <span className="sr-only">Remark for {row.name}</span>
                                            <Input
                                                value={row.remark ?? ''}
                                                disabled={classroom.archived}
                                                onChange={(event) => update(row.student_id, { remark: event.target.value })}
                                                placeholder="Remark (optional)"
                                                title="Seen by the student and their parents"
                                                maxLength={500}
                                                className="min-h-9 py-1.5 text-sm"
                                            />
                                        </label>
                                        <div className="lg:col-span-full">
                                            <LazyAuditTrail url={`/teacher/works/${work.id}/students/${row.student_id}/history`} />
                                        </div>
                                    </div>
                                );
                            })}
                        </Card>
                    )}
                </>
            )}

            {dirty && <div className="h-24" />}

            {dirty && (
                <div className="fixed inset-x-0 bottom-0 z-40 animate-toast-in bg-stone-900 pb-[env(safe-area-inset-bottom)] text-white shadow-pop">
                    <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3 sm:px-6">
                        <span className="text-sm">
                            {(() => {
                                const count = rows.filter((row, index) => {
                                    const original = statuses[index];

                                    return row.status !== original?.status || (row.remark ?? '') !== (original?.remark ?? '');
                                }).length;

                                return `${count} unsaved ${count === 1 ? 'change' : 'changes'}`;
                            })()}
                        </span>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="ml-auto text-stone-200 hover:bg-white/10"
                            onClick={() => setRows(statuses)}
                        >
                            Discard
                        </Button>
                        <Button variant="accent" onClick={save} disabled={saving}>
                            Save statuses
                        </Button>
                    </div>
                </div>
            )}
        </Layout>
    );
}
