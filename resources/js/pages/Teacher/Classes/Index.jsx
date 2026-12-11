import { Link, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import Layout from '../../../components/Layout';
import { Button, Card, Empty, Field, Input, SectionTitle } from '../../../components/ui';
import { plural } from '../../../lib/format';

function ClassCard({ classroom }) {
    const [editing, setEditing] = useState(false);
    const form = useForm({ name: classroom.name });

    const rename = (event) => {
        event.preventDefault();
        form.put(`/teacher/classes/${classroom.id}`, {
            preserveScroll: true,
            onSuccess: () => setEditing(false),
        });
    };

    const toggleArchive = () => {
        const question = classroom.archived
            ? `Restore ${classroom.name}?`
            : `Archive ${classroom.name}? It becomes read-only and moves out of your main list.`;

        if (window.confirm(question)) {
            router.post(`/teacher/classes/${classroom.id}/archive`, {}, { preserveScroll: true });
        }
    };

    return (
        <Card className="flex flex-col gap-3">
            {editing ? (
                <form onSubmit={rename} className="space-y-2">
                    <Field error={form.errors.name}>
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
                <Link href={`/teacher/classes/${classroom.id}`} className="block">
                    <span className="block text-base font-semibold">{classroom.name}</span>
                    <span className="text-sm text-stone-500">{plural(classroom.students_count, 'student')}</span>
                </Link>
            )}

            {!editing && (
                <div className="flex gap-2">
                    <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
                        Rename
                    </Button>
                    <Button variant="ghost" size="sm" onClick={toggleArchive}>
                        {classroom.archived ? 'Restore' : 'Archive'}
                    </Button>
                </div>
            )}
        </Card>
    );
}

export default function Index({ classes, archivedClasses }) {
    const form = useForm({ name: '' });
    const [showArchived, setShowArchived] = useState(false);

    const create = (event) => {
        event.preventDefault();
        form.post('/teacher/classes');
    };

    return (
        <Layout title="Classes">
            <SectionTitle>Your classes</SectionTitle>

            {classes.length === 0 ? (
                <Empty>No classes yet. Create your first class below.</Empty>
            ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                    {classes.map((classroom) => (
                        <ClassCard key={classroom.id} classroom={classroom} />
                    ))}
                </div>
            )}

            <Card className="mt-6">
                <form onSubmit={create} className="flex flex-col gap-3 sm:flex-row sm:items-end">
                    <Field label="New class" error={form.errors.name} className="flex-1">
                        <Input
                            value={form.data.name}
                            onChange={(event) => form.setData('name', event.target.value)}
                            placeholder="For example, Grade 9 Maths"
                            required
                        />
                    </Field>
                    <Button type="submit" disabled={form.processing}>
                        Create class
                    </Button>
                </form>
            </Card>

            {archivedClasses.length > 0 && (
                <div className="mt-8">
                    <Button variant="ghost" size="sm" onClick={() => setShowArchived(!showArchived)}>
                        {showArchived ? 'Hide' : 'Show'} archived classes ({archivedClasses.length})
                    </Button>

                    {showArchived && (
                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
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
