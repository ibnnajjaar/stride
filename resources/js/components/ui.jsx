import { Link, usePage } from '@inertiajs/react';
import {
    Eye,
    EyeOff,
    File,
    FileImage,
    FileSpreadsheet,
    FileText,
    FileVideo,
    Inbox,
    Link2,
    Presentation,
    Search,
    CirclePlay,
} from 'lucide-react';
import { useState } from 'react';
import { cx } from '../lib/format';

/** Add a default utility only when the caller has not passed one of the same kind (no class merging here). */
function unlessSet(className, prefix, fallback) {
    return new RegExp(`(^|\\s)${prefix}`).test(className ?? '') ? null : fallback;
}

const buttonVariants = {
    primary: 'bg-lagoon-800 text-white shadow-sm hover:bg-lagoon-700',
    accent: 'bg-coin-400 text-stone-950 shadow-sm hover:bg-coin-300',
    secondary: 'bg-white text-stone-800 ring-1 ring-inset ring-stone-300 hover:bg-stone-50 hover:ring-stone-400',
    danger: 'bg-white text-red-700 ring-1 ring-inset ring-red-200 hover:bg-red-50',
    'danger-solid': 'bg-red-600 text-white shadow-sm hover:bg-red-700',
    ghost: 'text-stone-700 hover:bg-stone-200/70',
};

const buttonSizes = {
    sm: 'min-h-8 px-2.5 py-1.5 text-xs',
    md: 'min-h-10 px-3.5 py-2 text-sm',
    lg: 'min-h-12 px-5 py-3 text-base',
    icon: 'size-9 p-0',
};

export function buttonClasses({ variant = 'primary', size = 'md', className } = {}) {
    return cx(
        'touch-target inline-flex items-center justify-center gap-1.5 rounded-xl font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100',
        buttonVariants[variant],
        buttonSizes[size],
        className,
    );
}

export function Button({ variant = 'primary', size = 'md', type = 'button', className, ...props }) {
    return <button type={type} className={buttonClasses({ variant, size, className })} {...props} />;
}

/** An Inertia link styled as a button; use instead of nesting a button in a link. */
export function ButtonLink({ variant = 'primary', size = 'md', className, ...props }) {
    return <Link className={buttonClasses({ variant, size, className })} {...props} />;
}

const controlClasses =
    'block rounded-xl border-0 bg-white px-3 py-2 text-sm text-stone-900 shadow-xs ring-1 ring-inset ring-stone-300 placeholder:text-stone-500 focus:ring-2 focus:ring-lagoon-500 focus:outline-none disabled:bg-stone-100';

export function Input({ className, ...props }) {
    return <input className={cx(controlClasses, unlessSet(className, 'w-', 'w-full'), 'min-h-10', className)} {...props} />;
}

/** A password input with a show/hide toggle. */
export function PasswordInput({ className, ...props }) {
    const [visible, setVisible] = useState(false);
    const Icon = visible ? EyeOff : Eye;

    return (
        <div className={cx('relative', className)}>
            <input type={visible ? 'text' : 'password'} className={cx(controlClasses, 'min-h-10 w-full pr-11')} {...props} />
            <button
                type="button"
                onClick={() => setVisible((value) => !value)}
                aria-label={visible ? 'Hide password' : 'Show password'}
                aria-pressed={visible}
                className="touch-target absolute top-1/2 right-1.5 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-800"
            >
                <Icon aria-hidden="true" className="size-4" />
            </button>
        </div>
    );
}

/** Stride's mark: a lagoon tile with rising steps and a gold coin. */
export function Logo({ className }) {
    return (
        <svg aria-hidden="true" viewBox="0 0 32 32" className={cx('shrink-0', className)}>
            <rect width="32" height="32" rx="9" fill="var(--color-lagoon-800)" />
            <path d="M7 24h5v-5h5v-5h5" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="23.5" cy="9" r="3.5" fill="var(--color-coin-400)" />
        </svg>
    );
}

export function Textarea({ className, rows = 3, ...props }) {
    return <textarea rows={rows} className={cx(controlClasses, unlessSet(className, 'w-', 'w-full'), className)} {...props} />;
}

export function Select({ className, children, ...props }) {
    return (
        <select className={cx(controlClasses, unlessSet(className, 'w-', 'w-full'), 'min-h-10 pr-8', className)} {...props}>
            {children}
        </select>
    );
}

/** A search box with a leading icon and an accessible label. */
export function SearchInput({ label = 'Search', className, ...props }) {
    return (
        <label className={cx('relative block', className)}>
            <span className="sr-only">{label}</span>
            <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone-500" />
            <input type="search" className={cx(controlClasses, 'min-h-10 w-full pl-9')} {...props} />
        </label>
    );
}

export function Field({ label, error, hint, className, children }) {
    return (
        <label className={cx('block', className)}>
            {label && <span className="mb-1 block text-sm font-medium text-stone-700">{label}</span>}
            {children}
            {hint && !error && <span className="mt-1 block text-xs text-stone-600">{hint}</span>}
            {error && <span className="mt-1 block text-xs font-medium text-red-600">{error}</span>}
        </label>
    );
}

export function Checkbox({ label, className, ...props }) {
    return (
        <label className={cx('flex min-h-8 items-center gap-2 text-sm text-stone-700', className)}>
            <input type="checkbox" className="size-4 rounded border-stone-300 accent-lagoon-600" {...props} />
            <span>{label}</span>
        </label>
    );
}

export function Card({ className, children, ...props }) {
    return (
        <div className={cx('rounded-card bg-white p-4 shadow-card ring-1 ring-stone-200/80', className)} {...props}>
            {children}
        </div>
    );
}

const badgeTones = {
    stone: 'bg-stone-100 text-stone-700 ring-stone-200',
    green: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
    amber: 'bg-coin-50 text-coin-800 ring-coin-200',
    red: 'bg-red-50 text-red-700 ring-red-200',
    blue: 'bg-lagoon-50 text-lagoon-800 ring-lagoon-200',
};

export function Badge({ tone = 'stone', icon: Icon, className, children }) {
    return (
        <span
            className={cx(
                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset',
                badgeTones[tone],
                className,
            )}
        >
            {Icon && <Icon aria-hidden="true" className="size-3" />}
            {children}
        </span>
    );
}

/** An empty list: an icon, a short explanation and, where there is one, the next action. */
export function Empty({ icon: Icon = Inbox, title, action, children }) {
    return (
        <div className="flex flex-col items-center rounded-card border border-dashed border-stone-300 bg-white/50 px-6 py-10 text-center">
            <span className="mb-3 grid size-12 place-items-center rounded-2xl bg-lagoon-50 text-lagoon-700 ring-1 ring-lagoon-100">
                <Icon aria-hidden="true" className="size-6" />
            </span>
            {title && <p className="font-display text-base font-semibold text-stone-900">{title}</p>}
            {children && <div className="mt-1 max-w-sm text-sm text-stone-600">{children}</div>}
            {action && <div className="mt-4">{action}</div>}
        </div>
    );
}

export function SectionTitle({ children, action, icon: Icon }) {
    return (
        <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-base font-semibold text-stone-900">
                {Icon && <Icon aria-hidden="true" className="size-4 text-lagoon-700" />}
                {children}
            </h2>
            {action}
        </div>
    );
}

/** Page heading with an optional eyebrow line and actions. */
export function PageHeader({ title, eyebrow, description, actions }) {
    return (
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
                {eyebrow && <div className="mb-1 text-sm text-stone-600">{eyebrow}</div>}
                <h1 className="text-2xl font-bold tracking-tight text-stone-950 sm:text-3xl">{title}</h1>
                {description && <p className="mt-1 text-sm text-stone-600">{description}</p>}
            </div>
            {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
    );
}

/** The Stride coin: a small gold disc used next to coin amounts. */
export function CoinIcon({ className }) {
    return (
        <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className={cx('inline-block shrink-0', unlessSet(className, 'size-', 'size-4'), className)}
        >
            <circle cx="10" cy="10" r="9" fill="var(--color-coin-400)" />
            <circle cx="10" cy="10" r="9" fill="none" stroke="var(--color-coin-600)" strokeWidth="1.5" />
            <circle cx="10" cy="10" r="5.5" fill="none" stroke="var(--color-coin-600)" strokeWidth="1.2" opacity="0.6" />
            <path d="M8.2 7.2h3.6M10 7.2v5.6" stroke="var(--color-coin-800)" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
    );
}

/** A coin amount shown with its sign and colour. */
export function Coins({ amount, className, icon = false }) {
    return (
        <span
            className={cx(
                'inline-flex items-center gap-1 font-numeric font-semibold',
                amount > 0 ? 'text-emerald-700' : amount < 0 ? 'text-red-600' : 'text-stone-600',
                className,
            )}
        >
            {icon && <CoinIcon className="size-[1em]" />}
            {amount > 0 ? `+${amount}` : amount}
        </span>
    );
}

/** A coin total with the coin glyph, for balances rather than changes. */
export function CoinTotal({ total, className }) {
    return (
        <span className={cx('inline-flex items-center gap-1 font-numeric font-semibold text-stone-900', className)}>
            <CoinIcon className="size-[1em]" />
            {total}
        </span>
    );
}

const avatarPalette = [
    'bg-lagoon-100 text-lagoon-800',
    'bg-coin-100 text-coin-800',
    'bg-rose-100 text-rose-800',
    'bg-sky-100 text-sky-800',
    'bg-violet-100 text-violet-800',
    'bg-emerald-100 text-emerald-800',
    'bg-orange-100 text-orange-800',
    'bg-fuchsia-100 text-fuchsia-800',
];

function initials(name = '') {
    const parts = name.trim().split(/\s+/).filter(Boolean);

    if (parts.length === 0) {
        return '?';
    }

    return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

const avatarSizes = {
    sm: 'size-7 text-[0.65rem]',
    md: 'size-9 text-xs',
    lg: 'size-12 text-sm',
    xl: 'size-16 text-lg',
};

/** A person's initials on a colour picked from their id, so it stays the same everywhere. */
export function Avatar({ name, id = 0, size = 'md', className }) {
    return (
        <span
            aria-hidden="true"
            className={cx(
                'grid shrink-0 place-items-center rounded-full font-display font-bold',
                avatarPalette[Math.abs(Number(id) || 0) % avatarPalette.length],
                unlessSet(className, 'size-', avatarSizes[size]),
                className,
            )}
        >
            {initials(name)}
        </span>
    );
}

const classPalette = [
    { bar: 'bg-lagoon-500', soft: 'bg-lagoon-50', text: 'text-lagoon-800', ring: 'ring-lagoon-200' },
    { bar: 'bg-coin-500', soft: 'bg-coin-50', text: 'text-coin-800', ring: 'ring-coin-200' },
    { bar: 'bg-rose-500', soft: 'bg-rose-50', text: 'text-rose-800', ring: 'ring-rose-200' },
    { bar: 'bg-violet-500', soft: 'bg-violet-50', text: 'text-violet-800', ring: 'ring-violet-200' },
    { bar: 'bg-sky-500', soft: 'bg-sky-50', text: 'text-sky-800', ring: 'ring-sky-200' },
    { bar: 'bg-emerald-500', soft: 'bg-emerald-50', text: 'text-emerald-800', ring: 'ring-emerald-200' },
];

/** The colour set for a class, picked from its id. */
export function classColour(id) {
    return classPalette[Math.abs(Number(id) || 0) % classPalette.length];
}

/**
 * Buttons that pick one value. Each option is { value, label, icon?, count? }.
 */
export function SegmentedControl({ options, value, onChange, label, className, size = 'md' }) {
    return (
        <div
            role="group"
            aria-label={label}
            className={cx('inline-flex flex-wrap gap-1 rounded-xl bg-stone-200/70 p-1', className)}
        >
            {options.map((option) => {
                const active = option.value === value;
                const Icon = option.icon;

                return (
                    <button
                        key={String(option.value)}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onChange(option.value)}
                        className={cx(
                            'touch-target inline-flex items-center gap-1.5 rounded-lg font-medium whitespace-nowrap transition',
                            size === 'sm' ? 'min-h-7 px-2.5 text-xs' : 'min-h-8 px-3 text-sm',
                            active
                                ? 'bg-white text-stone-950 shadow-sm ring-1 ring-stone-200'
                                : 'text-stone-600 hover:text-stone-900',
                        )}
                    >
                        {Icon && <Icon aria-hidden="true" className="size-4" />}
                        {option.label}
                        {option.count !== undefined && (
                            <span
                                className={cx(
                                    'rounded-full px-1.5 text-xs tabular-nums',
                                    active ? 'bg-lagoon-100 text-lagoon-800' : 'bg-stone-300/60',
                                )}
                            >
                                {option.count}
                            </span>
                        )}
                    </button>
                );
            })}
        </div>
    );
}

/**
 * Underlined navigation tabs. Each tab is { href, label, icon?, active? };
 * without `active`, the tab is active when the URL starts with its href
 * (or equals it when `exact`).
 */
export function Tabs({ tabs, className }) {
    const { url } = usePage();
    const path = url.split('?')[0];

    return (
        <nav
            className={cx(
                '-mx-4 mb-5 flex gap-1 overflow-x-auto border-b border-stone-200 px-4 sm:mx-0 sm:px-0',
                className,
            )}
        >
            {tabs.map((tab) => {
                const active = tab.active ?? (tab.exact ? path === tab.href : path.startsWith(tab.match ?? tab.href));
                const Icon = tab.icon;

                return (
                    <Link
                        key={tab.href}
                        href={tab.href}
                        aria-current={active ? 'page' : undefined}
                        className={cx(
                            '-mb-px inline-flex min-h-11 items-center gap-1.5 border-b-2 px-3 text-sm font-medium whitespace-nowrap transition',
                            active
                                ? 'border-lagoon-600 text-stone-950'
                                : 'border-transparent text-stone-600 hover:border-stone-300 hover:text-stone-900',
                        )}
                    >
                        {Icon && (
                            <Icon
                                aria-hidden="true"
                                className={cx('size-4', active ? 'text-lagoon-700' : 'text-stone-500')}
                            />
                        )}
                        {tab.label}
                    </Link>
                );
            })}
        </nav>
    );
}

const statusTones = {
    pending: 'stone',
    incomplete: 'red',
    complete: 'green',
    complete_late: 'amber',
};

export const statusLabels = {
    pending: 'Pending',
    incomplete: 'Incomplete',
    complete: 'Complete',
    complete_late: 'Complete late',
};

export function StatusBadge({ status }) {
    return <Badge tone={statusTones[status]}>{statusLabels[status] ?? status}</Badge>;
}

const fileKinds = [
    { test: /youtube\.com|youtu\.be/i, icon: CirclePlay, tone: 'bg-red-50 text-red-600' },
    { test: /\.(pdf)$/i, icon: FileText, tone: 'bg-rose-50 text-rose-700' },
    { test: /\.(docx?|odt|rtf|txt)$/i, icon: FileText, tone: 'bg-sky-50 text-sky-700' },
    { test: /\.(pptx?|odp|key)$/i, icon: Presentation, tone: 'bg-orange-50 text-orange-700' },
    { test: /\.(xlsx?|csv|ods)$/i, icon: FileSpreadsheet, tone: 'bg-emerald-50 text-emerald-700' },
    { test: /\.(png|jpe?g|gif|webp|heic|svg)$/i, icon: FileImage, tone: 'bg-violet-50 text-violet-700' },
    { test: /\.(mp4|mov|webm|m4v)$/i, icon: FileVideo, tone: 'bg-fuchsia-50 text-fuchsia-700' },
    { test: /^https?:\/\//i, icon: Link2, tone: 'bg-lagoon-50 text-lagoon-700' },
];

/** An icon tile for a file name or link, picked from its extension or host. */
export function FileTypeIcon({ name = '', className }) {
    const kind = fileKinds.find((item) => item.test.test(name)) ?? { icon: File, tone: 'bg-stone-100 text-stone-600' };
    const Icon = kind.icon;

    return (
        <span className={cx('grid size-9 shrink-0 place-items-center rounded-xl', kind.tone, className)}>
            <Icon aria-hidden="true" className="size-4" />
        </span>
    );
}
