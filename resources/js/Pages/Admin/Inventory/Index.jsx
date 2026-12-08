import AdminLayout, { Pager, StockBadge } from '@/Layouts/AdminLayout';
import { formatYen } from '@/Utils/format';
import { Head, Link, router, useForm } from '@inertiajs/react';

const filters = [
    { key: 'all', label: 'すべて' },
    { key: 'out', label: '在庫切れ' },
    { key: 'low', label: '残りわずか' },
    { key: 'ok', label: '十分' },
];

export default function Index({ flowers, stock, search, lowStockThreshold, summary, flowerOptions, receipts }) {
    const form = useForm({
        flower_id: flowerOptions[0]?.id ?? '',
        quantity: 10,
        received_on: new Date().toISOString().slice(0, 10),
        note: '',
    });

    const submit = (e) => {
        e.preventDefault();
        form.post(route('admin.inventory.receipts.store', form.data.flower_id), {
            preserveScroll: true,
            onSuccess: () => form.reset('note'),
        });
    };

    const applySearch = (e) => {
        e.preventDefault();
        const query = new FormData(e.currentTarget).get('search');
        router.get(
            route('admin.inventory.index'),
            { stock, search: query || undefined },
            { preserveState: true, replace: true },
        );
    };

    return (
        <AdminLayout title="在庫・入荷">
            <Head title="在庫・入荷" />

            <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <Summary label="商品数" value={`${summary.skuCount}点`} />
                <Summary label="在庫切れ" value={`${summary.outCount}点`} />
                <Summary label={`残り${lowStockThreshold}以下`} value={`${summary.lowCount}点`} />
                <Summary label="在庫金額" value={formatYen(summary.stockValue)} />
            </section>

            <form id="receipt-form" onSubmit={submit} className="mt-6 rounded-2xl border border-bloom-100 bg-white p-5">
                <h2 className="font-medium">入荷を記録</h2>
                <p className="mt-1 text-sm text-stone-500">記録すると在庫数に加算されます。</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    <label className="block text-sm lg:col-span-2">
                        <span className="text-stone-500">花・花束</span>
                        <select
                            value={form.data.flower_id}
                            onChange={(e) => form.setData('flower_id', Number(e.target.value))}
                            className="mt-1 w-full rounded-xl border-stone-300 text-sm focus:border-bloom-400 focus:ring-bloom-400"
                        >
                            {flowerOptions.map((flower) => (
                                <option key={flower.id} value={flower.id}>
                                    {flower.name}（残り {flower.stock}）
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="block text-sm">
                        <span className="text-stone-500">数量</span>
                        <input
                            type="number"
                            min="1"
                            max="9999"
                            value={form.data.quantity}
                            onChange={(e) => form.setData('quantity', e.target.value)}
                            className="mt-1 w-full rounded-xl border-stone-300 text-sm focus:border-bloom-400 focus:ring-bloom-400"
                        />
                    </label>
                    <label className="block text-sm">
                        <span className="text-stone-500">入荷日</span>
                        <input
                            type="date"
                            value={form.data.received_on}
                            onChange={(e) => form.setData('received_on', e.target.value)}
                            className="mt-1 w-full rounded-xl border-stone-300 text-sm focus:border-bloom-400 focus:ring-bloom-400"
                        />
                    </label>
                    <label className="block text-sm">
                        <span className="text-stone-500">メモ</span>
                        <input
                            type="text"
                            value={form.data.note}
                            onChange={(e) => form.setData('note', e.target.value)}
                            placeholder="市場、生産者など"
                            className="mt-1 w-full rounded-xl border-stone-300 text-sm focus:border-bloom-400 focus:ring-bloom-400"
                        />
                    </label>
                </div>
                {(form.errors.quantity || form.errors.received_on || form.errors.note) && (
                    <p className="mt-3 text-sm text-red-700">
                        {form.errors.quantity || form.errors.received_on || form.errors.note}
                    </p>
                )}
                <button
                    type="submit"
                    disabled={form.processing || !form.data.flower_id}
                    className="mt-4 rounded-full bg-bloom-600 px-5 py-2 text-sm text-white hover:bg-bloom-700 disabled:opacity-50"
                >
                    入荷を記録する
                </button>
            </form>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                    {filters.map((filter) => (
                        <Link
                            key={filter.key}
                            href={route('admin.inventory.index', {
                                stock: filter.key,
                                search: search || undefined,
                            })}
                            className={`rounded-full px-3 py-1.5 text-sm ${
                                stock === filter.key
                                    ? 'bg-stone-900 text-white'
                                    : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-bloom-50'
                            }`}
                        >
                            {filter.label}
                        </Link>
                    ))}
                </div>
                <form onSubmit={applySearch} className="flex gap-2">
                    <input
                        type="search"
                        name="search"
                        defaultValue={search}
                        placeholder="名前・花言葉"
                        className="w-44 rounded-full border-stone-300 text-sm focus:border-bloom-400 focus:ring-bloom-400"
                    />
                    <button type="submit" className="rounded-full bg-stone-900 px-4 py-2 text-sm text-white">
                        検索
                    </button>
                </form>
            </div>

            <div className="mt-4 overflow-hidden rounded-2xl border border-bloom-100 bg-white">
                {flowers.data.length === 0 ? (
                    <p className="px-5 py-12 text-center text-sm text-stone-500">該当する商品はありません。</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full text-sm">
                            <thead className="border-b border-bloom-50 text-left text-xs text-stone-500">
                                <tr>
                                    <th className="px-5 py-3 font-medium">商品</th>
                                    <th className="px-3 py-3 font-medium">分類</th>
                                    <th className="px-3 py-3 text-right font-medium">価格</th>
                                    <th className="px-3 py-3 font-medium">在庫</th>
                                    <th className="px-3 py-3 font-medium">最終入荷</th>
                                    <th className="px-5 py-3 font-medium" />
                                </tr>
                            </thead>
                            <tbody>
                                {flowers.data.map((flower) => (
                                    <tr key={flower.id} className="border-t border-bloom-50">
                                        <td className="px-5 py-3">
                                            <p className="font-medium">{flower.name}</p>
                                            {!flower.is_active && <p className="text-xs text-stone-400">非公開</p>}
                                        </td>
                                        <td className="px-3 py-3 text-stone-600">{flower.category}</td>
                                        <td className="px-3 py-3 text-right">{formatYen(flower.price)}</td>
                                        <td className="px-3 py-3">
                                            <StockBadge level={flower.level} stock={flower.stock} />
                                        </td>
                                        <td className="px-3 py-3 text-stone-500">{flower.last_received_on ?? '—'}</td>
                                        <td className="px-5 py-3 text-right">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    form.setData('flower_id', flower.id);
                                                    document.getElementById('receipt-form')?.scrollIntoView({ behavior: 'smooth' });
                                                }}
                                                className="text-sm text-bloom-700 hover:underline"
                                            >
                                                入荷
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
            <Pager paginator={flowers} />

            <section className="mt-8 rounded-2xl border border-bloom-100 bg-white p-5">
                <h2 className="font-medium">最近の入荷</h2>
                {receipts.length === 0 ? (
                    <p className="mt-4 text-sm text-stone-500">入荷の記録はまだありません。</p>
                ) : (
                    <ul className="mt-3 divide-y divide-bloom-50">
                        {receipts.map((receipt) => (
                            <li key={receipt.id} className="flex items-start justify-between gap-3 py-3 text-sm">
                                <div>
                                    <p className="font-medium">{receipt.flower_name}</p>
                                    <p className="text-xs text-stone-500">
                                        {receipt.received_on}
                                        {receipt.user_name ? ` · ${receipt.user_name}` : ''}
                                        {receipt.note ? ` · ${receipt.note}` : ''}
                                    </p>
                                </div>
                                <p className="font-medium text-sage-600">+{receipt.quantity}</p>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </AdminLayout>
    );
}

function Summary({ label, value }) {
    return (
        <div className="rounded-2xl border border-bloom-100 bg-white p-4">
            <p className="text-xs text-stone-500">{label}</p>
            <p className="mt-2 font-serif text-2xl text-stone-900">{value}</p>
        </div>
    );
}
