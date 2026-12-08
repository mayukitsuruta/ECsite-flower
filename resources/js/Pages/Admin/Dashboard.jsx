import AdminLayout, { StatusBadge, StockBadge } from '@/Layouts/AdminLayout';
import { formatYen } from '@/Utils/format';
import { Head, Link } from '@inertiajs/react';

export default function Dashboard({
    period,
    periods,
    summary,
    statusCounts,
    ranking,
    recentOrders,
    pickupsToday,
    lowStock,
    receipts,
    statusLabels,
    lowStockThreshold,
}) {
    return (
        <AdminLayout title="店舗の概要">
            <Head title="管理画面" />

            <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <Stat label="本日の売上" value={formatYen(summary.todaySales)} hint="送料込み・キャンセル除く" />
                <Stat label="今月の売上" value={formatYen(summary.monthSales)} hint="送料込み・キャンセル除く" />
                <Stat label="累計売上" value={formatYen(summary.totalSales)} hint="送料込み・キャンセル除く" />
                <Stat
                    label="未対応の注文"
                    value={`${summary.pendingCount}件`}
                    hint={`制作中を含めると ${summary.openCount}件`}
                    href={route('admin.orders.index', { status: 'pending' })}
                />
            </section>

            <section className="mt-3 grid gap-3 sm:grid-cols-2">
                <Stat
                    label="在庫の注意"
                    value={`${summary.outOfStockCount + summary.lowStockCount}点`}
                    hint={`在庫切れ ${summary.outOfStockCount} / 残り${lowStockThreshold}以下 ${summary.lowStockCount}`}
                    href={route('admin.inventory.index', {
                        stock: summary.outOfStockCount > 0 ? 'out' : 'low',
                    })}
                />
                <div className="rounded-2xl border border-bloom-100 bg-white p-4">
                    <p className="text-xs text-stone-500">注文の内訳</p>
                    <ul className="mt-3 flex flex-wrap gap-2">
                        {Object.entries(statusLabels).map(([key, label]) => (
                            <li key={key}>
                                <Link
                                    href={route('admin.orders.index', { status: key })}
                                    className="inline-flex items-center gap-2 rounded-full bg-cream px-3 py-1 text-sm hover:bg-bloom-50"
                                >
                                    {label}
                                    <span className="font-medium">{statusCounts[key] ?? 0}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>

            <section className="mt-8">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <h2 className="font-serif text-xl text-stone-900">売上ランキング</h2>
                        <p className="mt-1 text-sm text-stone-500">
                            {periods[period]} · 注文 {ranking.orderCount}件 · 売上 {formatYen(ranking.sales)}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-1">
                        {Object.entries(periods).map(([key, label]) => (
                            <Link
                                key={key}
                                href={route('admin.dashboard', { period: key })}
                                className={`rounded-full px-3 py-1.5 text-sm ${
                                    period === key
                                        ? 'bg-stone-900 text-white'
                                        : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-bloom-50'
                                }`}
                            >
                                {label}
                            </Link>
                        ))}
                    </div>
                </div>

                <div className="mt-4 grid gap-4 lg:grid-cols-2">
                    <RankingTable
                        title="商品売上"
                        hint="メッセージカードは除きます"
                        rows={ranking.products}
                        quantityLabel="点数"
                        empty="この期間の売上はまだありません。"
                    />
                    <RankingTable
                        title="使われた花材"
                        hint="単品と、オリジナル花束の中身を合算"
                        rows={ranking.materials}
                        quantityLabel="数量"
                        empty="この期間に使われた花材はまだありません。"
                    />
                </div>
            </section>

            <section className="mt-8 grid gap-4 lg:grid-cols-2">
                <Panel
                    title="在庫状況"
                    action={
                        <Link href={route('admin.inventory.index')} className="text-sm text-bloom-700 hover:underline">
                            在庫一覧
                        </Link>
                    }
                >
                    {lowStock.length === 0 ? (
                        <p className="text-sm text-stone-500">
                            在庫切れや残り{lowStockThreshold}以下の商品はありません。
                        </p>
                    ) : (
                        <ul className="divide-y divide-bloom-50">
                            {lowStock.map((flower) => (
                                <li key={flower.id} className="flex items-center justify-between gap-3 py-3">
                                    <div>
                                        <p className="text-sm font-medium">{flower.name}</p>
                                        <p className="text-xs text-stone-500">{flower.category}</p>
                                    </div>
                                    <StockBadge level={flower.level} stock={flower.stock} />
                                </li>
                            ))}
                        </ul>
                    )}
                </Panel>

                <Panel
                    title="入荷状況"
                    action={
                        <Link href={route('admin.inventory.index')} className="text-sm text-bloom-700 hover:underline">
                            入荷を記録
                        </Link>
                    }
                >
                    {receipts.length === 0 ? (
                        <p className="text-sm text-stone-500">入荷の記録はまだありません。</p>
                    ) : (
                        <ul className="divide-y divide-bloom-50">
                            {receipts.map((receipt) => (
                                <li key={receipt.id} className="flex items-start justify-between gap-3 py-3 text-sm">
                                    <div>
                                        <p className="font-medium">{receipt.flower_name}</p>
                                        <p className="text-xs text-stone-500">
                                            {receipt.received_on}
                                            {receipt.note ? ` · ${receipt.note}` : ''}
                                        </p>
                                    </div>
                                    <p className="shrink-0 font-medium text-sage-600">+{receipt.quantity}</p>
                                </li>
                            ))}
                        </ul>
                    )}
                </Panel>
            </section>

            <section className="mt-4 grid gap-4 lg:grid-cols-2">
                <Panel title="本日の受け取り">
                    {pickupsToday.length === 0 ? (
                        <p className="text-sm text-stone-500">本日の受け取り予約はありません。</p>
                    ) : (
                        <OrderList orders={pickupsToday} statusLabels={statusLabels} showPickup />
                    )}
                </Panel>
                <Panel
                    title="最近の注文"
                    action={
                        <Link href={route('admin.orders.index')} className="text-sm text-bloom-700 hover:underline">
                            すべて見る
                        </Link>
                    }
                >
                    {recentOrders.length === 0 ? (
                        <p className="text-sm text-stone-500">注文はまだありません。</p>
                    ) : (
                        <OrderList orders={recentOrders} statusLabels={statusLabels} />
                    )}
                </Panel>
            </section>
        </AdminLayout>
    );
}

function Stat({ label, value, hint, href }) {
    const body = (
        <>
            <p className="text-xs text-stone-500">{label}</p>
            <p className="mt-2 font-serif text-2xl text-stone-900">{value}</p>
            {hint && <p className="mt-1 text-xs text-stone-400">{hint}</p>}
        </>
    );

    if (!href) {
        return <div className="rounded-2xl border border-bloom-100 bg-white p-4">{body}</div>;
    }

    return (
        <Link href={href} className="block rounded-2xl border border-bloom-100 bg-white p-4 transition hover:border-bloom-300">
            {body}
        </Link>
    );
}

function Panel({ title, action, children }) {
    return (
        <section className="rounded-2xl border border-bloom-100 bg-white p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="font-medium text-stone-900">{title}</h2>
                {action}
            </div>
            {children}
        </section>
    );
}

function RankingTable({ title, hint, rows, quantityLabel, empty }) {
    return (
        <div className="overflow-hidden rounded-2xl border border-bloom-100 bg-white">
            <div className="border-b border-bloom-50 px-5 py-4">
                <h3 className="font-medium">{title}</h3>
                <p className="text-xs text-stone-500">{hint}</p>
            </div>
            {rows.length === 0 ? (
                <p className="px-5 py-8 text-sm text-stone-500">{empty}</p>
            ) : (
                <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                        <thead className="text-left text-xs text-stone-500">
                            <tr>
                                <th className="px-5 py-2 font-medium">順位</th>
                                <th className="px-3 py-2 font-medium">名前</th>
                                <th className="px-3 py-2 text-right font-medium">{quantityLabel}</th>
                                <th className="px-5 py-2 text-right font-medium">金額</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((row) => (
                                <tr key={row.name} className="border-t border-bloom-50">
                                    <td className="px-5 py-3 text-stone-400">{row.rank}</td>
                                    <td className="px-3 py-3">{row.name}</td>
                                    <td className="px-3 py-3 text-right">{row.quantity}</td>
                                    <td className="px-5 py-3 text-right">{formatYen(row.revenue)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

function OrderList({ orders, statusLabels, showPickup = false }) {
    return (
        <ul className="divide-y divide-bloom-50">
            {orders.map((order) => (
                <li key={order.id}>
                    <Link href={route('admin.orders.show', order.id)} className="flex items-center justify-between gap-3 py-3 hover:text-bloom-800">
                        <div className="min-w-0">
                            <p className="truncate font-mono text-xs text-bloom-700">{order.order_number}</p>
                            <p className="truncate text-sm">
                                {order.recipient_name}
                                <span className="text-stone-400">
                                    {' '}
                                    · {order.fulfillment_type === 'pickup' ? '店舗受取' : '配送'}
                                </span>
                            </p>
                            <p className="text-xs text-stone-400">
                                {showPickup && order.pickup_at
                                    ? new Date(order.pickup_at).toLocaleString('ja-JP')
                                    : new Date(order.created_at).toLocaleString('ja-JP')}
                                {showPickup && order.pickup_store ? ` · ${order.pickup_store}` : ''}
                            </p>
                        </div>
                        <div className="shrink-0 text-right">
                            <StatusBadge status={order.status} labels={statusLabels} />
                            <p className="mt-1 text-sm">{formatYen(order.total)}</p>
                        </div>
                    </Link>
                </li>
            ))}
        </ul>
    );
}
