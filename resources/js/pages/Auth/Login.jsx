import { Head, useForm, usePage } from '@inertiajs/react';
import { Button, Checkbox, Field, Input } from '../../components/ui';

export default function Login() {
    const { notice, appName } = usePage().props;
    const form = useForm({ username: '', password: '', remember: false });

    const submit = (event) => {
        event.preventDefault();
        form.post('/login', { onFinish: () => form.reset('password') });
    };

    return (
        <div className="grid min-h-screen place-items-center px-4">
            <Head title="Sign in" />

            <div className="w-full max-w-sm">
                <div className="mb-6 text-center">
                    <span className="mx-auto grid size-12 place-items-center rounded-full bg-amber-400 text-xl font-bold text-stone-950">
                        S
                    </span>
                    <h1 className="mt-3 text-2xl font-semibold tracking-tight">{appName}</h1>
                    <p className="mt-1 text-sm text-stone-500">Sign in with the details from your teacher.</p>
                </div>

                {notice?.error && (
                    <div className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">
                        {notice.error}
                    </div>
                )}

                <form onSubmit={submit} className="space-y-4 rounded-xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
                    <Field label="Username" error={form.errors.username}>
                        <Input
                            value={form.data.username}
                            onChange={(event) => form.setData('username', event.target.value)}
                            autoComplete="username"
                            autoCapitalize="none"
                            autoFocus
                            required
                        />
                    </Field>

                    <Field label="Password" error={form.errors.password}>
                        <Input
                            type="password"
                            value={form.data.password}
                            onChange={(event) => form.setData('password', event.target.value)}
                            autoComplete="current-password"
                            required
                        />
                    </Field>

                    <Checkbox
                        label="Keep me signed in"
                        checked={form.data.remember}
                        onChange={(event) => form.setData('remember', event.target.checked)}
                    />

                    <Button type="submit" className="w-full" disabled={form.processing}>
                        Sign in
                    </Button>
                </form>
            </div>
        </div>
    );
}
