import { router, useForm } from '@inertiajs/react';
import { Archive, ArchiveRestore, ChevronDown, Pencil, Plus, Sparkles, TrendingDown, TrendingUp, X } from 'lucide-react';
import { useState } from 'react';
import Layout from '../../../components/Layout';
import { Button, Card, Coins, Empty, Field, Input, PageHeader, SectionTitle } from '../../../components/ui';
import { cx } from '../../../lib/format';

function Reason({ reason }) {
    const [editing, setEditing] = useState(false);
    const form = useForm({ label: reason.label, amount: reason.amount });

    const save = (event) => {
        event.preventDefault();
        form.put(`/teacher/coin-reasons/${reason.id}`, {
            preserveScroll: true,
            onSuccess: () => setEditing(false),
        });
    };

    const toggleActive = () => {
        router.put(
            `/teacher/coin-reasons/${reason.id}`,
            { label: reason.label, amount: reason.amount, is_active: !reason.is_active },
            { preserveScroll: true },
        );
    };

    if (editing) {
        return (
            <form onSubmit={save} className="grid grid-cols-3 gap-3 px-3 py-3 sm:px-4">
                <Field label="Reason" className="col-span-2" error={form.errors.label}>
                    <Input value={form.data.label} onChange={(event) => form.setData('label', event.target.value)} required />
                </Field>
                <Field label="Coins" error={form.errors.amount}>
                    <Input
                        type="number"
                        value={form.data.amount}
                        onChange={(event) => form.setData('amount', event.target.value)}
                        required
                    />
                </Field>
                <div className="col-span-3 flex gap-2">
                    <Button type="submit" size="sm" disabled={form.processing}>
                        Save changes
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
                        Discard changes
                    </Button>
                </div>
            </form>
        );
    }

    return (
        <div className={cx('flex items-center gap-3 px-3 py-2 text-sm sm:px-4', !reason.is_active && 'text-stone-600')}>
            <Coins amount={reason.amount} icon className="w-12 shrink-0" />
            <span className="min-w-0 flex-1 truncate font-medium">{reason.label}</span>
            <Button
                variant="ghost"
                size="icon"
                aria-label={`Edit ${reason.label}`}
                title="Edit"
                onClick={() => setEditing(true)}
            >
                <Pencil aria-hidden="true" className="size-4" />
            </Button>
            <Button
                variant="ghost"
                size="icon"
                aria-label={reason.is_active ? `Retire ${reason.label}` : `Restore ${reason.label}`}
                title={reason.is_active ? 'Retire' : 'Restore'}
                onClick={toggleActive}
            >
                {reason.is_active ? (
                    <Archive aria-hidden="true" className="size-4" />
                ) : (
                    <ArchiveRestore aria-hidden="true" className="size-4" />
                )}
            </Button>
        </div>
    );
}

function ReasonGroup({ title, icon, reasons, empty }) {
    return (
        <section>
            <SectionTitle icon={icon}>
                {title} <span className="font-normal text-stone-600">· {reasons.length}</span>
            </SectionTitle>
            {reasons.length === 0 ? (
                <p className="rounded-card border border-dashed border-stone-300 px-4 py-6 text-center text-sm text-stone-600">
                    {empty}
                </p>
            ) : (
                <Card className="divide-y divide-stone-100 p-0">
                    {reasons.map((reason) => (
                        <Reason key={reason.id} reason={reason} />
                    ))}
                </Card>
            )}
        </section>
    );
}

function CreateForm({ onDone }) {
    const form = useForm({ label: '', amount: '' });

    const create = (event) => {
        event.preventDefault();
        form.post('/teacher/coin-reasons', {
            preserveScroll: true,
            onSuccess: () => form.reset(),
        });
    };

    return (
        <form onSubmit={create} className="grid grid-cols-3 gap-3 sm:grid-cols-6">
            <Field label="Reason" error={form.errors.label} className="col-span-3">
                <Input
                    value={form.data.label}
                    onChange={(event) => form.setData('label', event.target.value)}
                    placeholder="Finished homework"
                    autoFocus
                    required
                />
            </Field>
            <Field label="Coins" error={form.errors.amount} hint="Minus for a deduction." className="col-span-1">
                <Input
                    type="number"
                    value={form.data.amount}
                    onChange={(event) => form.setData('amount', event.target.value)}
                    placeholder="2"
                    required
                />
            </Field>
            <div className="col-span-2 flex items-start gap-2 sm:pt-6">
                <Button type="submit" className="flex-1" disabled={form.processing}>
                    Add preset
                </Button>
                <Button variant="ghost" onClick={onDone}>
                    Discard
                </Button>
            </div>
        </form>
    );
}

export default function Index({ reasons }) {
    const [creating, setCreating] = useState(false);

    const active = reasons.filter((reason) => reason.is_active);
    const retired = reasons.filter((reason) => !reason.is_active);
    const gains = active.filter((reason) => reason.amount >= 0).sort((a, b) => b.amount - a.amount);
    const deductions = active.filter((reason) => reason.amount < 0).sort((a, b) => a.amount - b.amount);

    const newButton = !creating && (
        <Button onClick={() => setCreating(true)}>
            <Plus aria-hidden="true" className="size-4" />
            New preset
        </Button>
    );

    return (
        <Layout title="Coin presets">
            <PageHeader
                title="Coin presets"
                description="One-tap reasons for giving or taking coins in class. Retired presets stay on past entries but are no longer offered."
                actions={newButton}
            />

            {creating && (
                <Card className="mb-6">
                    <div className="mb-3 flex items-center justify-between">
                        <h2 className="font-semibold">New preset</h2>
                        <Button variant="ghost" size="icon" aria-label="Close" onClick={() => setCreating(false)}>
                            <X aria-hidden="true" className="size-4" />
                        </Button>
                    </div>
                    <CreateForm onDone={() => setCreating(false)} />
                </Card>
            )}

            {reasons.length === 0 ? (
                <Empty
                    icon={Sparkles}
                    title="No presets yet"
                    action={
                        !creating && (
                            <Button onClick={() => setCreating(true)}>
                                <Plus aria-hidden="true" className="size-4" />
                                Add your first preset
                            </Button>
                        )
                    }
                >
                    Presets such as "Finished homework +2" or "Late to class -1" let you give coins with one tap.
                </Empty>
            ) : (
                <div className="space-y-8">
                    <div className="grid gap-8 md:grid-cols-2">
                        <ReasonGroup
                            title="Gains"
                            icon={TrendingUp}
                            reasons={gains}
                            empty="No presets that give coins."
                        />
                        <ReasonGroup
                            title="Deductions"
                            icon={TrendingDown}
                            reasons={deductions}
                            empty="No presets that take coins away."
                        />
                    </div>

                    {retired.length > 0 && (
                        <details className="group">
                            <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 text-sm font-medium text-stone-700 hover:text-stone-950">
                                <ChevronDown
                                    aria-hidden="true"
                                    className="size-4 transition group-open:rotate-180"
                                />
                                Retired presets ({retired.length})
                            </summary>
                            <Card className="mt-2 divide-y divide-stone-100 bg-stone-50 p-0">
                                {retired.map((reason) => (
                                    <Reason key={reason.id} reason={reason} />
                                ))}
                            </Card>
                        </details>
                    )}
                </div>
            )}
        </Layout>
    );
}
