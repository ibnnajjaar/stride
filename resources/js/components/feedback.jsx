import { router, usePage } from '@inertiajs/react';
import { AlertTriangle, CheckCircle2, Info, Undo2, X, XCircle } from 'lucide-react';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { cx } from '../lib/format';
import { Button } from './ui';

/**
 * A tiny store so any page can raise a toast or a confirmation without
 * threading context through every component.
 */
function createStore(initial) {
    let state = initial;
    const listeners = new Set();

    return {
        get: () => state,
        set(next) {
            state = typeof next === 'function' ? next(state) : next;
            listeners.forEach((listener) => listener());
        },
        subscribe(listener) {
            listeners.add(listener);

            return () => listeners.delete(listener);
        },
    };
}

const toastStore = createStore([]);
let nextToastId = 1;

/**
 * Show a toast. `action` is { label, onClick } or { label, href, method }.
 * Returns the toast's id.
 */
export function toast({ message, tone = 'success', action = null, duration = null }) {
    const id = nextToastId++;
    const lifetime = duration ?? (action ? 8000 : tone === 'error' ? 7000 : 4000);

    toastStore.set((toasts) => [...toasts.slice(-2), { id, message, tone, action }]);
    window.setTimeout(() => dismissToast(id), lifetime);

    return id;
}

export function dismissToast(id) {
    toastStore.set((toasts) => toasts.filter((item) => item.id !== id));
}

/** Turn the flash notice the server sent with a page into toasts. */
function toastFromNotice(notice) {
    if (!notice) {
        return;
    }

    if (notice.success) {
        toast({
            message: notice.success,
            action: notice.undo ? { label: 'Undo', href: notice.undo.url, method: notice.undo.method ?? 'post' } : null,
        });
    }

    if (notice.error) {
        toast({ message: notice.error, tone: 'error' });
    }
}

let listeningForNotices = false;

const toneStyles = {
    success: { icon: CheckCircle2, iconClass: 'text-emerald-400' },
    error: { icon: XCircle, iconClass: 'text-red-400' },
    info: { icon: Info, iconClass: 'text-lagoon-300' },
};

/** Renders toasts and listens for flash notices on every visit. */
export function ToastHost() {
    const toasts = useSyncExternalStore(toastStore.subscribe, toastStore.get);
    const { notice } = usePage().props;

    useEffect(() => {
        // Pages remount on most visits, so listen once for the whole app;
        // otherwise a remount would show the same notice a second time.
        if (!listeningForNotices) {
            listeningForNotices = true;
            toastFromNotice(notice);
            router.on('success', (event) => toastFromNotice(event.detail.page.props.notice));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <div
            aria-live="polite"
            className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center gap-2 px-3 pb-[calc(env(safe-area-inset-bottom)+5.5rem)] sm:items-end sm:px-6 sm:pb-6"
        >
            {toasts.map((item) => {
                const { icon: Icon, iconClass } = toneStyles[item.tone] ?? toneStyles.info;

                return (
                    <div
                        key={item.id}
                        role={item.tone === 'error' ? 'alert' : 'status'}
                        className="pointer-events-auto flex w-full max-w-sm animate-toast-in items-center gap-3 rounded-2xl bg-stone-900 py-2.5 pr-2 pl-3.5 text-sm text-white shadow-pop"
                    >
                        <Icon aria-hidden="true" className={cx('size-5 shrink-0', iconClass)} />
                        <span className="min-w-0 flex-1">{item.message}</span>
                        {item.action && (
                            <button
                                type="button"
                                className="touch-target inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold text-coin-300 hover:bg-white/10"
                                onClick={() => {
                                    dismissToast(item.id);

                                    if (item.action.onClick) {
                                        item.action.onClick();
                                    } else {
                                        router.visit(item.action.href, {
                                            method: item.action.method ?? 'post',
                                            preserveScroll: true,
                                        });
                                    }
                                }}
                            >
                                <Undo2 aria-hidden="true" className="size-4" />
                                {item.action.label}
                            </button>
                        )}
                        <button
                            type="button"
                            aria-label="Dismiss"
                            className="touch-target grid size-8 place-items-center rounded-lg text-stone-400 hover:bg-white/10 hover:text-white"
                            onClick={() => dismissToast(item.id)}
                        >
                            <X aria-hidden="true" className="size-4" />
                        </button>
                    </div>
                );
            })}
        </div>
    );
}

const confirmStore = createStore(null);

/**
 * Ask the user to confirm an action in a dialog. Resolves to true or false.
 *
 * @param {{ title: string, message?: string, confirmLabel?: string, cancelLabel?: string, tone?: 'danger'|'primary' }} options
 */
export function confirmAction(options) {
    return new Promise((resolve) => {
        confirmStore.set({ tone: 'danger', confirmLabel: 'Confirm', cancelLabel: 'Go back', ...options, resolve });
    });
}

export function ConfirmHost() {
    const request = useSyncExternalStore(confirmStore.subscribe, confirmStore.get);
    const dialogRef = useRef(null);
    const [open, setOpen] = useState(false);

    useEffect(() => {
        const dialog = dialogRef.current;

        if (request && dialog && !dialog.open) {
            dialog.showModal();
            setOpen(true);
        }
    }, [request]);

    function settle(answer) {
        request?.resolve(answer);
        dialogRef.current?.close();
        setOpen(false);
        confirmStore.set(null);
    }

    const danger = request?.tone === 'danger';

    return (
        <dialog
            ref={dialogRef}
            onCancel={(event) => {
                event.preventDefault();
                settle(false);
            }}
            onClick={(event) => {
                if (event.target === dialogRef.current) {
                    settle(false);
                }
            }}
            className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl bg-white p-0 text-stone-900 shadow-pop open:animate-toast-in"
        >
            {request && open && (
                <div className="p-6">
                    <div className="flex gap-4">
                        <span
                            className={cx(
                                'grid size-11 shrink-0 place-items-center rounded-2xl',
                                danger ? 'bg-red-50 text-red-600' : 'bg-lagoon-50 text-lagoon-700',
                            )}
                        >
                            <AlertTriangle aria-hidden="true" className="size-5" />
                        </span>
                        <div className="min-w-0">
                            <h2 className="text-lg font-semibold">{request.title}</h2>
                            {request.message && <p className="mt-1 text-sm text-stone-600">{request.message}</p>}
                        </div>
                    </div>
                    <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                        <Button variant="secondary" onClick={() => settle(false)}>
                            {request.cancelLabel}
                        </Button>
                        <Button variant={danger ? 'danger-solid' : 'primary'} onClick={() => settle(true)} autoFocus>
                            {request.confirmLabel}
                        </Button>
                    </div>
                </div>
            )}
        </dialog>
    );
}
