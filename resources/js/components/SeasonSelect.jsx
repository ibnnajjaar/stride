import { router } from '@inertiajs/react';
import { Flag } from 'lucide-react';
import { Select } from './ui';

/** Switches the page between the current season and closed ones. */
export default function SeasonSelect({ seasons, season, href }) {
    if (seasons.length < 2) {
        return null;
    }

    return (
        <label className="relative inline-flex items-center">
            <span className="sr-only">Season</span>
            <Flag aria-hidden="true" className="pointer-events-none absolute left-2.5 size-3.5 text-stone-500" />
            <Select
                className="min-h-9 w-auto py-1.5 pl-8 text-xs font-medium"
                value={season.id}
                onChange={(event) => router.get(href, { season: event.target.value }, { preserveScroll: true })}
            >
                {seasons.map((item) => (
                    <option key={item.id} value={item.id}>
                        {item.name}
                        {item.open ? ' (current)' : ''}
                    </option>
                ))}
            </Select>
        </label>
    );
}
