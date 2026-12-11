import { fileSize } from '../lib/format';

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
        <ul className={`${className} space-y-1.5 text-sm`}>
            {links.map((url) => (
                <li key={url} className="flex min-w-0 items-center gap-2">
                    <span className="shrink-0 text-xs text-stone-400">Link</span>
                    <a href={url} target="_blank" rel="noreferrer" className="truncate font-medium text-amber-700 underline">
                        {linkLabel(url)}
                    </a>
                </li>
            ))}
            {attachments.map((attachment) => (
                <li key={attachment.id} className="flex min-w-0 items-center gap-2">
                    <span className="shrink-0 text-xs text-stone-400">File</span>
                    <a href={attachment.url} className="truncate font-medium text-amber-700 underline">
                        {attachment.name}
                    </a>
                    {attachment.size ? <span className="shrink-0 text-xs text-stone-400">{fileSize(attachment.size)}</span> : null}
                </li>
            ))}
        </ul>
    );
}
