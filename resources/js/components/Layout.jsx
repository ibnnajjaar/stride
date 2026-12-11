import { Head, Link, router, usePage } from '@inertiajs/react';
import { Check, Copy, KeyRound, LogOut, School, Sparkles, Users } from 'lucide-react';
import { useState } from 'react';
import { cx } from '../lib/format';
import { ConfirmHost, ToastHost } from './feedback';
import { Avatar, Button, Logo } from './ui';

/** One-time sign-in details, kept on the page (not a toast) so they can be copied. */
function Credentials() {
    const { notice } = usePage().props;
    const [copied, setCopied] = useState(false);

    if (!notice?.credentials) {
        return null;
    }

    const copy = async () => {
        const text = notice.credentials
            .map((row) => `${row.name}\nUsername: ${row.username}\nPassword: ${row.password}`)
            .join('\n\n');

        await navigator.clipboard.writeText(text);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="mb-5 rounded-card bg-coin-50 p-4 text-sm text-coin-900 ring-1 ring-coin-200">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-coin-200 text-coin-800">
                        <KeyRound aria-hidden="true" className="size-4" />
                    </span>
                    <div>
                        <p className="font-display font-semibold">Sign-in details</p>
                        <p className="mt-0.5 text-xs text-coin-800">
                            Copy these now. Passwords are shown only once and must be changed at first sign-in.
                        </p>
                    </div>
                </div>
                <Button variant="secondary" size="sm" onClick={copy}>
                    {copied ? <Check aria-hidden="true" className="size-4" /> : <Copy aria-hidden="true" className="size-4" />}
                    {copied ? 'Copied' : 'Copy all'}
                </Button>
            </div>
            <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-sm">
                    <thead className="text-xs text-coin-800">
                        <tr>
                            <th className="py-1 pr-3 font-medium">Name</th>
                            <th className="py-1 pr-3 font-medium">Username</th>
                            <th className="py-1 font-medium">Password</th>
                        </tr>
                    </thead>
                    <tbody>
                        {notice.credentials.map((row) => (
                            <tr key={row.username} className="border-t border-coin-200">
                                <td className="py-1.5 pr-3">{row.name}</td>
                                <td className="py-1.5 pr-3 font-mono">{row.username}</td>
                                <td className="py-1.5 font-mono">{row.password}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export default function Layout({ title, children, wide = false }) {
    const page = usePage();
    const { auth, appName } = page.props;
    const user = auth?.user;

    const links =
        user?.role === 'teacher'
            ? [
                  {
                      href: '/teacher',
                      label: 'Classes',
                      icon: School,
                      active: (url) => url === '/teacher' || url.startsWith('/teacher/classes') || url.startsWith('/teacher/works'),
                  },
                  { href: '/teacher/people', label: 'People', icon: Users, active: (url) => url.startsWith('/teacher/people') },
                  {
                      href: '/teacher/coin-reasons',
                      label: 'Coin presets',
                      icon: Sparkles,
                      active: (url) => url.startsWith('/teacher/coin-reasons'),
                  },
              ]
            : [{ href: '/home', label: 'My classes', icon: School, active: (url) => url.startsWith('/home') }];

    return (
        <div className="min-h-screen">
            <Head title={title} />

            <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-stone-50/85 backdrop-blur-md">
                <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2.5 sm:gap-4 sm:px-6">
                    <Link href="/" className="flex items-center gap-2.5 rounded-xl pr-2">
                        <Logo className="size-8" />
                        <span className="font-display text-xl font-bold tracking-tight text-stone-950">{appName}</span>
                    </Link>

                    {user && (
                        <nav className="ml-2 hidden items-center gap-1 sm:flex">
                            {links.map((link) => (
                                <NavLink key={link.href} link={link} url={page.url} />
                            ))}
                        </nav>
                    )}

                    {user && (
                        <div className="ml-auto flex items-center gap-1">
                            <Link
                                href="/password"
                                className="flex min-h-10 items-center gap-2 rounded-xl px-1.5 text-sm text-stone-700 hover:bg-stone-200/60 sm:pr-3"
                                aria-label={`${user.name}: change password`}
                            >
                                <Avatar name={user.name} id={user.id} size="sm" />
                                <span className="hidden max-w-40 truncate font-medium sm:inline">{user.name}</span>
                            </Link>
                            <button
                                type="button"
                                onClick={() => router.post('/logout')}
                                className="touch-target grid size-10 place-items-center rounded-xl text-stone-600 hover:bg-stone-200/60 hover:text-stone-900"
                                aria-label="Sign out"
                                title="Sign out"
                            >
                                <LogOut aria-hidden="true" className="size-5" />
                            </button>
                        </div>
                    )}
                </div>

                {user && links.length > 1 && (
                    <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-3 pb-2 sm:hidden">
                        {links.map((link) => (
                            <NavLink key={link.href} link={link} url={page.url} />
                        ))}
                    </nav>
                )}
            </header>

            <main className={cx('mx-auto px-4 pt-5 pb-28 sm:px-6 sm:pb-12', wide ? 'max-w-6xl' : 'max-w-5xl')}>
                <Credentials />
                {children}
            </main>

            <ToastHost />
            <ConfirmHost />
        </div>
    );
}

function NavLink({ link, url }) {
    const active = link.active(url);
    const Icon = link.icon;

    return (
        <Link
            href={link.href}
            aria-current={active ? 'page' : undefined}
            className={cx(
                'inline-flex min-h-9 items-center gap-1.5 rounded-xl px-3 text-sm font-medium whitespace-nowrap transition',
                active ? 'bg-lagoon-800 text-white shadow-sm' : 'text-stone-700 hover:bg-stone-200/60',
            )}
        >
            <Icon aria-hidden="true" className={cx('size-4', active ? 'text-lagoon-200' : 'text-stone-500')} />
            {link.label}
        </Link>
    );
}
