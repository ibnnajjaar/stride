import { Link2, Paperclip, Plus, Users, X } from 'lucide-react';
import { Button, Checkbox, Field, Input, Textarea } from './ui';

/**
 * The fields shared by creating and editing a class work. `form` is an
 * Inertia useForm instance; `students` is only passed when creating.
 */
export default function WorkForm({ form, onSubmit, submitLabel, students = null, currentAttachments = [], onCancel = null }) {
    const toggleStudent = (id) => {
        const ids = form.data.student_ids;
        form.setData('student_ids', ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]);
    };

    const links = form.data.links.length > 0 ? form.data.links : [''];

    const setLink = (index, value) => {
        form.setData('links', links.map((link, position) => (position === index ? value : link)));
    };

    const toggleRemoval = (id) => {
        const ids = form.data.remove_attachment_ids;
        form.setData('remove_attachment_ids', ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]);
    };

    const linkErrors = Object.entries(form.errors)
        .filter(([key]) => key === 'links' || key.startsWith('links.'))
        .map(([, message]) => message);
    const fileErrors = Object.entries(form.errors)
        .filter(([key]) => key === 'attachments' || key.startsWith('attachments.'))
        .map(([, message]) => message);

    return (
        <form onSubmit={onSubmit} className="space-y-4">
            <Field label="Title" error={form.errors.title}>
                <Input value={form.data.title} onChange={(event) => form.setData('title', event.target.value)} required />
            </Field>

            <Field label="Description" error={form.errors.description}>
                <Textarea
                    value={form.data.description}
                    onChange={(event) => form.setData('description', event.target.value)}
                    placeholder="What to do, which pages, what to bring."
                />
            </Field>

            <div className="grid grid-cols-2 gap-3">
                <Field label="Assigned on" error={form.errors.assigned_on}>
                    <Input
                        type="date"
                        value={form.data.assigned_on}
                        onChange={(event) => form.setData('assigned_on', event.target.value)}
                        required
                    />
                </Field>
                <Field label="Due on" error={form.errors.due_on}>
                    <Input
                        type="date"
                        min={form.data.assigned_on}
                        value={form.data.due_on}
                        onChange={(event) => form.setData('due_on', event.target.value)}
                        required
                    />
                </Field>
            </div>

            <div>
                <span className="mb-1 flex items-center gap-1.5 text-sm font-medium text-stone-700">
                    <Link2 aria-hidden="true" className="size-4 text-stone-500" />
                    Links
                </span>
                <div className="space-y-2">
                    {links.map((link, index) => (
                        <div key={index} className="flex gap-2">
                            <Input
                                type="url"
                                value={link}
                                onChange={(event) => setLink(index, event.target.value)}
                                placeholder="https://"
                                aria-label={`Link ${index + 1}`}
                            />
                            {links.length > 1 && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="size-10 shrink-0"
                                    onClick={() => form.setData('links', links.filter((_, position) => position !== index))}
                                    aria-label={`Remove link ${index + 1}`}
                                >
                                    <X aria-hidden="true" className="size-4" />
                                </Button>
                            )}
                        </div>
                    ))}
                </div>
                {links.length < 10 && (
                    <Button variant="ghost" size="sm" className="mt-1" onClick={() => form.setData('links', [...links, ''])}>
                        <Plus aria-hidden="true" className="size-3.5" />
                        Add another link
                    </Button>
                )}
                {linkErrors.length > 0 ? (
                    <p className="mt-1 text-xs text-red-600">{linkErrors.join(' ')}</p>
                ) : (
                    <p className="mt-1 text-xs text-stone-500">Optional. Web addresses students should open.</p>
                )}
            </div>

            {currentAttachments.length > 0 && (
                <div>
                    <span className="mb-1 block text-sm font-medium text-stone-700">Current files</span>
                    <div className="space-y-1">
                        {currentAttachments.map((attachment) => (
                            <Checkbox
                                key={attachment.id}
                                label={`Remove ${attachment.name}`}
                                checked={form.data.remove_attachment_ids.includes(attachment.id)}
                                onChange={() => toggleRemoval(attachment.id)}
                            />
                        ))}
                    </div>
                </div>
            )}

            <Field
                label={currentAttachments.length > 0 ? 'Add files' : 'Files'}
                error={fileErrors.join(' ') || null}
                hint="Optional. Up to 10 files, 20 MB each."
            >
                <span className="flex items-center gap-3 rounded-xl border border-dashed border-stone-300 bg-stone-50 p-3">
                    <Paperclip aria-hidden="true" className="size-5 shrink-0 text-stone-500" />
                    <input
                        type="file"
                        multiple
                        onChange={(event) => form.setData('attachments', [...event.target.files])}
                        className="block w-full text-sm text-stone-600 file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:text-sm file:font-medium file:shadow-sm file:ring-1 file:ring-stone-300"
                    />
                </span>
            </Field>

            {students && (
                <div>
                    <span className="mb-1 flex items-center gap-1.5 text-sm font-medium text-stone-700">
                        <Users aria-hidden="true" className="size-4 text-stone-500" />
                        Who it is for
                    </span>
                    <Checkbox
                        label="Assign to the whole class"
                        checked={form.data.whole_class}
                        onChange={(event) => form.setData('whole_class', event.target.checked)}
                    />

                    {!form.data.whole_class && (
                        <div className="mt-2 grid max-h-48 gap-2 overflow-y-auto rounded-xl bg-white p-3 ring-1 ring-stone-200 sm:grid-cols-2">
                            {students.map((student) => (
                                <Checkbox
                                    key={student.id}
                                    label={student.name}
                                    checked={form.data.student_ids.includes(student.id)}
                                    onChange={() => toggleStudent(student.id)}
                                />
                            ))}
                        </div>
                    )}
                    {form.errors.student_ids && <p className="mt-1 text-xs text-red-600">{form.errors.student_ids}</p>}
                </div>
            )}

            <div className="flex gap-2 border-t border-stone-100 pt-4">
                <Button type="submit" disabled={form.processing}>
                    {submitLabel}
                </Button>
                {onCancel && (
                    <Button variant="ghost" onClick={onCancel}>
                        Cancel
                    </Button>
                )}
            </div>
        </form>
    );
}
