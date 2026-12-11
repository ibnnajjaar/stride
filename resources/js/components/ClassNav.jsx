import { Link, usePage } from '@inertiajs/react';
import { cx } from '../lib/format';
import { Badge } from './ui';

function Tabs({ tabs }) {
    const { url } = usePage();
    const path = url.split('?')[0];

    return (
        <nav className="-mx-4 mb-5 flex gap-1 overflow-x-auto border-b border-stone-200 px-4">
            {tabs.map((tab) => {
                const active = tab.exact ? path === tab.href : path.startsWith(tab.match ?? tab.href);

                return (
                    <Link
                        key={tab.href}
                        href={tab.href}
                        className={cx(
                            '-mb-px border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap',
                            active
                                ? 'border-amber-500 text-stone-900'
                                : 'border-transparent text-stone-500 hover:text-stone-800',
                        )}
                    >
                        {tab.label}
                    </Link>
                );
            })}
        </nav>
    );
}

/** Heading and tabs for the teacher's screens of one class. */
export function ClassNav({ classroom, current }) {
    const base = `/teacher/classes/${classroom.id}`;

    const tabs = [
        { key: 'coins', href: base, label: 'Coins' },
        { key: 'works', href: `${base}/works`, label: 'Class works' },
        { key: 'materials', href: `${base}/materials`, label: 'Materials' },
        { key: 'students', href: `${base}/students`, label: 'Students' },
        { key: 'seasons', href: `${base}/seasons`, label: 'Seasons' },
        { key: 'sms', href: `${base}/sms`, label: 'SMS' },
    ];

    return (
        <>
            <div className="mb-3 flex flex-wrap items-center gap-2">
                <Link href="/teacher" className="text-sm text-stone-500 hover:text-stone-800">
                    Classes
                </Link>
                <span className="text-stone-300">/</span>
                <h1 className="text-xl font-semibold tracking-tight">{classroom.name}</h1>
                {classroom.archived && <Badge tone="amber">Archived, read-only</Badge>}
            </div>

            <nav className="-mx-4 mb-5 flex gap-1 overflow-x-auto border-b border-stone-200 px-4">
                {tabs.map((tab) => (
                    <Link
                        key={tab.key}
                        href={tab.href}
                        className={cx(
                            '-mb-px border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap',
                            tab.key === current
                                ? 'border-amber-500 text-stone-900'
                                : 'border-transparent text-stone-500 hover:text-stone-800',
                        )}
                    >
                        {tab.label}
                    </Link>
                ))}
            </nav>
        </>
    );
}

/** Heading and tabs for a student's (or their parent's) view of one class. */
export function PortalNav({ student, classroom, isOwn }) {
    const base = `/students/${student.id}/classes/${classroom.id}`;

    return (
        <>
            <div className="mb-3">
                <h1 className="text-xl font-semibold tracking-tight">{classroom.name}</h1>
                <p className="text-sm text-stone-500">{isOwn ? 'Your class' : `Viewing ${student.name}`}</p>
            </div>

            <Tabs
                tabs={[
                    { href: base, label: 'Ranking', exact: true },
                    { href: `${base}/coins`, label: 'Coins' },
                    { href: `${base}/works`, label: 'Class works' },
                    { href: `${base}/materials`, label: 'Materials' },
                ]}
            />
        </>
    );
}
