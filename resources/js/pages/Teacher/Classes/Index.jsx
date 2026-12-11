import { Link, router, useForm, usePage } from '@inertiajs/react';
import { Archive, ArchiveRestore, ChevronDown, ClipboardCheck, Crown, Pencil, Plus, School, Users } from 'lucide-react';
import { useState } from 'react';
import { confirmAction } from '../../../components/feedback';
import Layout from '../../../components/Layout';
import { Avatar, Button, Card, classColour, CoinIcon, CoinTotal, Empty, Field, Input, PageHeader } from '../../../components/ui';
import { cx, plural } from '../../../lib/format';

function greeting() {
    const hour = new Date().getHours();

    return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
}

function Stat({ icon: Icon, label, value, tone = 'stone' }) {
    return (
        <div
            className={cx(
                'flex min-w-0 flex-col gap-0.5 rounded-xl px-2.5 py-2',
                tone === 'alert' ? 'bg-red-50 text-red-800' : tone === 'coin' ? 'bg-coin-50 text-coin-900' : 'bg-stone-100 text-stone-800',
            )}
        >
            <span className="flex items-center gap-1 text-[0.7rem] font-medium opacity-80">
                <Icon aria-hidden="true" className="size-3.5 shrink-0" />
                <span className="truncate">{label}</span>
            </span>
            <span className="truncate font-numeric text-lg leading-tight font-bold">{value}</span>
        </div>
    );
}

function ClassCard({ classroom }) {
    const [editing, setEditing] = useState(false);
    const form = useForm({ name: classroom.name });
    const colour = classColour(classroom.id);

    const rename = (event) => {
        event.preventDefault();
        form.put(`/teacher/classes/${classroom.id}`, {
            preserveScroll: true,
            onSuccess: () => setEditing(false),
        });
    };

    const toggleArchive = async () => {
        const confirmed = await confirmAction(
            classroom.archived
                ? { title: `Restore ${classroom.name}?`, confirmLabel: 'Restore class', tone: 'primary' }
                : {
                      title: `Archive ${classroom.name}?`,
                      message: 'It becomes read-only and moves out of your main list. You can restore it later.',
                      confirmLabel: 'Archive class',
                  },
        );

        if (confirmed) {
            router.post(`/teacher/classes/${classroom.id}/archive`, {}, { preserveScroll: true });
        }
    };

    return (
        <Card className={cx('relative overflow-hidden p-0 transition hover:shadow-lift', classroom.archived && 'opacity-80')}>
            <span aria-hidden="true" className={cx('block h-1.5', colour.bar)} />

            <div className="p-4">
                {editing ? (
                    <form onSubmit={rename} className="space-y-2">
                        <Field label="Class name" error={form.errors.name}>
                            <Input
                                value={form.data.name}
                                onChange={(event) => form.setData('name', event.target.value)}
                                autoFocus
                                required
                            />
                        </Field>
                        <div className="flex gap-2">
                            <Button type="submit" size="sm" disabled={form.processing}>
                                Save
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
                                Cancel
                            </Button>
                        </div>
                    </form>
                ) : (
                    <div className="flex items-start gap-2">
                        <Link href={`/teacher/classes/${classroom.id}`} className="group min-w-0 flex-1">
                            <span className="block truncate font-display text-xl font-bold text-stone-950 group-hover:text-lagoon-800">
                                {classroom.name}
                            </span>
                            <span className="mt-0.5 flex items-center gap-1 text-sm text-stone-600">
                                <Users aria-hidden="true" className="size-3.5" />
                                {plural(classroom.students_count, 'student')}
                            </span>
                        </Link>
                        <div className="-mt-1 -mr-1 flex">
                            {!classroom.archived && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => setEditing(true)}
                                    aria-label={`Rename ${classroom.name}`}
                                    title="Rename"
                                >
                                    <Pencil aria-hidden="true" className="size-4" />
                                </Button>
                            )}
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={toggleArchive}
                                aria-label={`${classroom.archived ? 'Restore' : 'Archive'} ${classroom.name}`}
                                title={classroom.archived ? 'Restore' : 'Archive'}
                            >
                                {classroom.archived ? (
                                    <ArchiveRestore aria-hidden="true" className="size-4" />
                                ) : (
                                    <Archive aria-hidden="true" className="size-4" />
                                )}
                            </Button>
                        </div>
                    </div>
                )}

                {!classroom.archived && !editing && (
                    <Link href={`/teacher/classes/${classroom.id}`} className="mt-4 grid grid-cols-2 gap-2" tabIndex={-1}>
                        <Stat
                            icon={ClipboardCheck}
                            label="To check"
                            value={classroom.to_check}
                            tone={classroom.to_check > 0 ? 'alert' : 'stone'}
                        />
                        <Stat icon={CoinIcon} label="Given today" value={classroom.coins_today} tone="coin" />
                        <div className="col-span-2 flex min-w-0 items-center gap-2 rounded-xl bg-lagoon-50 px-2.5 py-2 text-lagoon-900">
                            <span className="flex shrink-0 items-center gap-1 text-[0.7rem] font-medium opacity-80">
                                <Crown aria-hidden="true" className="size-3.5 shrink-0" />
                                Leader
                            </span>
                            {classroom.leader ? (
                                <span className="flex min-w-0 flex-1 items-center gap-1.5">
                                    <Avatar name={classroom.leader.name} id={classroom.leader.id} size="sm" />
                                    <span className="truncate text-sm font-semibold" title={classroom.leader.name}>
                                        {classroom.leader.name}
                                    </span>
                                    <CoinTotal total={classroom.leader.total} className="ml-auto shrink-0 text-sm" />
                                </span>
                            ) : (
                                <span className="text-sm text-lagoon-800/70">No coins yet</span>
                            )}
                        </div>
                    </Link>
                )}
            </div>
        </Card>
    );
}

export default function Index({ classes, archivedClasses }) {
    const { auth } = usePage().props;
    const form = useForm({ name: '' });
    const [creating, setCreating] = useState(false);
    const [showArchived, setShowArchived] = useState(false);

    const create = (event) => {
        event.preventDefault();
        form.post('/teacher/classes');
    };

    const firstName = auth?.user?.name?.split(' ')[0];

    return (
        <Layout title="Classes">
            <PageHeader
                eyebrow={`${greeting()}${firstName ? `, ${firstName}` : ''}`}
                title="Your classes"
                actions={
                    !creating && (
                        <Button onClick={() => setCreating(true)}>
                            <Plus aria-hidden="true" className="size-4" />
                            New class
                        </Button>
                    )
                }
            />

            {creating && (
                <Card className="mb-6 animate-fade-in">
                    <form onSubmit={create} className="flex flex-col gap-3 sm:flex-row sm:items-end">
                        <Field label="Class name" error={form.errors.name} className="flex-1">
                            <Input
                                value={form.data.name}
                                onChange={(event) => form.setData('name', event.target.value)}
                                placeholder="For example, Grade 9 Maths"
                                autoFocus
                                required
                            />
                        </Field>
                        <div className="flex gap-2">
                            <Button type="submit" disabled={form.processing}>
                                Create class
                            </Button>
                            <Button variant="ghost" onClick={() => setCreating(false)}>
                                Cancel
                            </Button>
                        </div>
                    </form>
                </Card>
            )}

            {classes.length === 0 ? (
                !creating && (
                    <Empty
                        icon={School}
                        title="No classes yet"
                        action={
                            <Button onClick={() => setCreating(true)}>
                                <Plus aria-hidden="true" className="size-4" />
                                Create your first class
                            </Button>
                        }
                    >
                        Each class has its own students, coins, ranking, class works and materials.
                    </Empty>
                )
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {classes.map((classroom) => (
                        <ClassCard key={classroom.id} classroom={classroom} />
                    ))}
                </div>
            )}

            {archivedClasses.length > 0 && (
                <div className="mt-10">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowArchived(!showArchived)}
                        aria-expanded={showArchived}
                    >
                        <ChevronDown
                            aria-hidden="true"
                            className={cx('size-4 transition-transform', showArchived && 'rotate-180')}
                        />
                        Archived classes ({archivedClasses.length})
                    </Button>

                    {showArchived && (
                        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {archivedClasses.map((classroom) => (
                                <ClassCard key={classroom.id} classroom={classroom} />
                            ))}
                        </div>
                    )}
                </div>
            )}
        </Layout>
    );
}
