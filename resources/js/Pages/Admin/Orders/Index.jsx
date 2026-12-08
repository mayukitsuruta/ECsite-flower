import AdminLayout, { Pager, StatusBadge } from '@/Layouts/AdminLayout';
import { formatYen } from '@/Utils/format';
import { Head, Link } from '@inertiajs/react';

export default function Index({ orders, status, statusLabels, statusCounts }) {
    const filters = [{ key: '', label: 'すべて' }, ...Object.entries(statusLabels).map(([key, label]) => ({ key, label }))];
    const total = Object.values(statusCounts).reduce((sum, count) => sum + Number(count), 0);

    return (
        <AdminLayout title="注文">
            <Head title="注文管理" />

            <div className="flex flex-wrap gap-2">
                {filters.map((filter) => {
                    const count = filter.key === '' ? total : Number(statusCounts[filter.key] ?? 0);
                    const active = status === filter.key;

                    return (
                        <Link
                            key={filter.key || 'all'}
                            href={filter.key ? route('admin.orders.index', { status: filter.key }) : route('admin.orders.index')}
                            className={`rounded-full px-3 py-1.5 text-sm ${
                                active ? 'bg-stone-900 text-white' : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-bloom-50'
                            }`}
                        >
                            {filter.label}
                            <span className="ml-1 opacity-70">{count}</span>
                        </Link>
                    );
                })}
            </div>

            <div className="mt-4 overflow-hidden rounded-2xl border border-bloom-100 bg-white">
                {orders.data.length === 0 ? (
                    <p className="px-5 py-12 text-center text-sm text-stone-500">該当する注文はありません。</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full text-sm">
                            <thead className="border-b border-bloom-50 text-left text-xs text-stone-500">
                                <tr>
                                    <th className="px-5 py-3 font-medium">注文</th>
                                    <th className="px-3 py-3 font-medium">受け取り</th>
                                    <th className="px-3 py-3 font-medium">方法</th>
                                    <th className="px-3 py-3 font-medium">状態</th>
                                    <th className="px-5 py-3 text-right font-medium">合計</th>
                                </tr>
                            </thead>
                            <tbody>
                                {orders.data.map((order) => (
                                    <tr key={order.id} className="border-t border-bloom-50">
                                        <td className="px-5 py-3">
                                            <Link href={route('admin.orders.show', order.id)} className="font-mono text-xs text-bloom-700 hover:underline">
                                                {order.order_number}
                                            </Link>
                                            <p className="text-xs text-stone-400">
                                                {new Date(order.created_at).toLocaleString('ja-JP')} · {order.items_count}点
                                            </p>
                                        </td>
                                        <td className="px-3 py-3">
                                            <p>{order.recipient_name}</p>
                                            <p className="text-xs text-stone-400">{order.customer_name}</p>
                                        </td>
                                        <td className="px-3 py-3 text-stone-600">
                                            {order.fulfillment_type === 'pickup' ? '店舗受取' : '配送'}
                                        </td>
                                        <td className="px-3 py-3">
                                            <StatusBadge status={order.status} labels={statusLabels} />
                                        </td>
                                        <td className="px-5 py-3 text-right">{formatYen(order.total)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            <Pager paginator={orders} />
        </AdminLayout>
    );
}
