import { Link, router, useForm } from '@inertiajs/react';
import { FileSpreadsheet, Phone, Plus, SearchX, UserMinus, UserPlus, Users, UsersRound, X } from 'lucide-react';
import { useState } from 'react';
import { ClassNav } from '../../../components/ClassNav';
import { confirmAction } from '../../../components/feedback';
import Layout from '../../../components/Layout';
import {
    Avatar,
    Badge,
    Button,
    ButtonLink,
    Card,
    Checkbox,
    CoinIcon,
    Empty,
    Field,
    Input,
    SearchInput,
    SectionTitle,
    SegmentedControl,
} from '../../../components/ui';
import { cx, plural } from '../../../lib/format';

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
        return <p className="text-sm text-stone-600">Every student account is already in this class.</p>;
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
            <p className="text-sm text-stone-600">
                Upload an Excel (.xlsx) or CSV file with three columns: name, username, mobile. Mobile can be left
                empty. If any row has a problem, nothing is imported.{' '}
                <a href="/teacher/students/import-template" className="font-medium text-lagoon-700 underline">
                    Download the template
                </a>
                .
            </p>
            <Field label="Spreadsheet file" error={form.errors.file}>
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
    const [adding, setAdding] = useState(false);
    const [search, setSearch] = useState('');

    const remove = async (student) => {
        const confirmed = await confirmAction({
            title: `Remove ${student.name} from ${classroom.name}?`,
            message: 'Their past coins and class work records are kept.',
            confirmLabel: 'Remove student',
        });

        if (confirmed) {
            router.delete(`/teacher/classes/${classroom.id}/students/${student.id}`, { preserveScroll: true });
        }
    };

    const term = search.trim().toLowerCase();
    const shown = term
        ? students.filter(
              (student) => student.name.toLowerCase().includes(term) || student.username.toLowerCase().includes(term),
          )
        : students;

    const canAdd = !classroom.archived;

    return (
        <Layout title={`${classroom.name} · students`}>
            <ClassNav classroom={classroom} current="students" />

            <SectionTitle
                icon={Users}
                action={
                    canAdd &&
                    !adding && (
                        <Button size="sm" onClick={() => setAdding(true)}>
                            <Plus aria-hidden="true" className="size-4" />
                            Add students
                        </Button>
                    )
                }
            >
                {plural(students.length, 'student')}
            </SectionTitle>

            {adding && canAdd && (
                <Card className="mb-6">
                    <div className="mb-3 flex items-center justify-between gap-3">
                        <h2 className="font-semibold">Add students</h2>
                        <Button variant="ghost" size="icon" aria-label="Close" onClick={() => setAdding(false)}>
                            <X aria-hidden="true" className="size-4" />
                        </Button>
                    </div>
                    <SegmentedControl
                        label="How to add students"
                        className="mb-4"
                        value={mode}
                        onChange={setMode}
                        options={[
                            { value: 'new', label: 'New student', icon: UserPlus },
                            { value: 'existing', label: 'Existing account', icon: UsersRound },
                            { value: 'import', label: 'Import file', icon: FileSpreadsheet },
                        ]}
                    />

                    {mode === 'new' && <NewStudentForm classroom={classroom} />}
                    {mode === 'existing' && <ExistingStudentsForm classroom={classroom} available={available} />}
                    {mode === 'import' && <ImportForm classroom={classroom} />}
                </Card>
            )}

            {students.length > 5 && (
                <SearchInput
                    label="Search students"
                    placeholder="Search by name or username"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    className="mb-3 sm:w-72"
                />
            )}

            {students.length === 0 ? (
                <Empty
                    icon={Users}
                    title="No students in this class yet"
                    action={
                        canAdd &&
                        !adding && (
                            <Button onClick={() => setAdding(true)}>
                                <Plus aria-hidden="true" className="size-4" />
                                Add students
                            </Button>
                        )
                    }
                >
                    Create new accounts, add existing ones, or import the whole class from a spreadsheet.
                </Empty>
            ) : shown.length === 0 ? (
                <Empty
                    icon={SearchX}
                    title="Nobody matches"
                    action={
                        <Button variant="secondary" onClick={() => setSearch('')}>
                            Clear search
                        </Button>
                    }
                >
                    No student in this class matches "{search.trim()}".
                </Empty>
            ) : (
                <Card className="divide-y divide-stone-100 p-0">
                    {shown.map((student) => (
                        <div key={student.id} className="flex items-start gap-3 px-3 py-3 text-sm sm:px-4">
                            <Avatar
                                name={student.name}
                                id={student.id}
                                className={cx(!student.is_active && 'opacity-50')}
                            />
                            <div className="min-w-0 flex-1">
                                <p className="flex flex-wrap items-center gap-2 font-medium text-stone-900">
                                    {student.name}
                                    {!student.is_active && <Badge tone="red">Deactivated</Badge>}
                                </p>
                                <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-stone-600">
                                    <span className="font-mono">{student.username}</span>
                                    <span className="inline-flex items-center gap-1">
                                        <Phone aria-hidden="true" className="size-3" />
                                        {student.mobile || <span className="italic">no mobile</span>}
                                    </span>
                                </p>
                                <div className="mt-1.5 flex flex-wrap gap-1">
                                    {student.parents.length > 0 ? (
                                        student.parents.map((name) => (
                                            <Badge key={name} tone="blue" icon={Users}>
                                                {name}
                                            </Badge>
                                        ))
                                    ) : (
                                        <Badge>No parent linked</Badge>
                                    )}
                                </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-0.5">
                                <ButtonLink
                                    href={`/teacher/classes/${classroom.id}/students/${student.id}/coins`}
                                    variant="ghost"
                                    size="icon"
                                    aria-label={`Coin history for ${student.name}`}
                                    title="Coin history"
                                >
                                    <CoinIcon />
                                </ButtonLink>
                                {canAdd && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="text-red-600 hover:bg-red-50"
                                        aria-label={`Remove ${student.name} from the class`}
                                        title="Remove from class"
                                        onClick={() => remove(student)}
                                    >
                                        <UserMinus aria-hidden="true" className="size-4" />
                                    </Button>
                                )}
                            </div>
                        </div>
                    ))}
                </Card>
            )}

            <p className="mt-3 text-xs text-stone-600">
                Edit accounts, reset passwords and link parents under{' '}
                <Link href="/teacher/people" className="font-medium text-lagoon-700 underline">
                    People
                </Link>
                .
            </p>
        </Layout>
    );
}
