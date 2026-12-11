import { router } from '@inertiajs/react';
import { Select } from './ui';

/** Switches the page between the current season and closed ones. */
export default function SeasonSelect({ seasons, season, href }) {
    if (seasons.length < 2) {
        return null;
    }

    return (
        <Select
            className="w-auto py-1.5 text-xs"
            value={season.id}
            onChange={(event) => router.get(href, { season: event.target.value }, { preserveScroll: true })}
            aria-label="Season"
        >
            {seasons.map((item) => (
                <option key={item.id} value={item.id}>
                    {item.name}
                    {item.open ? ' (current)' : ''}
                </option>
            ))}
        </Select>
    );
}
