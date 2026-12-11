import { Head, Link, router, usePage } from '@inertiajs/react';
import { cx } from '../lib/format';

function Notices() {
    const { notice } = usePage().props;

    if (!notice?.success && !notice?.error && !notice?.credentials) {
        return null;
    }

    return (
        <div className="mb-4 space-y-2">
            {notice.success && (
                <div className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 ring-1 ring-emerald-200">
                    {notice.success}
                </div>
            )}
            {notice.error && (
                <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">
                    {notice.error}
                </div>
            )}
            {notice.credentials && (
                <div className="rounded-lg bg-amber-50 px-3 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
                    <p className="font-semibold">Sign-in details</p>
                    <p className="mt-0.5 text-xs">
                        Copy these now. Passwords are shown only once and must be changed at first sign-in.
                    </p>
                    <div className="mt-2 overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="text-xs text-amber-800">
                                <tr>
                                    <th className="py-1 pr-3 font-medium">Name</th>
                                    <th className="py-1 pr-3 font-medium">Username</th>
                                    <th className="py-1 font-medium">Password</th>
                                </tr>
                            </thead>
                            <tbody>
                                {notice.credentials.map((row) => (
                                    <tr key={row.username} className="border-t border-amber-200">
                                        <td className="py-1 pr-3">{row.name}</td>
                                        <td className="py-1 pr-3 font-mono">{row.username}</td>
                                        <td className="py-1 font-mono">{row.password}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}

export default function Layout({ title, children }) {
    const page = usePage();
    const { auth, appName } = page.props;
    const user = auth?.user;

    const links =
        user?.role === 'teacher'
            ? [
                  { href: '/teacher', label: 'Classes', active: (url) => url === '/teacher' || url.startsWith('/teacher/classes') || url.startsWith('/teacher/works') },
                  { href: '/teacher/people', label: 'People', active: (url) => url.startsWith('/teacher/people') },
                  { href: '/teacher/coin-reasons', label: 'Coin presets', active: (url) => url.startsWith('/teacher/coin-reasons') },
              ]
            : [{ href: '/home', label: 'My classes', active: (url) => url.startsWith('/home') }];

    return (
        <div className="min-h-screen">
            <Head title={title} />

            <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/90 backdrop-blur">
                <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-3">
                    <Link href="/" className="flex items-center gap-2 text-lg font-semibold tracking-tight">
                        <span className="grid size-7 place-items-center rounded-full bg-amber-400 text-sm font-bold text-stone-950">
                            S
                        </span>
                        {appName}
                    </Link>

                    {user && (
                        <div className="ml-auto flex items-center gap-2 text-sm">
                            <Link href="/password" className="hidden text-stone-600 hover:text-stone-900 sm:inline">
                                {user.name}
                            </Link>
                            <button
                                type="button"
                                onClick={() => router.post('/logout')}
                                className="rounded-lg px-2.5 py-1.5 text-stone-600 hover:bg-stone-100"
                            >
                                Sign out
                            </button>
                        </div>
                    )}
                </div>

                {user && (
                    <nav className="mx-auto flex max-w-4xl gap-1 overflow-x-auto px-3 pb-2">
                        {links.map((link) => (
                            <Link
                                key={link.href}
                                href={link.href}
                                className={cx(
                                    'rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap',
                                    link.active(page.url)
                                        ? 'bg-stone-900 text-white'
                                        : 'text-stone-600 hover:bg-stone-100',
                                )}
                            >
                                {link.label}
                            </Link>
                        ))}
                        <Link
                            href="/password"
                            className={cx(
                                'rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap sm:hidden',
                                page.url.startsWith('/password')
                                    ? 'bg-stone-900 text-white'
                                    : 'text-stone-600 hover:bg-stone-100',
                            )}
                        >
                            Password
                        </Link>
                    </nav>
                )}
            </header>

            <main className="mx-auto max-w-4xl px-4 py-5">
                <Notices />
                {children}
            </main>
        </div>
    );
}
