import { Link, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import { ClassNav } from '../../../components/ClassNav';
import Layout from '../../../components/Layout';
import { Badge, Button, Card, Checkbox, Empty, Field, Input, SectionTitle, Textarea } from '../../../components/ui';
import { cx, fileSize, formatDate } from '../../../lib/format';

function SharedFields({ form, classes, types, topics, listId }) {
    const toggleClass = (id) => {
        const ids = form.data.classroom_ids;
        form.setData('classroom_ids', ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]);
    };

    return (
        <>
            <Field label="Title" error={form.errors.title}>
                <Input value={form.data.title} onChange={(event) => form.setData('title', event.target.value)} required />
            </Field>

            <div className="grid grid-cols-2 gap-3">
                <Field label="Type" error={form.errors.type} hint="Pick one or type a new type.">
                    <Input
                        list={`${listId}-types`}
                        value={form.data.type}
                        onChange={(event) => form.setData('type', event.target.value)}
                        required
                    />
                    <datalist id={`${listId}-types`}>
                        {types.map((type) => (
                            <option key={type} value={type} />
                        ))}
                    </datalist>
                </Field>
                <Field label="Topic or unit" error={form.errors.topic} hint="Optional.">
                    <Input
                        list={`${listId}-topics`}
                        value={form.data.topic}
                        onChange={(event) => form.setData('topic', event.target.value)}
                    />
                    <datalist id={`${listId}-topics`}>
                        {topics.map((topic) => (
                            <option key={topic} value={topic} />
                        ))}
                    </datalist>
                </Field>
            </div>

            <Field label="Description" error={form.errors.description}>
                <Textarea
                    rows={2}
                    value={form.data.description}
                    onChange={(event) => form.setData('description', event.target.value)}
                />
            </Field>

            {classes.length > 1 && (
                <Field label="Share with classes" error={form.errors.classroom_ids}>
                    <div className="grid gap-2 rounded-lg p-3 ring-1 ring-stone-200 sm:grid-cols-2">
                        {classes.map((item) => (
                            <Checkbox
                                key={item.id}
                                label={item.name}
                                checked={form.data.classroom_ids.includes(item.id)}
                                onChange={() => toggleClass(item.id)}
                            />
                        ))}
                    </div>
                </Field>
            )}
        </>
    );
}

function CreateForm({ classroom, classes, types, topics, onDone }) {
    const form = useForm({
        kind: 'file',
        title: '',
        type: 'Notes',
        topic: '',
        description: '',
        url: '',
        file: null,
        classroom_ids: [classroom.id],
    });

    const submit = (event) => {
        event.preventDefault();
        form.post(`/teacher/classes/${classroom.id}/materials`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                onDone();
            },
        });
    };

    return (
        <form onSubmit={submit} className="space-y-3">
            <div className="flex gap-2">
                <Button size="sm" variant={form.data.kind === 'file' ? 'primary' : 'secondary'} onClick={() => form.setData('kind', 'file')}>
                    Upload a file
                </Button>
                <Button size="sm" variant={form.data.kind === 'link' ? 'primary' : 'secondary'} onClick={() => form.setData('kind', 'link')}>
                    Add a link
                </Button>
            </div>

            {form.data.kind === 'file' ? (
                <Field label="File" error={form.errors.file} hint="PDF, Word, PowerPoint, images and similar. Up to 50 MB.">
                    <input
                        type="file"
                        onChange={(event) => form.setData('file', event.target.files[0] ?? null)}
                        className="block w-full text-sm text-stone-600 file:mr-3 file:rounded-lg file:border-0 file:bg-stone-100 file:px-3 file:py-2 file:text-sm file:font-medium"
                        required
                    />
                </Field>
            ) : (
                <Field label="Link" error={form.errors.url} hint="A YouTube video, a Google Drive file or any web address.">
                    <Input
                        type="url"
                        value={form.data.url}
                        onChange={(event) => form.setData('url', event.target.value)}
                        placeholder="https://"
                        required
                    />
                </Field>
            )}

            <SharedFields form={form} classes={classes} types={types} topics={topics} listId="new" />

            {form.progress && (
                <p className="text-xs text-stone-500">Uploading… {form.progress.percentage}%</p>
            )}

            <div className="flex gap-2">
                <Button type="submit" disabled={form.processing}>
                    Add material
                </Button>
                <Button variant="ghost" onClick={onDone}>
                    Cancel
                </Button>
            </div>
        </form>
    );
}

function Material({ material, classroom, classes, types, topics }) {
    const [editing, setEditing] = useState(false);
    const form = useForm({
        title: material.title,
        type: material.type,
        topic: material.topic ?? '',
        description: material.description ?? '',
        url: material.url ?? '',
        classroom_ids: material.classroom_ids,
    });

    const save = (event) => {
        event.preventDefault();
        form.put(`/teacher/materials/${material.id}`, {
            preserveScroll: true,
            onSuccess: () => setEditing(false),
        });
    };

    const destroy = () => {
        if (window.confirm(`Delete "${material.title}" from every class it is shared with? This cannot be undone.`)) {
            router.delete(`/teacher/materials/${material.id}`, { preserveScroll: true });
        }
    };

    const href = material.kind === 'file' ? `/materials/${material.id}/download` : material.url;

    return (
        <div className={cx('px-3 py-3 text-sm', material.is_hidden && 'bg-stone-50')}>
            <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                    <a
                        href={href}
                        target={material.kind === 'link' ? '_blank' : undefined}
                        rel="noreferrer"
                        className="font-medium text-stone-900 underline decoration-stone-300 underline-offset-2 hover:decoration-stone-600"
                    >
                        {material.title}
                    </a>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-stone-500">
                        <Badge tone="blue">{material.type}</Badge>
                        {material.topic && <Badge>{material.topic}</Badge>}
                        {material.is_hidden && <Badge tone="amber">Hidden</Badge>}
                        <span>
                            {material.kind === 'file' ? `File · ${fileSize(material.file_size)}` : 'Link'} · Added{' '}
                            {formatDate(material.added_on)}
                        </span>
                    </div>
                    {material.description && <p className="mt-1 text-xs text-stone-600">{material.description}</p>}
                </div>
            </div>

            <div className="mt-2 flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" onClick={() => setEditing(!editing)}>
                    {editing ? 'Close' : 'Edit'}
                </Button>
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => router.post(`/teacher/materials/${material.id}/toggle-hidden`, {}, { preserveScroll: true })}
                >
                    {material.is_hidden ? 'Show to students' : 'Hide'}
                </Button>
                {!material.is_hidden && (
                    <Link href={`/teacher/classes/${classroom.id}/sms?material=${material.id}`}>
                        <Button variant="accent" size="sm">
                            Notify by SMS
                        </Button>
                    </Link>
                )}
                <Button variant="danger" size="sm" onClick={destroy}>
                    Delete
                </Button>
            </div>

            {editing && (
                <form onSubmit={save} className="mt-3 space-y-3 border-t border-stone-100 pt-3">
                    {material.kind === 'link' && (
                        <Field label="Link" error={form.errors.url}>
                            <Input
                                type="url"
                                value={form.data.url}
                                onChange={(event) => form.setData('url', event.target.value)}
                                required
                            />
                        </Field>
                    )}
                    <SharedFields form={form} classes={classes} types={types} topics={topics} listId={`m${material.id}`} />
                    <Button type="submit" size="sm" disabled={form.processing}>
                        Save
                    </Button>
                </form>
            )}
        </div>
    );
}

export default function Index({ classroom, materials, classes, types, topics }) {
    const [creating, setCreating] = useState(false);

    return (
        <Layout title={`${classroom.name} · materials`}>
            <ClassNav classroom={classroom} current="materials" />

            <SectionTitle
                action={
                    !classroom.archived &&
                    !creating && (
                        <Button size="sm" onClick={() => setCreating(true)}>
                            Add material
                        </Button>
                    )
                }
            >
                Materials
            </SectionTitle>

            {creating && (
                <Card className="mb-6">
                    <CreateForm
                        classroom={classroom}
                        classes={classes}
                        types={types}
                        topics={topics}
                        onDone={() => setCreating(false)}
                    />
                </Card>
            )}

            {materials.length === 0 ? (
                <Empty>No materials shared with this class yet.</Empty>
            ) : (
                <Card className="divide-y divide-stone-100 p-0">
                    {materials.map((material) => (
                        <Material
                            key={material.id}
                            material={material}
                            classroom={classroom}
                            classes={classes}
                            types={types}
                            topics={topics}
                        />
                    ))}
                </Card>
            )}
        </Layout>
    );
}
