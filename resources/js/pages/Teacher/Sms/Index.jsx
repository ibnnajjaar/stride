import { GraduationCap, Info, MessageSquareText, PhoneOff, Send, Users, UsersRound } from 'lucide-react';
import { useForm } from '@inertiajs/react';
import { useMemo } from 'react';
import { ClassNav } from '../../../components/ClassNav';
import { confirmAction } from '../../../components/feedback';
import Layout from '../../../components/Layout';
import {
    Badge,
    ButtonLink,
    Button,
    Card,
    Checkbox,
    Empty,
    Field,
    SectionTitle,
    SegmentedControl,
    Textarea,
} from '../../../components/ui';
import { formatDateTime, plural, smsParts } from '../../../lib/format';

const audiences = [
    { value: 'both', label: 'Students and parents', icon: UsersRound },
    { value: 'students', label: 'Students only', icon: GraduationCap },
    { value: 'parents', label: 'Parents only', icon: Users },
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

    const send = async (event) => {
        event.preventDefault();

        const confirmed = await confirmAction({
            title: `Send to ${plural(withMobile, 'recipient')}?`,
            message: `The message is ${plural(parts, 'SMS part')} long, so this sends ${withMobile * parts} parts in all.`,
            confirmLabel: 'Send SMS',
            tone: 'primary',
        });

        if (!confirmed) {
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

            <Card className="mb-8">
                <SectionTitle icon={MessageSquareText}>Send an SMS</SectionTitle>

                {students.length === 0 ? (
                    <Empty
                        icon={Users}
                        title="No one to message yet"
                        action={
                            <ButtonLink href={`/teacher/classes/${classroom.id}/students`} variant="secondary">
                                Add students
                            </ButtonLink>
                        }
                    >
                        Add students to the class first. Parents linked to them can be messaged too.
                    </Empty>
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
                            <SegmentedControl
                                label="Send to"
                                value={form.data.audience}
                                onChange={(audience) => form.setData('audience', audience)}
                                options={audiences}
                            />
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

                        <div className="rounded-2xl bg-stone-50 p-4 ring-1 ring-stone-200">
                            <dl className="grid grid-cols-3 gap-3 text-center">
                                <div>
                                    <dt className="text-xs text-stone-600">Recipients</dt>
                                    <dd className="font-numeric text-2xl font-bold text-stone-950">{withMobile}</dd>
                                </div>
                                <div>
                                    <dt className="text-xs text-stone-600">Parts each</dt>
                                    <dd className="font-numeric text-2xl font-bold text-stone-950">{parts}</dd>
                                </div>
                                <div>
                                    <dt className="text-xs text-stone-600">Parts in all</dt>
                                    <dd className="font-numeric text-2xl font-bold text-stone-950">{withMobile * parts}</dd>
                                </div>
                            </dl>
                            {withoutMobile.length > 0 && (
                                <p className="mt-3 flex items-start gap-1.5 border-t border-stone-200 pt-3 text-xs text-stone-700">
                                    <PhoneOff aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-coin-700" />
                                    <span>
                                        Skipped, no mobile number: {withoutMobile.join(', ')}.
                                    </span>
                                </p>
                            )}
                            <Button
                                type="submit"
                                className="mt-3 w-full sm:w-auto"
                                disabled={form.processing || withMobile === 0}
                            >
                                <Send aria-hidden="true" className="size-4" />
                                Send to {plural(withMobile, 'recipient')}
                            </Button>
                        </div>

                        <p className="flex items-start gap-1.5 text-xs text-stone-600">
                            <Info aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                            No SMS provider is connected yet, so messages are logged but do not reach phones.
                        </p>
                    </form>
                )}
            </Card>

            <SectionTitle icon={Send}>Sent messages</SectionTitle>

            {log.length === 0 ? (
                <Empty icon={Send} title="Nothing sent yet">
                    Messages you send to this class are listed here with who received them.
                </Empty>
            ) : (
                <Card className="divide-y divide-stone-100 p-0">
                    {log.map((message) => (
                        <div key={message.id} className="px-3 py-3 text-sm">
                            <p className="whitespace-pre-line">{message.body}</p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-stone-600">
                                <span>{formatDateTime(message.sent_at)}</span>
                                <span>· {audienceLabels[message.audience]}</span>
                                <Badge tone="green">{message.sent_count} sent</Badge>
                                {message.failed_count > 0 && <Badge tone="red">{message.failed_count} failed</Badge>}
                                {message.skipped_count > 0 && (
                                    <Badge>{message.skipped_count} skipped</Badge>
                                )}
                            </div>
                            {message.skipped.length > 0 && (
                                <p className="mt-1 text-xs text-stone-600">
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
