import { BookOpen, Download, ExternalLink, SearchX } from 'lucide-react';
import { useState } from 'react';
import { PortalNav } from '../../components/ClassNav';
import Layout from '../../components/Layout';
import {
    Badge,
    Button,
    Card,
    Empty,
    FileTypeIcon,
    SearchInput,
    SectionTitle,
    SegmentedControl,
    Select,
} from '../../components/ui';
import { fileSize, formatDate } from '../../lib/format';

export default function Materials({ student, classroom, isOwn, materials }) {
    const [search, setSearch] = useState('');
    const [type, setType] = useState('');
    const [topic, setTopic] = useState('');

    const types = [...new Set(materials.map((material) => material.type))].sort();
    const topics = [...new Set(materials.map((material) => material.topic).filter(Boolean))].sort();
    const term = search.trim().toLowerCase();

    const filtered = materials.filter(
        (material) =>
            (!type || material.type === type) &&
            (!topic || material.topic === topic) &&
            (!term || material.title.toLowerCase().includes(term)),
    );

    const clear = () => {
        setSearch('');
        setType('');
        setTopic('');
    };

    return (
        <Layout title={`${classroom.name} · materials`}>
            <PortalNav student={student} classroom={classroom} isOwn={isOwn} />

            <SectionTitle icon={BookOpen}>Materials</SectionTitle>

            {materials.length > 0 && (
                <div className="mb-4 space-y-3">
                    <div className="grid gap-2 sm:grid-cols-[1fr_14rem]">
                        <SearchInput
                            label="Search materials by title"
                            placeholder="Search by title"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />
                        {topics.length > 0 && (
                            <label>
                                <span className="sr-only">Topic</span>
                                <Select value={topic} onChange={(event) => setTopic(event.target.value)}>
                                    <option value="">All topics</option>
                                    {topics.map((item) => (
                                        <option key={item} value={item}>
                                            {item}
                                        </option>
                                    ))}
                                </Select>
                            </label>
                        )}
                    </div>
                    {types.length > 1 && (
                        <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                            <SegmentedControl
                                label="Material type"
                                value={type}
                                onChange={setType}
                                size="sm"
                                className="flex-nowrap"
                                options={[
                                    { value: '', label: 'All types' },
                                    ...types.map((item) => ({ value: item, label: item })),
                                ]}
                            />
                        </div>
                    )}
                </div>
            )}

            {filtered.length === 0 ? (
                materials.length === 0 ? (
                    <Empty icon={BookOpen} title="No materials yet">
                        Notes, past papers and videos the teacher shares will show up here.
                    </Empty>
                ) : (
                    <Empty
                        icon={SearchX}
                        title="Nothing matches"
                        action={
                            <Button variant="secondary" size="sm" onClick={clear}>
                                Clear filters
                            </Button>
                        }
                    >
                        Try another word or type.
                    </Empty>
                )
            ) : (
                <Card className="divide-y divide-stone-100 p-0">
                    {filtered.map((material) => {
                        const isFile = material.kind === 'file';

                        return (
                            <a
                                key={material.id}
                                href={isFile ? `/materials/${material.id}/download` : material.url}
                                target={isFile ? undefined : '_blank'}
                                rel="noreferrer"
                                className="flex items-start gap-3 px-3 py-3 text-sm transition first:rounded-t-card last:rounded-b-card hover:bg-stone-50"
                            >
                                <FileTypeIcon name={isFile ? (material.file_name ?? material.title) : material.url} className="size-10" />
                                <span className="min-w-0 flex-1">
                                    <span className="block font-medium text-stone-900">{material.title}</span>
                                    <span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-stone-600">
                                        <Badge tone="blue">{material.type}</Badge>
                                        {material.topic && <Badge>{material.topic}</Badge>}
                                        <span>Added {formatDate(material.added_on)}</span>
                                        {isFile && material.file_size ? <span>· {fileSize(material.file_size)}</span> : null}
                                    </span>
                                    {material.description && (
                                        <span className="mt-1 block text-xs text-stone-600">{material.description}</span>
                                    )}
                                </span>
                                <span className="mt-1 inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-lagoon-700">
                                    {isFile ? (
                                        <>
                                            <Download aria-hidden="true" className="size-4" />
                                            <span className="hidden sm:inline">Download</span>
                                        </>
                                    ) : (
                                        <>
                                            <ExternalLink aria-hidden="true" className="size-4" />
                                            <span className="hidden sm:inline">Open</span>
                                        </>
                                    )}
                                </span>
                            </a>
                        );
                    })}
                </Card>
            )}
        </Layout>
    );
}
