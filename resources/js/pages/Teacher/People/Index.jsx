import { router, useForm } from '@inertiajs/react';
import { GraduationCap, KeyRound, Pencil, Plus, SearchX, UserCheck, Users, UserX, X } from 'lucide-react';
import { useState } from 'react';
import { confirmAction } from '../../../components/feedback';
import Layout from '../../../components/Layout';
import {
    Avatar,
    Badge,
    Button,
    Card,
    Checkbox,
    Empty,
    Field,
    Input,
    PageHeader,
    SearchInput,
    SegmentedControl,
    Select,
} from '../../../components/ui';
import { cx } from '../../../lib/format';

function ChildPicker({ students, value, onChange }) {
    const toggle = (id) => {
        onChange(value.includes(id) ? value.filter((item) => item !== id) : [...value, id]);
    };

    if (students.length === 0) {
        return <p className="text-sm text-stone-600">Create student accounts first, then link them here.</p>;
    }

    return (
        <div className="grid max-h-48 gap-2 overflow-y-auto rounded-lg p-3 ring-1 ring-stone-200 sm:grid-cols-2">
            {students.map((student) => (
                <Checkbox
                    key={student.id}
                    label={student.name}
                    checked={value.includes(student.id)}
                    onChange={() => toggle(student.id)}
                />
            ))}
        </div>
    );
}

function AccountFields({ form }) {
    return (
        <>
            <Field label="Name" error={form.errors.name}>
                <Input value={form.data.name} onChange={(event) => form.setData('name', event.target.value)} required />
            </Field>
            <Field label="Username" error={form.errors.username}>
                <Input
                    value={form.data.username}
                    onChange={(event) => form.setData('username', event.target.value)}
                    autoCapitalize="none"
                    required
                />
            </Field>
            <Field label="Mobile" error={form.errors.mobile} hint="Optional. Used for SMS.">
                <Input type="tel" value={form.data.mobile} onChange={(event) => form.setData('mobile', event.target.value)} />
            </Field>
        </>
    );
}

function CreateForm({ students, initialRole, onDone }) {
    const form = useForm({ role: initialRole, name: '', username: '', mobile: '', child_ids: [] });

    const submit = (event) => {
        event.preventDefault();
        form.post('/teacher/people', {
            onSuccess: () => form.reset('name', 'username', 'mobile', 'child_ids'),
        });
    };

    return (
        <form onSubmit={submit} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-4">
                <Field label="Account type" error={form.errors.role}>
                    <Select value={form.data.role} onChange={(event) => form.setData('role', event.target.value)}>
                        <option value="student">Student</option>
                        <option value="parent">Parent</option>
                    </Select>
                </Field>
                <AccountFields form={form} />
            </div>

            {form.data.role === 'parent' && (
                <Field label="Children" error={form.errors.child_ids}>
                    <ChildPicker
                        students={students}
                        value={form.data.child_ids}
                        onChange={(ids) => form.setData('child_ids', ids)}
                    />
                </Field>
            )}

            <div className="flex flex-wrap items-center gap-2">
                <Button type="submit" disabled={form.processing}>
                    Create account
                </Button>
                <Button variant="ghost" onClick={onDone}>
                    Discard
                </Button>
            </div>
            {form.data.role === 'student' && (
                <p className="text-xs text-stone-600">Add the student to a class from that class's Students tab.</p>
            )}
        </form>
    );
}

function Person({ person, isParent, students }) {
    const [editing, setEditing] = useState(false);
    const form = useForm({
        name: person.name,
        username: person.username,
        mobile: person.mobile ?? '',
        child_ids: person.child_ids ?? [],
    });

    const save = (event) => {
        event.preventDefault();
        form.put(`/teacher/people/${person.id}`, {
            preserveScroll: true,
            onSuccess: () => setEditing(false),
        });
    };

    const resetPassword = async () => {
        const confirmed = await confirmAction({
            title: `Set a new password for ${person.name}?`,
            message: 'Their current password stops working. The new one is shown once so you can hand it over.',
            confirmLabel: 'Reset password',
        });

        if (confirmed) {
            router.post(`/teacher/people/${person.id}/reset-password`, {});
        }
    };

    const toggleActive = async () => {
        const confirmed = await confirmAction(
            person.is_active
                ? {
                      title: `Deactivate ${person.name}?`,
                      message: 'They will no longer be able to sign in. Their records are kept.',
                      confirmLabel: 'Deactivate',
                  }
                : { title: `Let ${person.name} sign in again?`, confirmLabel: 'Reactivate', tone: 'primary' },
        );

        if (confirmed) {
            router.post(`/teacher/people/${person.id}/toggle-active`, {}, { preserveScroll: true });
        }
    };

    return (
        <div className={cx('px-3 py-3 text-sm sm:px-4', !person.is_active && 'bg-stone-50')}>
            <div className="flex items-start gap-3">
                <Avatar name={person.name} id={person.id} className={cx(!person.is_active && 'opacity-50')} />
                <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-medium text-stone-900">
                        {person.name}
                        {!person.is_active && (
                            <Badge tone="red" icon={UserX}>
                                Deactivated
                            </Badge>
                        )}
                    </p>
                    <p className="text-xs text-stone-600">
                        <span className="font-mono">{person.username}</span>
                        {' · '}
                        {person.mobile ? person.mobile : <span className="italic">no mobile</span>}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                        {isParent ? (
                            person.children.length > 0 ? (
                                person.children.map((name) => (
                                    <Badge key={name} tone="blue" icon={GraduationCap}>
                                        {name}
                                    </Badge>
                                ))
                            ) : (
                                <Badge tone="amber">No children linked</Badge>
                            )
                        ) : (
                            <>
                                {person.classes.length > 0 ? (
                                    person.classes.map((name) => <Badge key={name}>{name}</Badge>)
                                ) : (
                                    <Badge tone="amber">Not in a class</Badge>
                                )}
                                {person.parents.length > 0 ? (
                                    person.parents.map((name) => (
                                        <Badge key={name} tone="blue" icon={Users}>
                                            {name}
                                        </Badge>
                                    ))
                                ) : (
                                    <Badge tone="stone">No parent linked</Badge>
                                )}
                            </>
                        )}
                    </div>
                </div>
                <div className="flex shrink-0 items-center gap-0.5">
                    <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${person.name}`}
                        aria-expanded={editing}
                        title="Edit"
                        onClick={() => setEditing(!editing)}
                    >
                        <Pencil aria-hidden="true" className="size-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Reset password for ${person.name}`}
                        title="Reset password"
                        onClick={resetPassword}
                    >
                        <KeyRound aria-hidden="true" className="size-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        className={person.is_active ? 'text-red-600 hover:bg-red-50' : 'text-emerald-700 hover:bg-emerald-50'}
                        aria-label={person.is_active ? `Deactivate ${person.name}` : `Reactivate ${person.name}`}
                        title={person.is_active ? 'Deactivate' : 'Reactivate'}
                        onClick={toggleActive}
                    >
                        {person.is_active ? (
                            <UserX aria-hidden="true" className="size-4" />
                        ) : (
                            <UserCheck aria-hidden="true" className="size-4" />
                        )}
                    </Button>
                </div>
            </div>

            {editing && (
                <form onSubmit={save} className="mt-3 space-y-3 border-t border-stone-100 pt-3">
                    <div className="grid gap-3 sm:grid-cols-3">
                        <AccountFields form={form} />
                    </div>

                    {isParent && (
                        <Field label="Children" error={form.errors.child_ids}>
                            <ChildPicker
                                students={students}
                                value={form.data.child_ids}
                                onChange={(ids) => form.setData('child_ids', ids)}
                            />
                        </Field>
                    )}

                    <div className="flex flex-wrap gap-2">
                        <Button type="submit" size="sm" disabled={form.processing}>
                            Save changes
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
                            Discard changes
                        </Button>
                    </div>
                </form>
            )}
        </div>
    );
}

export default function Index({ students, parents }) {
    const [tab, setTab] = useState('students');
    const [search, setSearch] = useState('');
    const [creating, setCreating] = useState(false);

    const people = tab === 'students' ? students : parents;
    const term = search.trim().toLowerCase();
    const filtered = term
        ? people.filter(
              (person) => person.name.toLowerCase().includes(term) || person.username.toLowerCase().includes(term),
          )
        : people;

    const openCreate = () => setCreating(true);

    return (
        <Layout title="People">
            <PageHeader
                title="People"
                description="Student and parent accounts. Only you can create or change them."
                actions={
                    !creating && (
                        <Button onClick={openCreate}>
                            <Plus aria-hidden="true" className="size-4" />
                            New account
                        </Button>
                    )
                }
            />

            {creating && (
                <Card className="mb-6">
                    <div className="mb-3 flex items-center justify-between">
                        <h2 className="font-semibold">New account</h2>
                        <Button variant="ghost" size="icon" aria-label="Close" onClick={() => setCreating(false)}>
                            <X aria-hidden="true" className="size-4" />
                        </Button>
                    </div>
                    <CreateForm
                        students={students}
                        initialRole={tab === 'parents' ? 'parent' : 'student'}
                        onDone={() => setCreating(false)}
                    />
                </Card>
            )}

            <div className="mb-3 flex flex-wrap items-center gap-2">
                <SegmentedControl
                    label="Account type"
                    value={tab}
                    onChange={setTab}
                    options={[
                        { value: 'students', label: 'Students', icon: GraduationCap, count: students.length },
                        { value: 'parents', label: 'Parents', icon: Users, count: parents.length },
                    ]}
                />
                <SearchInput
                    label="Search people"
                    placeholder="Search by name or username"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    className="w-full sm:ml-auto sm:w-72"
                />
            </div>

            {filtered.length === 0 ? (
                term ? (
                    <Empty
                        icon={SearchX}
                        title="Nobody matches"
                        action={
                            <Button variant="secondary" onClick={() => setSearch('')}>
                                Clear search
                            </Button>
                        }
                    >
                        No {tab} match "{search.trim()}".
                    </Empty>
                ) : (
                    <Empty
                        icon={tab === 'students' ? GraduationCap : Users}
                        title={tab === 'students' ? 'No student accounts yet' : 'No parent accounts yet'}
                        action={
                            !creating && (
                                <Button onClick={openCreate}>
                                    <Plus aria-hidden="true" className="size-4" />
                                    {tab === 'students' ? 'Add a student' : 'Add a parent'}
                                </Button>
                            )
                        }
                    >
                        {tab === 'students'
                            ? "Create accounts here, or import a whole class from a spreadsheet on a class's Students tab."
                            : 'Parent accounts are linked to one or more students and see only their children.'}
                    </Empty>
                )
            ) : (
                <Card className="divide-y divide-stone-100 p-0">
                    {filtered.map((person) => (
                        <Person key={person.id} person={person} isParent={tab === 'parents'} students={students} />
                    ))}
                </Card>
            )}
        </Layout>
    );
}
