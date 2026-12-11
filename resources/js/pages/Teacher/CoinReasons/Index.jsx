import { router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import Layout from '../../../components/Layout';
import { Badge, Button, Card, Coins, Empty, Field, Input, SectionTitle } from '../../../components/ui';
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
            <form onSubmit={save} className="grid grid-cols-3 gap-2 px-3 py-3">
                <Field className="col-span-2" error={form.errors.label}>
                    <Input value={form.data.label} onChange={(event) => form.setData('label', event.target.value)} required />
                </Field>
                <Field error={form.errors.amount}>
                    <Input
                        type="number"
                        value={form.data.amount}
                        onChange={(event) => form.setData('amount', event.target.value)}
                        required
                    />
                </Field>
                <div className="col-span-3 flex gap-2">
                    <Button type="submit" size="sm" disabled={form.processing}>
                        Save
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
                        Cancel
                    </Button>
                </div>
            </form>
        );
    }

    return (
        <div className={cx('flex items-center gap-3 px-3 py-2.5 text-sm', !reason.is_active && 'bg-stone-50 text-stone-400')}>
            <span className="min-w-0 flex-1 truncate font-medium">{reason.label}</span>
            {!reason.is_active && <Badge>Retired</Badge>}
            <Coins amount={reason.amount} />
            <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
                Edit
            </Button>
            <Button variant="ghost" size="sm" onClick={toggleActive}>
                {reason.is_active ? 'Retire' : 'Restore'}
            </Button>
        </div>
    );
}

export default function Index({ reasons }) {
    const form = useForm({ label: '', amount: '' });

    const create = (event) => {
        event.preventDefault();
        form.post('/teacher/coin-reasons', {
            preserveScroll: true,
            onSuccess: () => form.reset(),
        });
    };

    return (
        <Layout title="Coin presets">
            <SectionTitle>Coin presets</SectionTitle>
            <p className="mb-4 text-sm text-stone-500">
                One-tap reasons for giving or taking coins. Use a minus amount for deductions. Retired presets stay on
                past entries but are no longer offered.
            </p>

            <Card className="mb-6">
                <form onSubmit={create} className="grid grid-cols-3 gap-3 sm:grid-cols-6">
                    <Field label="Reason" error={form.errors.label} className="col-span-3 sm:col-span-3">
                        <Input
                            value={form.data.label}
                            onChange={(event) => form.setData('label', event.target.value)}
                            placeholder="Finished homework"
                            required
                        />
                    </Field>
                    <Field label="Coins" error={form.errors.amount} className="col-span-1 sm:col-span-1">
                        <Input
                            type="number"
                            value={form.data.amount}
                            onChange={(event) => form.setData('amount', event.target.value)}
                            placeholder="2"
                            required
                        />
                    </Field>
                    <div className="col-span-2 flex items-end sm:col-span-2">
                        <Button type="submit" className="w-full" disabled={form.processing}>
                            Add preset
                        </Button>
                    </div>
                </form>
            </Card>

            {reasons.length === 0 ? (
                <Empty>No presets yet.</Empty>
            ) : (
                <Card className="divide-y divide-stone-100 p-0">
                    {reasons.map((reason) => (
                        <Reason key={reason.id} reason={reason} />
                    ))}
                </Card>
            )}
        </Layout>
    );
}
