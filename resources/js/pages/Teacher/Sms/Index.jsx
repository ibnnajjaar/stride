import { useForm } from '@inertiajs/react';
import { useMemo } from 'react';
import { ClassNav } from '../../../components/ClassNav';
import Layout from '../../../components/Layout';
import { Badge, Button, Card, Checkbox, Empty, Field, SectionTitle, Textarea } from '../../../components/ui';
import { formatDateTime, plural, smsParts } from '../../../lib/format';

const audiences = [
    { value: 'both', label: 'Students and parents' },
    { value: 'students', label: 'Students only' },
    { value: 'parents', label: 'Parents only' },
];

const audienceLabels = Object.fromEntries(audiences.map((item) => [item.value, item.label]));

/** Who would receive the message, each person once, and who has no mobile number. */
function countRecipients(students, audience) {
    const people = new Map();

    students.forEach((student) => {
        if (audience !== 'parents' && student.is_active) {
            people.set(`s${student.id}`, student);
        }

        if (audience !== 'students') {
            student.parents.forEach((parent) => people.set(`p${parent.id}`, parent));
        }
    });

    const everyone = [...people.values()];
    const withoutMobile = everyone.filter((person) => !person.has_mobile).map((person) => person.name);

    return { withMobile: everyone.length - withoutMobile.length, withoutMobile };
}

export default function Index({ classroom, students, draft, log }) {
    const form = useForm({
        body: draft.body,
        audience: 'both',
        whole_class: draft.student_ids === null,
        student_ids: draft.student_ids ?? [],
        related_type: draft.related_type,
        related_id: draft.related_id,
    });

    const targeted = useMemo(
        () => (form.data.whole_class ? students : students.filter((student) => form.data.student_ids.includes(student.id))),
        [students, form.data.whole_class, form.data.student_ids],
    );

    const { withMobile, withoutMobile } = countRecipients(targeted, form.data.audience);
    const { length, parts } = smsParts(form.data.body);

    const toggleStudent = (id) => {
        const ids = form.data.student_ids;
        form.setData('student_ids', ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]);
    };

    const send = (event) => {
        event.preventDefault();

        const question = `Send this SMS to ${plural(withMobile, 'recipient')} (${plural(parts, 'part')} each)?`;

        if (!window.confirm(question)) {
            return;
        }

        form.transform((data) => ({
            ...data,
            student_ids: data.whole_class ? [] : data.student_ids,
        }));

        form.post(`/teacher/classes/${classroom.id}/sms`, {
            onSuccess: () =>
                form.setData({
                    body: '',
                    audience: 'both',
                    whole_class: true,
                    student_ids: [],
                    related_type: null,
                    related_id: null,
                }),
        });
    };

    return (
        <Layout title={`${classroom.name} · SMS`}>
            <ClassNav classroom={classroom} current="sms" />

            <div className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-200">
                No SMS provider is connected yet. Messages are recorded here and written to the application log, but
                nothing reaches a phone until a provider is set up.
            </div>

            <Card className="mb-8">
                <SectionTitle>Send an SMS</SectionTitle>

                {students.length === 0 ? (
                    <p className="text-sm text-stone-500">Add students to the class first.</p>
                ) : (
                    <form onSubmit={send} className="space-y-4">
                        <Field
                            label="Message"
                            error={form.errors.body}
                            hint={`${length} characters · ${plural(parts, 'SMS part')} per person`}
                        >
                            <Textarea
                                rows={4}
                                value={form.data.body}
                                onChange={(event) => form.setData('body', event.target.value)}
                                maxLength={612}
                                required
                            />
                        </Field>

                        <div>
                            <span className="mb-1 block text-sm font-medium text-stone-700">Send to</span>
                            <div className="flex flex-wrap gap-2">
                                {audiences.map((item) => (
                                    <Button
                                        key={item.value}
                                        size="sm"
                                        variant={form.data.audience === item.value ? 'primary' : 'secondary'}
                                        onClick={() => form.setData('audience', item.value)}
                                    >
                                        {item.label}
                                    </Button>
                                ))}
                            </div>
                            {form.errors.audience && <p className="mt-1 text-xs text-red-600">{form.errors.audience}</p>}
                        </div>

                        <div>
                            <Checkbox
                                label="The whole class"
                                checked={form.data.whole_class}
                                onChange={(event) => form.setData('whole_class', event.target.checked)}
                            />

                            {!form.data.whole_class && (
                                <div className="mt-2 grid max-h-56 gap-2 overflow-y-auto rounded-lg p-3 ring-1 ring-stone-200 sm:grid-cols-2">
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
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            <Button type="submit" variant="accent" disabled={form.processing || withMobile === 0}>
                                Send to {plural(withMobile, 'recipient')}
                            </Button>
                            {withoutMobile.length > 0 && (
                                <span className="text-xs text-stone-500">
                                    No mobile number, will be skipped: {withoutMobile.join(', ')}.
                                </span>
                            )}
                        </div>
                    </form>
                )}
            </Card>

            <SectionTitle>Sent messages</SectionTitle>

            {log.length === 0 ? (
                <Empty>Nothing sent to this class yet.</Empty>
            ) : (
                <Card className="divide-y divide-stone-100 p-0">
                    {log.map((message) => (
                        <div key={message.id} className="px-3 py-3 text-sm">
                            <p className="whitespace-pre-line">{message.body}</p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-stone-500">
                                <span>{formatDateTime(message.sent_at)}</span>
                                <span>· {audienceLabels[message.audience]}</span>
                                <Badge tone="green">{message.sent_count} sent</Badge>
                                {message.failed_count > 0 && <Badge tone="red">{message.failed_count} failed</Badge>}
                                {message.skipped_count > 0 && (
                                    <Badge>{message.skipped_count} skipped</Badge>
                                )}
                            </div>
                            {message.skipped.length > 0 && (
                                <p className="mt-1 text-xs text-stone-500">
                                    Skipped, no mobile number: {message.skipped.join(', ')}
                                </p>
                            )}
                            {message.failed.length > 0 && (
                                <p className="mt-1 text-xs text-red-600">
                                    Failed: {message.failed.map((item) => (item.error ? `${item.name} (${item.error})` : item.name)).join(', ')}
                                </p>
                            )}
                        </div>
                    ))}
                </Card>
            )}
        </Layout>
    );
}
