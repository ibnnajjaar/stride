import { useForm } from '@inertiajs/react';
import Layout from '../../components/Layout';
import { ShieldCheck } from 'lucide-react';
import { Button, Card, Field, PasswordInput } from '../../components/ui';

export default function ChangePassword({ mustChange }) {
    const form = useForm({ current_password: '', password: '', password_confirmation: '' });

    const submit = (event) => {
        event.preventDefault();
        form.put('/password', { onError: () => form.reset('password', 'password_confirmation') });
    };

    return (
        <Layout title="Change password">
            <div className="mx-auto max-w-sm">
                <span className="mb-3 grid size-11 place-items-center rounded-2xl bg-lagoon-50 text-lagoon-700 ring-1 ring-lagoon-100">
                    <ShieldCheck aria-hidden="true" className="size-5" />
                </span>
                <h1 className="text-2xl font-bold tracking-tight">Change password</h1>
                <p className="mt-1 mb-5 text-sm text-stone-600">
                    {mustChange
                        ? 'Choose your own password before you continue.'
                        : 'Use at least 8 characters.'}
                </p>

                <Card>
                    <form onSubmit={submit} className="space-y-4">
                        <Field
                            label={mustChange ? 'Password you were given' : 'Current password'}
                            error={form.errors.current_password}
                        >
                            <PasswordInput
                                value={form.data.current_password}
                                onChange={(event) => form.setData('current_password', event.target.value)}
                                autoComplete="current-password"
                                required
                            />
                        </Field>

                        <Field label="New password" error={form.errors.password} hint="At least 8 characters.">
                            <PasswordInput
                                value={form.data.password}
                                onChange={(event) => form.setData('password', event.target.value)}
                                autoComplete="new-password"
                                required
                            />
                        </Field>

                        <Field label="New password again">
                            <PasswordInput
                                value={form.data.password_confirmation}
                                onChange={(event) => form.setData('password_confirmation', event.target.value)}
                                autoComplete="new-password"
                                required
                            />
                        </Field>

                        <Button type="submit" className="w-full" disabled={form.processing}>
                            Save password
                        </Button>
                    </form>
                </Card>
            </div>
        </Layout>
    );
}
