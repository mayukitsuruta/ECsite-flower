import AdminLayout, { StatusBadge } from '@/Layouts/AdminLayout';
import { formatYen } from '@/Utils/format';
import { Head, Link, useForm } from '@inertiajs/react';

export default function Show({ order, statusLabels, storeLabels }) {
    const form = useForm({ status: order.status });

    const submit = (e) => {
        e.preventDefault();
        form.patch(route('admin.orders.update', order.id), { preserveScroll: true });
    };

    const customer = order.user?.email?.startsWith('guest-')
        ? `${order.user.name}（ゲスト）`
        : (order.user?.name ?? 'ゲスト');

    return (
        <AdminLayout title="注文の詳細">
            <Head title={`注文 ${order.order_number}`} />

            <Link href={route('admin.orders.index')} className="text-sm text-stone-500 hover:text-stone-800">
                注文一覧へ
            </Link>

            <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
                <div>
                    <p className="font-mono text-bloom-700">{order.order_number}</p>
                    <p className="mt-1 text-sm text-stone-500">
                        {new Date(order.created_at).toLocaleString('ja-JP')}
                    </p>
                </div>
                <StatusBadge status={order.status} labels={statusLabels} />
            </div>

            <form onSubmit={submit} className="mt-6 rounded-2xl border border-bloom-100 bg-white p-5">
                <h2 className="font-medium">ステータス</h2>
                <p className="mt-1 text-sm text-stone-500">
                    {order.stock_tracked
                        ? 'キャンセルにすると、この注文で減らした在庫を戻します。キャンセルから戻すと、もう一度在庫を引きます。'
                        : 'この注文は在庫管理を始める前のものなので、ステータスを変えても在庫数は変わりません。'}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                    <select
                        value={form.data.status}
                        onChange={(e) => form.setData('status', e.target.value)}
                        className="rounded-xl border-stone-300 text-sm focus:border-bloom-400 focus:ring-bloom-400"
                    >
                        {Object.entries(statusLabels).map(([key, label]) => (
                            <option key={key} value={key}>
                                {label}
                            </option>
                        ))}
                    </select>
                    <button
                        type="submit"
                        disabled={form.processing || form.data.status === order.status}
                        className="rounded-full bg-bloom-600 px-5 py-2 text-sm text-white hover:bg-bloom-700 disabled:opacity-50"
                    >
                        更新する
                    </button>
                </div>
                {(form.errors.status || form.errors.stock) && (
                    <p className="mt-3 text-sm text-red-700">{form.errors.status || form.errors.stock}</p>
                )}
            </form>

            <div className="mt-4 grid gap-4 lg:grid-cols-2">
                <section className="rounded-2xl border border-bloom-100 bg-white p-5">
                    <h2 className="font-medium">注文内容</h2>
                    <ul className="mt-4 space-y-3">
                        {order.items.map((item) => (
                            <li key={item.id} className="border-b border-bloom-50 pb-3 last:border-0">
                                <p className="font-medium">{item.name}</p>
                                {item.item_type === 'bouquet' && item.name !== 'メッセージカード' && item.bouquet_items && (
                                    <ul className="mt-1 text-sm text-stone-600">
                                        {item.bouquet_items.map((row, index) => (
                                            <li key={index}>
                                                {row.name} × {row.quantity}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                                {(item.item_type === 'message_card' || item.name === 'メッセージカード') && item.bouquet_items && (
                                    <ul className="mt-1 space-y-1 text-sm text-stone-600">
                                        {item.bouquet_items.map((row, index) => (
                                            <li key={index} className="whitespace-pre-wrap">
                                                {row.text || '（メッセージ未入力）'}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                                <p className="mt-1 text-sm text-bloom-700">
                                    {item.quantity}点 × {formatYen(item.unit_price)} = {formatYen(item.line_total)}
                                </p>
                            </li>
                        ))}
                    </ul>
                    <dl className="mt-4 space-y-1 border-t border-bloom-100 pt-4 text-sm">
                        <div className="flex justify-between">
                            <dt className="text-stone-500">小計</dt>
                            <dd>{formatYen(order.subtotal)}</dd>
                        </div>
                        <div className="flex justify-between text-base font-medium">
                            <dt>合計</dt>
                            <dd>{formatYen(order.total)}</dd>
                        </div>
                    </dl>
                </section>

                <section className="rounded-2xl border border-bloom-100 bg-white p-5">
                    <h2 className="font-medium">お届け</h2>
                    <dl className="mt-4 space-y-3 text-sm">
                        <Field label="注文者" value={customer} />
                        <Field label="メール" value={order.user?.email?.startsWith('guest-') ? '未登録' : order.user?.email} />
                        <Field label="宛名" value={order.recipient_name} />
                        <Field label="電話" value={order.recipient_phone} />
                        <Field label="方法" value={order.fulfillment_type === 'pickup' ? '店舗受け取り' : '配送'} />
                        {order.pickup_store && (
                            <Field label="店舗" value={storeLabels[order.pickup_store] ?? order.pickup_store} />
                        )}
                        {order.pickup_at && (
                            <Field label="受取日時" value={new Date(order.pickup_at).toLocaleString('ja-JP')} />
                        )}
                        {order.delivery_address && <Field label="住所" value={order.delivery_address} />}
                        {order.message_card && <Field label="メッセージ" value={order.message_card} />}
                        {order.notes && <Field label="備考" value={order.notes} />}
                    </dl>
                </section>
            </div>
        </AdminLayout>
    );
}

function Field({ label, value }) {
    if (!value) {
        return null;
    }

    return (
        <div>
            <dt className="text-stone-500">{label}</dt>
            <dd className="whitespace-pre-wrap">{value}</dd>
        </div>
    );
}
