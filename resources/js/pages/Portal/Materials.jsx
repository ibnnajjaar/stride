import { useState } from 'react';
import { PortalNav } from '../../components/ClassNav';
import Layout from '../../components/Layout';
import { Badge, Card, Empty, Input, SectionTitle, Select } from '../../components/ui';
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

    return (
        <Layout title={`${classroom.name} · materials`}>
            <PortalNav student={student} classroom={classroom} isOwn={isOwn} />

            <SectionTitle>Materials</SectionTitle>

            {materials.length > 0 && (
                <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <Input
                        type="search"
                        placeholder="Search by title"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        className="col-span-2"
                    />
                    <Select value={type} onChange={(event) => setType(event.target.value)} aria-label="Type">
                        <option value="">All types</option>
                        {types.map((item) => (
                            <option key={item} value={item}>
                                {item}
                            </option>
                        ))}
                    </Select>
                    <Select value={topic} onChange={(event) => setTopic(event.target.value)} aria-label="Topic">
                        <option value="">All topics</option>
                        {topics.map((item) => (
                            <option key={item} value={item}>
                                {item}
                            </option>
                        ))}
                    </Select>
                </div>
            )}

            {filtered.length === 0 ? (
                <Empty>{materials.length === 0 ? 'No materials shared yet.' : 'No materials match these filters.'}</Empty>
            ) : (
                <Card className="divide-y divide-stone-100 p-0">
                    {filtered.map((material) => (
                        <a
                            key={material.id}
                            href={material.kind === 'file' ? `/materials/${material.id}/download` : material.url}
                            target={material.kind === 'link' ? '_blank' : undefined}
                            rel="noreferrer"
                            className="flex items-center gap-3 px-3 py-3 text-sm hover:bg-stone-50"
                        >
                            <span className="min-w-0 flex-1">
                                <span className="block font-medium">{material.title}</span>
                                <span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-stone-500">
                                    <Badge tone="blue">{material.type}</Badge>
                                    {material.topic && <Badge>{material.topic}</Badge>}
                                    <span>Added {formatDate(material.added_on)}</span>
                                </span>
                                {material.description && (
                                    <span className="mt-1 block text-xs text-stone-600">{material.description}</span>
                                )}
                            </span>
                            <span className="text-right text-xs font-medium whitespace-nowrap text-amber-700">
                                {material.kind === 'file' ? (
                                    <>
                                        Download
                                        <span className="block font-normal text-stone-500">{fileSize(material.file_size)}</span>
                                    </>
                                ) : (
                                    'Open link'
                                )}
                            </span>
                        </a>
                    ))}
                </Card>
            )}
        </Layout>
    );
}
