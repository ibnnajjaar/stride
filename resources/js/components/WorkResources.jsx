import { ExternalLink } from 'lucide-react';
import { fileSize } from '../lib/format';
import { FileTypeIcon } from './ui';

/** The host and path of a link, short enough to read on a phone. */
function linkLabel(url) {
    try {
        const { hostname, pathname } = new URL(url);
        const path = pathname === '/' ? '' : pathname;

        return `${hostname.replace(/^www\./, '')}${path}`.slice(0, 60);
    } catch {
        return url;
    }
}

/** A class work's links and files, as a list of links. */
export default function WorkResources({ work, className = 'mt-4' }) {
    const links = work.links ?? [];
    const attachments = work.attachments ?? [];

    if (links.length === 0 && attachments.length === 0) {
        return null;
    }

    return (
        <ul className={`${className} grid gap-2 text-sm sm:grid-cols-2`}>
            {links.map((url) => (
                <li key={url}>
                    <a
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex min-h-12 min-w-0 items-center gap-3 rounded-xl bg-white p-2 ring-1 ring-stone-200 transition hover:ring-lagoon-300"
                    >
                        <FileTypeIcon name={url} />
                        <span className="min-w-0 flex-1 truncate font-medium text-stone-800">{linkLabel(url)}</span>
                        <ExternalLink aria-label="Opens in a new tab" className="mr-1 size-4 shrink-0 text-stone-500" />
                    </a>
                </li>
            ))}
            {attachments.map((attachment) => (
                <li key={attachment.id}>
                    <a
                        href={attachment.url}
                        className="flex min-h-12 min-w-0 items-center gap-3 rounded-xl bg-white p-2 ring-1 ring-stone-200 transition hover:ring-lagoon-300"
                    >
                        <FileTypeIcon name={attachment.name} />
                        <span className="min-w-0 flex-1 truncate font-medium text-stone-800">{attachment.name}</span>
                        {attachment.size ? (
                            <span className="mr-1 shrink-0 text-xs text-stone-500">{fileSize(attachment.size)}</span>
                        ) : null}
                    </a>
                </li>
            ))}
        </ul>
    );
}
