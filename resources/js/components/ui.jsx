import { cx } from '../lib/format';

const buttonVariants = {
    primary: 'bg-stone-900 text-white hover:bg-stone-700',
    accent: 'bg-amber-500 text-stone-950 hover:bg-amber-400',
    secondary: 'bg-white text-stone-800 ring-1 ring-inset ring-stone-300 hover:bg-stone-100',
    danger: 'bg-white text-red-700 ring-1 ring-inset ring-red-200 hover:bg-red-50',
    ghost: 'text-stone-600 hover:bg-stone-200/60',
};

const buttonSizes = {
    sm: 'px-2.5 py-1.5 text-xs',
    md: 'px-3.5 py-2 text-sm',
};

export function Button({ variant = 'primary', size = 'md', type = 'button', className, ...props }) {
    return (
        <button
            type={type}
            className={cx(
                'inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition disabled:cursor-not-allowed disabled:opacity-50',
                buttonVariants[variant],
                buttonSizes[size],
                className,
            )}
            {...props}
        />
    );
}

const controlClasses =
    'block w-full rounded-lg border-0 bg-white px-3 py-2 text-sm text-stone-900 ring-1 ring-inset ring-stone-300 placeholder:text-stone-400 focus:ring-2 focus:ring-amber-500 focus:outline-none';

export function Input({ className, ...props }) {
    return <input className={cx(controlClasses, className)} {...props} />;
}

export function Textarea({ className, rows = 3, ...props }) {
    return <textarea rows={rows} className={cx(controlClasses, className)} {...props} />;
}

export function Select({ className, children, ...props }) {
    return (
        <select className={cx(controlClasses, 'pr-8', className)} {...props}>
            {children}
        </select>
    );
}

export function Field({ label, error, hint, className, children }) {
    return (
        <label className={cx('block', className)}>
            {label && <span className="mb-1 block text-sm font-medium text-stone-700">{label}</span>}
            {children}
            {hint && !error && <span className="mt-1 block text-xs text-stone-500">{hint}</span>}
            {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
        </label>
    );
}

export function Checkbox({ label, className, ...props }) {
    return (
        <label className={cx('flex items-center gap-2 text-sm text-stone-700', className)}>
            <input
                type="checkbox"
                className="size-4 rounded border-stone-300 text-amber-600 accent-amber-600"
                {...props}
            />
            <span>{label}</span>
        </label>
    );
}

export function Card({ className, children, ...props }) {
    return (
        <div className={cx('rounded-xl bg-white p-4 shadow-sm ring-1 ring-stone-200', className)} {...props}>
            {children}
        </div>
    );
}

const badgeTones = {
    stone: 'bg-stone-100 text-stone-700',
    green: 'bg-emerald-100 text-emerald-800',
    amber: 'bg-amber-100 text-amber-800',
    red: 'bg-red-100 text-red-700',
    blue: 'bg-sky-100 text-sky-800',
};

export function Badge({ tone = 'stone', className, children }) {
    return (
        <span
            className={cx(
                'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap',
                badgeTones[tone],
                className,
            )}
        >
            {children}
        </span>
    );
}

export function Empty({ children }) {
    return (
        <div className="rounded-xl border border-dashed border-stone-300 px-4 py-8 text-center text-sm text-stone-500">
            {children}
        </div>
    );
}

export function SectionTitle({ children, action }) {
    return (
        <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-stone-900">{children}</h2>
            {action}
        </div>
    );
}

/** A coin amount shown with its sign and colour. */
export function Coins({ amount, className }) {
    return (
        <span
            className={cx(
                'font-semibold tabular-nums',
                amount > 0 ? 'text-emerald-700' : amount < 0 ? 'text-red-600' : 'text-stone-500',
                className,
            )}
        >
            {amount > 0 ? `+${amount}` : amount}
        </span>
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
