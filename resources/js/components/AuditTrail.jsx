import { useHttp } from '@inertiajs/react';
import { useState } from 'react';
import { formatDateTime } from '../lib/format';

/** One recorded change: what happened, who did it, when, and the values before and after. */
function AuditItem({ audit }) {
    return (
        <li className="py-1.5">
            <p className="text-stone-700">
                <span className="font-medium">{audit.label}</span> by {audit.by}
                <span className="text-stone-500"> · {formatDateTime(audit.at)}</span>
            </p>
            {audit.changes.length > 0 && (
                <ul className="mt-0.5 space-y-0.5 text-stone-500">
                    {audit.changes.map((change) => (
                        <li key={change.field}>
                            {change.field}:{' '}
                            {audit.action !== 'created' && (
                                <>
                                    <span className="line-through">{change.from ?? 'none'}</span>
                                    {' → '}
                                </>
                            )}
                            <span className="text-stone-700">{change.to ?? 'none'}</span>
                        </li>
                    ))}
                </ul>
            )}
        </li>
    );
}

function AuditList({ audits }) {
    if (audits.length === 0) {
        return <p className="py-1.5 text-stone-500">No changes recorded.</p>;
    }

    return (
        <ol className="divide-y divide-stone-100">
            {audits.map((audit) => (
                <AuditItem key={audit.id} audit={audit} />
            ))}
        </ol>
    );
}

function Disclosure({ onOpen, children }) {
    return (
        <details
            className="text-xs"
            onToggle={(event) => {
                if (event.currentTarget.open && onOpen) {
                    onOpen();
                }
            }}
        >
            <summary className="cursor-pointer text-stone-500 select-none hover:text-stone-800">History</summary>
            <div className="mt-1 rounded-lg bg-stone-50 px-3 py-1">{children}</div>
        </details>
    );
}

/** An expandable change history from audits already on the page. */
export function AuditTrail({ audits }) {
    return (
        <Disclosure>
            <AuditList audits={audits} />
        </Disclosure>
    );
}

/** An expandable change history fetched from the given URL each time it is opened, so it is never stale. */
export function LazyAuditTrail({ url }) {
    const http = useHttp({});
    const [failed, setFailed] = useState(false);

    const load = () => {
        if (!http.processing) {
            setFailed(false);
            http.get(url).catch(() => setFailed(true));
        }
    };

    return (
        <Disclosure onOpen={load}>
            {http.response ? (
                <AuditList audits={http.response.audits} />
            ) : (
                <p className="py-1.5 text-stone-500">{failed ? 'Could not load the history.' : 'Loading…'}</p>
            )}
        </Disclosure>
    );
}
