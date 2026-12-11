import { router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import Layout from '../../../components/Layout';
import { Badge, Button, Card, Checkbox, Empty, Field, Input, SectionTitle, Select } from '../../../components/ui';
import { cx } from '../../../lib/format';

function ChildPicker({ students, value, onChange }) {
    const toggle = (id) => {
        onChange(value.includes(id) ? value.filter((item) => item !== id) : [...value, id]);
    };

    if (students.length === 0) {
        return <p className="text-sm text-stone-500">Create student accounts first, then link them here.</p>;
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

function CreateForm({ students }) {
    const form = useForm({ role: 'student', name: '', username: '', mobile: '', child_ids: [] });

    const submit = (event) => {
        event.preventDefault();
        form.post('/teacher/people', {
            preserveScroll: true,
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

            <Button type="submit" disabled={form.processing}>
                Create account
            </Button>
            {form.data.role === 'student' && (
                <p className="text-xs text-stone-500">Add the student to a class from that class's Students tab.</p>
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

    const resetPassword = () => {
        if (window.confirm(`Set a new password for ${person.name}? Their current password stops working.`)) {
            router.post(`/teacher/people/${person.id}/reset-password`, {});
        }
    };

    const toggleActive = () => {
        const question = person.is_active
            ? `Deactivate ${person.name}? They will no longer be able to sign in.`
            : `Let ${person.name} sign in again?`;

        if (window.confirm(question)) {
            router.post(`/teacher/people/${person.id}/toggle-active`, {}, { preserveScroll: true });
        }
    };

    const detail = isParent
        ? person.children.length > 0
            ? `Children: ${person.children.join(', ')}`
            : 'No children linked'
        : [
              person.classes.length > 0 ? person.classes.join(', ') : 'Not in a class',
              person.parents.length > 0 ? `Parents: ${person.parents.join(', ')}` : 'no parent linked',
          ].join(' · ');

    return (
        <div className={cx('px-3 py-2.5 text-sm', !person.is_active && 'bg-stone-50')}>
            <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                    <p className="font-medium">
                        {person.name} {!person.is_active && <Badge tone="red">Deactivated</Badge>}
                    </p>
                    <p className="text-xs text-stone-500">
                        {person.username}
                        {person.mobile ? ` · ${person.mobile}` : ' · no mobile'}
                    </p>
                    <p className="text-xs text-stone-500">{detail}</p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => setEditing(!editing)}>
                    {editing ? 'Close' : 'Edit'}
                </Button>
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
                            Save
                        </Button>
                        <Button variant="secondary" size="sm" onClick={resetPassword}>
                            Reset password
                        </Button>
                        <Button variant="danger" size="sm" onClick={toggleActive}>
                            {person.is_active ? 'Deactivate' : 'Reactivate'}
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

    const people = tab === 'students' ? students : parents;
    const term = search.trim().toLowerCase();
    const filtered = term
        ? people.filter(
              (person) => person.name.toLowerCase().includes(term) || person.username.toLowerCase().includes(term),
          )
        : people;

    return (
        <Layout title="People">
            <SectionTitle>Student and parent accounts</SectionTitle>

            <Card className="mb-6">
                <CreateForm students={students} />
            </Card>

            <div className="mb-3 flex flex-wrap items-center gap-2">
                <Button size="sm" variant={tab === 'students' ? 'primary' : 'secondary'} onClick={() => setTab('students')}>
                    Students ({students.length})
                </Button>
                <Button size="sm" variant={tab === 'parents' ? 'primary' : 'secondary'} onClick={() => setTab('parents')}>
                    Parents ({parents.length})
                </Button>
                <Input
                    type="search"
                    placeholder="Search by name or username"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    className="ml-auto w-full sm:w-64"
                />
            </div>

            {filtered.length === 0 ? (
                <Empty>{term ? 'Nobody matches that search.' : 'No accounts here yet.'}</Empty>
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
