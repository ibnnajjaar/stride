import { router, useForm } from '@inertiajs/react';
import { BookOpen, Eye, EyeOff, Link2, MessageSquareText, Pencil, Plus, SearchX, Trash2, Upload, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ClassNav } from '../../../components/ClassNav';
import { confirmAction } from '../../../components/feedback';
import Layout from '../../../components/Layout';
import {
    Badge,
    Button,
    ButtonLink,
    Card,
    Checkbox,
    Empty,
    Field,
    FileTypeIcon,
    Input,
    SearchInput,
    SectionTitle,
    SegmentedControl,
    Select,
    Textarea,
} from '../../../components/ui';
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
            <SegmentedControl
                label="Kind of material"
                value={form.data.kind}
                onChange={(kind) => form.setData('kind', kind)}
                options={[
                    { value: 'file', label: 'Upload a file', icon: Upload },
                    { value: 'link', label: 'Add a link', icon: Link2 },
                ]}
            />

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
                <div className="space-y-1">
                    <div
                        role="progressbar"
                        aria-label="Upload progress"
                        aria-valuenow={form.progress.percentage}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        className="h-2 overflow-hidden rounded-full bg-stone-200"
                    >
                        <div
                            className="h-full rounded-full bg-lagoon-500 transition-all"
                            style={{ width: `${form.progress.percentage}%` }}
                        />
                    </div>
                    <p className="text-xs text-stone-600">Uploading… {form.progress.percentage}%</p>
                </div>
            )}

            <div className="flex gap-2">
                <Button type="submit" disabled={form.processing}>
                    Add material
                </Button>
                <Button variant="ghost" onClick={onDone}>
                    Discard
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

    const destroy = async () => {
        const confirmed = await confirmAction({
            title: `Delete "${material.title}"?`,
            message: 'It is removed from every class it is shared with. This cannot be undone.',
            confirmLabel: 'Delete material',
        });

        if (confirmed) {
            router.delete(`/teacher/materials/${material.id}`, { preserveScroll: true });
        }
    };

    const href = material.kind === 'file' ? `/materials/${material.id}/download` : material.url;
    const readOnly = classroom.archived;

    return (
        <div className={cx('px-3 py-3 text-sm sm:px-4', material.is_hidden && 'bg-stone-50')}>
            <div className="flex items-start gap-3">
                <FileTypeIcon name={material.kind === 'file' ? material.file_name ?? '' : material.url ?? ''} />
                <div className="min-w-0 flex-1">
                    <a
                        href={href}
                        target={material.kind === 'link' ? '_blank' : undefined}
                        rel="noreferrer"
                        className={cx(
                            'font-medium underline decoration-stone-300 underline-offset-2 hover:decoration-stone-600',
                            material.is_hidden ? 'text-stone-600' : 'text-stone-900',
                        )}
                    >
                        {material.title}
                    </a>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-stone-600">
                        <Badge tone="blue">{material.type}</Badge>
                        {material.topic && <Badge>{material.topic}</Badge>}
                        {material.is_hidden && (
                            <Badge tone="amber" icon={EyeOff}>
                                Hidden from students
                            </Badge>
                        )}
                        <span>
                            {material.kind === 'file' ? `File · ${fileSize(material.file_size)}` : 'Link'} · Added{' '}
                            {formatDate(material.added_on)}
                        </span>
                    </div>
                    {material.description && <p className="mt-1 text-xs text-stone-600">{material.description}</p>}
                </div>

                {!readOnly && (
                    <div className="flex shrink-0 items-center gap-0.5">
                        {!material.is_hidden && (
                            <ButtonLink
                                href={`/teacher/classes/${classroom.id}/sms?material=${material.id}`}
                                variant="ghost"
                                size="icon"
                                aria-label={`Notify about ${material.title} by SMS`}
                                title="Notify by SMS"
                            >
                                <MessageSquareText aria-hidden="true" className="size-4" />
                            </ButtonLink>
                        )}
                        <Button
                            variant="ghost"
                            size="icon"
                            aria-label={material.is_hidden ? `Show ${material.title} to students` : `Hide ${material.title}`}
                            title={material.is_hidden ? 'Show to students' : 'Hide from students'}
                            onClick={() =>
                                router.post(`/teacher/materials/${material.id}/toggle-hidden`, {}, { preserveScroll: true })
                            }
                        >
                            {material.is_hidden ? (
                                <Eye aria-hidden="true" className="size-4" />
                            ) : (
                                <EyeOff aria-hidden="true" className="size-4" />
                            )}
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Edit ${material.title}`}
                            aria-expanded={editing}
                            title="Edit"
                            onClick={() => setEditing(!editing)}
                        >
                            <Pencil aria-hidden="true" className="size-4" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="text-red-600 hover:bg-red-50"
                            aria-label={`Delete ${material.title}`}
                            title="Delete"
                            onClick={destroy}
                        >
                            <Trash2 aria-hidden="true" className="size-4" />
                        </Button>
                    </div>
                )}
            </div>

            {editing && !readOnly && (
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
                    <div className="flex gap-2">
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

export default function Index({ classroom, materials, classes, types, topics }) {
    const [creating, setCreating] = useState(false);
    const [search, setSearch] = useState('');
    const [type, setType] = useState('');
    const [topic, setTopic] = useState('');

    const usedTypes = useMemo(() => [...new Set(materials.map((item) => item.type))].sort(), [materials]);
    const usedTopics = useMemo(
        () => [...new Set(materials.map((item) => item.topic).filter(Boolean))].sort(),
        [materials],
    );

    const query = search.trim().toLowerCase();
    const shown = materials.filter(
        (item) =>
            (!query || item.title.toLowerCase().includes(query)) &&
            (!type || item.type === type) &&
            (!topic || item.topic === topic),
    );
    const filtering = query || type || topic;

    const newButton = !classroom.archived && !creating && (
        <Button size="sm" onClick={() => setCreating(true)}>
            <Plus aria-hidden="true" className="size-4" />
            New material
        </Button>
    );

    return (
        <Layout title={`${classroom.name} · materials`}>
            <ClassNav classroom={classroom} current="materials" />

            <SectionTitle icon={BookOpen} action={newButton}>
                Materials
            </SectionTitle>

            {creating && (
                <Card className="mb-6">
                    <div className="mb-3 flex items-center justify-between">
                        <h2 className="font-semibold">New material</h2>
                        <Button variant="ghost" size="icon" aria-label="Close" onClick={() => setCreating(false)}>
                            <X aria-hidden="true" className="size-4" />
                        </Button>
                    </div>
                    <CreateForm
                        classroom={classroom}
                        classes={classes}
                        types={types}
                        topics={topics}
                        onDone={() => setCreating(false)}
                    />
                </Card>
            )}

            {materials.length > 0 && (
                <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
                    <SearchInput
                        label="Search materials"
                        placeholder="Search by title"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                    />
                    <Select aria-label="Filter by type" value={type} onChange={(event) => setType(event.target.value)}>
                        <option value="">All types</option>
                        {usedTypes.map((item) => (
                            <option key={item} value={item}>
                                {item}
                            </option>
                        ))}
                    </Select>
                    {usedTopics.length > 0 && (
                        <Select aria-label="Filter by topic" value={topic} onChange={(event) => setTopic(event.target.value)}>
                            <option value="">All topics</option>
                            {usedTopics.map((item) => (
                                <option key={item} value={item}>
                                    {item}
                                </option>
                            ))}
                        </Select>
                    )}
                </div>
            )}

            {materials.length === 0 ? (
                <Empty
                    icon={BookOpen}
                    title="No materials yet"
                    action={
                        !classroom.archived &&
                        !creating && (
                            <Button onClick={() => setCreating(true)}>
                                <Plus aria-hidden="true" className="size-4" />
                                Add the first material
                            </Button>
                        )
                    }
                >
                    Share notes, past papers, videos and links. Students see them in their class.
                </Empty>
            ) : shown.length === 0 ? (
                <Empty
                    icon={SearchX}
                    title="Nothing matches"
                    action={
                        filtering && (
                            <Button
                                variant="secondary"
                                onClick={() => {
                                    setSearch('');
                                    setType('');
                                    setTopic('');
                                }}
                            >
                                Clear filters
                            </Button>
                        )
                    }
                >
                    No material matches your search and filters.
                </Empty>
            ) : (
                <Card className="divide-y divide-stone-100 p-0">
                    {shown.map((material) => (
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
