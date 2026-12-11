import { useForm } from '@inertiajs/react';
import Layout from '../../components/Layout';
import { Button, Card, Field, Input } from '../../components/ui';

export default function ChangePassword({ mustChange }) {
    const form = useForm({ current_password: '', password: '', password_confirmation: '' });

    const submit = (event) => {
        event.preventDefault();
        form.put('/password', { onError: () => form.reset('password', 'password_confirmation') });
    };

    return (
        <Layout title="Change password">
            <div className="mx-auto max-w-sm">
                <h1 className="text-xl font-semibold tracking-tight">Change password</h1>
                <p className="mt-1 mb-4 text-sm text-stone-500">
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
                            <Input
                                type="password"
                                value={form.data.current_password}
                                onChange={(event) => form.setData('current_password', event.target.value)}
                                autoComplete="current-password"
                                required
                            />
                        </Field>

                        <Field label="New password" error={form.errors.password} hint="At least 8 characters.">
                            <Input
                                type="password"
                                value={form.data.password}
                                onChange={(event) => form.setData('password', event.target.value)}
                                autoComplete="new-password"
                                required
                            />
                        </Field>

                        <Field label="New password again">
                            <Input
                                type="password"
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
