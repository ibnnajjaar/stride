import { Link, usePage } from '@inertiajs/react';
import { Archive, BookOpen, ChevronLeft, ClipboardCheck, Flag, MessageSquareText, Trophy, Users } from 'lucide-react';
import { cx } from '../lib/format';
import { Badge, classColour, CoinIcon, Tabs } from './ui';

function CoinTabIcon({ className }) {
    return <CoinIcon className={cx('size-4', className)} />;
}

/** Heading and tabs for the teacher's screens of one class. */
export function ClassNav({ classroom, current }) {
    const base = `/teacher/classes/${classroom.id}`;
    const colour = classColour(classroom.id);

    const tabs = [
        { key: 'coins', href: base, label: 'Coins', icon: CoinTabIcon },
        { key: 'works', href: `${base}/works`, label: 'Class works', icon: ClipboardCheck },
        { key: 'materials', href: `${base}/materials`, label: 'Materials', icon: BookOpen },
        { key: 'students', href: `${base}/students`, label: 'Students', icon: Users },
        { key: 'seasons', href: `${base}/seasons`, label: 'Seasons', icon: Flag },
        { key: 'sms', href: `${base}/sms`, label: 'SMS', icon: MessageSquareText },
    ];

    return (
        <>
            <div className="mb-4">
                <Link
                    href="/teacher"
                    className="inline-flex min-h-8 items-center gap-1 text-sm text-stone-600 hover:text-stone-900"
                >
                    <ChevronLeft aria-hidden="true" className="size-4" />
                    All classes
                </Link>
                <div className="mt-1 flex flex-wrap items-center gap-3">
                    <span aria-hidden="true" className={cx('h-7 w-1.5 rounded-full', colour.bar)} />
                    <h1 className="text-2xl font-bold tracking-tight text-stone-950 sm:text-3xl">{classroom.name}</h1>
                    {classroom.archived && (
                        <Badge tone="amber" icon={Archive}>
                            Archived, read-only
                        </Badge>
                    )}
                </div>
            </div>

            <Tabs tabs={tabs.map((tab) => ({ ...tab, active: tab.key === current }))} />
        </>
    );
}

/**
 * Heading and tabs for a student's (or their parent's) view of one class.
 * On phones the tabs sit in a bottom bar within thumb reach.
 */
export function PortalNav({ student, classroom, isOwn }) {
    const base = `/students/${student.id}/classes/${classroom.id}`;
    const colour = classColour(classroom.id);

    const tabs = [
        { key: 'ranking', href: base, label: 'Ranking', icon: Trophy, exact: true },
        { key: 'coins', href: `${base}/coins`, label: 'Coins', icon: CoinTabIcon },
        { key: 'works', href: `${base}/works`, label: 'Works', icon: ClipboardCheck },
        { key: 'materials', href: `${base}/materials`, label: 'Materials', icon: BookOpen },
    ];

    return (
        <>
            <div className="mb-4">
                <Link
                    href="/home"
                    className="inline-flex min-h-8 items-center gap-1 text-sm text-stone-600 hover:text-stone-900"
                >
                    <ChevronLeft aria-hidden="true" className="size-4" />
                    My classes
                </Link>
                <div className="mt-1 flex items-center gap-3">
                    <span aria-hidden="true" className={cx('h-7 w-1.5 rounded-full', colour.bar)} />
                    <div className="min-w-0">
                        <h1 className="truncate text-2xl font-bold tracking-tight text-stone-950">{classroom.name}</h1>
                        <p className="text-sm text-stone-600">{isOwn ? 'Your class' : `Viewing ${student.name}`}</p>
                    </div>
                </div>
            </div>

            <Tabs className="hidden sm:flex" tabs={tabs} />

            <BottomBar tabs={tabs} />
        </>
    );
}

function BottomBar({ tabs }) {
    const { url } = usePage();
    const path = url.split('?')[0];

    return (
        <nav
            aria-label="Class sections"
            className="fixed inset-x-0 bottom-0 z-30 flex border-t border-stone-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_-8px_rgb(0_0_0/0.12)] backdrop-blur-md sm:hidden"
        >
            {tabs.map((tab) => {
                const active = tab.exact ? path === tab.href : path.startsWith(tab.href);
                const Icon = tab.icon;

                return (
                    <Link
                        key={tab.key}
                        href={tab.href}
                        aria-current={active ? 'page' : undefined}
                        className={cx(
                            'flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-[0.7rem] font-medium',
                            active ? 'text-lagoon-800' : 'text-stone-600',
                        )}
                    >
                        <span
                            className={cx(
                                'grid h-7 w-12 place-items-center rounded-full transition',
                                active ? 'bg-lagoon-100' : '',
                            )}
                        >
                            <Icon aria-hidden="true" className="size-5" />
                        </span>
                        {tab.label}
                    </Link>
                );
            })}
        </nav>
    );
}
