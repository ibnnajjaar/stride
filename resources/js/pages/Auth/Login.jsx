import { Head, router, useForm, usePage } from '@inertiajs/react';
import { AlertCircle, ArrowRight, GraduationCap, Users, UserRound } from 'lucide-react';
import { Button, Checkbox, CoinIcon, Field, Input, Logo, PasswordInput } from '../../components/ui';

const roleIcons = { teacher: GraduationCap, student: UserRound, parent: Users };

export default function Login() {
    const { notice, appName, devLogin } = usePage().props;
    const form = useForm({ username: '', password: '', remember: false });

    const submit = (event) => {
        event.preventDefault();
        form.post('/login', { onFinish: () => form.reset('password') });
    };

    return (
        <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
            <Head title="Sign in" />

            <aside className="relative hidden overflow-hidden bg-lagoon-900 p-12 text-white lg:flex lg:flex-col lg:justify-between">
                <div className="bg-dots absolute inset-0" aria-hidden="true" />
                <div className="relative flex items-center gap-3">
                    <Logo className="size-10" />
                    <span className="font-display text-2xl font-bold">{appName}</span>
                </div>
                <div className="relative max-w-md">
                    <p className="font-display text-4xl leading-tight font-bold">
                        Every effort counts. <span className="text-coin-300">Watch it add up.</span>
                    </p>
                    <p className="mt-4 text-lagoon-100">
                        Coins for participation, homework at a glance and class materials, all in one place for
                        students, parents and teachers.
                    </p>
                </div>
                <div className="relative flex items-center gap-2 text-sm text-lagoon-200" aria-hidden="true">
                    <CoinIcon className="size-5" />
                    <CoinIcon className="-ml-3 size-5" />
                    <CoinIcon className="-ml-3 size-5" />
                    <span className="ml-1">Earned in class, seen at home.</span>
                </div>
            </aside>

            <main className="grid place-items-center px-4 py-10">
                <div className="w-full max-w-sm">
                    <div className="mb-8 lg:hidden">
                        <Logo className="size-12" />
                    </div>
                    <h1 className="text-3xl font-bold tracking-tight text-stone-950">Welcome back</h1>
                    <p className="mt-1 text-sm text-stone-600">Sign in with the details from your teacher.</p>

                    {notice?.error && (
                        <div
                            role="alert"
                            className="mt-5 flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-700 ring-1 ring-red-200"
                        >
                            <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                            {notice.error}
                        </div>
                    )}

                    <form onSubmit={submit} className="mt-6 space-y-4">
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

                        <Field
                            label="Password"
                            error={form.errors.password}
                            hint="Forgot it? Ask your teacher to set a new one."
                        >
                            <PasswordInput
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

                        <Button type="submit" size="lg" className="w-full" disabled={form.processing}>
                            Sign in
                            <ArrowRight aria-hidden="true" className="size-4" />
                        </Button>
                    </form>

                    {devLogin?.accounts?.length > 0 && (
                        <div className="mt-8 border-t border-stone-200 pt-5">
                            <p className="text-xs font-medium tracking-wide text-stone-500 uppercase">Local development</p>
                            <div className="mt-2 flex flex-wrap gap-2">
                                {devLogin.accounts.map((account) => {
                                    const Icon = roleIcons[account.role.toLowerCase()] ?? UserRound;

                                    return (
                                        <Button
                                            key={account.key}
                                            variant="ghost"
                                            size="sm"
                                            title={account.name}
                                            onClick={() => router.post(devLogin.url, { key: account.key })}
                                        >
                                            <Icon aria-hidden="true" className="size-4" />
                                            {account.role}
                                        </Button>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}
