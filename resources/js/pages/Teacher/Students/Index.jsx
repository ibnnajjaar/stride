import { Link, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import { ClassNav } from '../../../components/ClassNav';
import Layout from '../../../components/Layout';
import { Badge, Button, Card, Checkbox, Empty, Field, Input, SectionTitle } from '../../../components/ui';
import { plural } from '../../../lib/format';

function NewStudentForm({ classroom }) {
    const form = useForm({ name: '', username: '', mobile: '' });

    const submit = (event) => {
        event.preventDefault();
        form.post(`/teacher/classes/${classroom.id}/students/new`, {
            preserveScroll: true,
            onSuccess: () => form.reset(),
        });
    };

    return (
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-3">
            <Field label="Name" error={form.errors.name}>
                <Input value={form.data.name} onChange={(event) => form.setData('name', event.target.value)} required />
            </Field>
            <Field label="Username" error={form.errors.username} hint="Letters, numbers, dots and dashes.">
                <Input
                    value={form.data.username}
                    onChange={(event) => form.setData('username', event.target.value)}
                    autoCapitalize="none"
                    required
                />
            </Field>
            <Field label="Mobile" error={form.errors.mobile} hint="Optional. Used for SMS.">
                <Input
                    type="tel"
                    value={form.data.mobile}
                    onChange={(event) => form.setData('mobile', event.target.value)}
                />
            </Field>
            <div className="sm:col-span-3">
                <Button type="submit" disabled={form.processing}>
                    Create and add to class
                </Button>
            </div>
        </form>
    );
}

function ExistingStudentsForm({ classroom, available }) {
    const [chosen, setChosen] = useState([]);

    const toggle = (id) => {
        setChosen((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
    };

    const submit = (event) => {
        event.preventDefault();
        router.post(
            `/teacher/classes/${classroom.id}/students`,
            { student_ids: chosen },
            { preserveScroll: true, onSuccess: () => setChosen([]) },
        );
    };

    if (available.length === 0) {
        return <p className="text-sm text-stone-500">Every student account is already in this class.</p>;
    }

    return (
        <form onSubmit={submit} className="space-y-3">
            <div className="grid max-h-56 gap-2 overflow-y-auto sm:grid-cols-2">
                {available.map((student) => (
                    <Checkbox
                        key={student.id}
                        label={`${student.name} (${student.username})`}
                        checked={chosen.includes(student.id)}
                        onChange={() => toggle(student.id)}
                    />
                ))}
            </div>
            <Button type="submit" disabled={chosen.length === 0}>
                Add {chosen.length > 0 ? plural(chosen.length, 'student') : 'students'}
            </Button>
        </form>
    );
}

function ImportForm({ classroom }) {
    const form = useForm({ file: null });

    const submit = (event) => {
        event.preventDefault();
        form.post(`/teacher/classes/${classroom.id}/students/import`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => form.reset(),
        });
    };

    return (
        <form onSubmit={submit} className="space-y-3">
            <p className="text-sm text-stone-500">
                Upload an Excel (.xlsx) or CSV file with three columns: name, username, mobile. Mobile can be left
                empty. If any row has a problem, nothing is imported.{' '}
                <a href="/teacher/students/import-template" className="font-medium text-amber-700 underline">
                    Download the template
                </a>
                .
            </p>
            <Field error={form.errors.file}>
                <input
                    type="file"
                    accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                    onChange={(event) => form.setData('file', event.target.files[0] ?? null)}
                    className="block w-full text-sm text-stone-600 file:mr-3 file:rounded-lg file:border-0 file:bg-stone-100 file:px-3 file:py-2 file:text-sm file:font-medium"
                    required
                />
            </Field>
            <Button type="submit" disabled={form.processing || !form.data.file}>
                Import students
            </Button>
        </form>
    );
}

export default function Index({ classroom, students, available }) {
    const [mode, setMode] = useState('new');

    const remove = (student) => {
        if (window.confirm(`Remove ${student.name} from ${classroom.name}? Their past records are kept.`)) {
            router.delete(`/teacher/classes/${classroom.id}/students/${student.id}`, { preserveScroll: true });
        }
    };

    const modes = [
        { key: 'new', label: 'New student' },
        { key: 'existing', label: 'Existing account' },
        { key: 'import', label: 'Import file' },
    ];

    return (
        <Layout title={`${classroom.name} · students`}>
            <ClassNav classroom={classroom} current="students" />

            <SectionTitle>{plural(students.length, 'student')}</SectionTitle>

            {students.length === 0 ? (
                <Empty>No students in this class yet.</Empty>
            ) : (
                <Card className="divide-y divide-stone-100 p-0">
                    {students.map((student) => (
                        <div key={student.id} className="flex items-center gap-3 px-3 py-2.5 text-sm">
                            <div className="min-w-0 flex-1">
                                <p className="truncate font-medium">
                                    {student.name} {!student.is_active && <Badge tone="red">Deactivated</Badge>}
                                </p>
                                <p className="truncate text-xs text-stone-500">
                                    {student.username}
                                    {student.mobile ? ` · ${student.mobile}` : ' · no mobile'}
                                    {student.parents.length > 0
                                        ? ` · Parents: ${student.parents.join(', ')}`
                                        : ' · no parent linked'}
                                </p>
                            </div>
                            <Link
                                href={`/teacher/classes/${classroom.id}/students/${student.id}/coins`}
                                className="text-xs font-medium text-stone-500 hover:text-stone-900"
                            >
                                Coins
                            </Link>
                            {!classroom.archived && (
                                <Button variant="ghost" size="sm" onClick={() => remove(student)}>
                                    Remove
                                </Button>
                            )}
                        </div>
                    ))}
                </Card>
            )}

            <p className="mt-3 text-xs text-stone-500">
                Edit accounts, reset passwords and link parents under{' '}
                <Link href="/teacher/people" className="font-medium text-amber-700 underline">
                    People
                </Link>
                .
            </p>

            {!classroom.archived && (
                <Card className="mt-6">
                    <SectionTitle>Add students</SectionTitle>
                    <div className="mb-4 flex flex-wrap gap-2">
                        {modes.map((item) => (
                            <Button
                                key={item.key}
                                size="sm"
                                variant={mode === item.key ? 'primary' : 'secondary'}
                                onClick={() => setMode(item.key)}
                            >
                                {item.label}
                            </Button>
                        ))}
                    </div>

                    {mode === 'new' && <NewStudentForm classroom={classroom} />}
                    {mode === 'existing' && <ExistingStudentsForm classroom={classroom} available={available} />}
                    {mode === 'import' && <ImportForm classroom={classroom} />}
                </Card>
            )}
        </Layout>
    );
}
