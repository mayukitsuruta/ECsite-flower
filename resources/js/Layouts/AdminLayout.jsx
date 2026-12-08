import FlashMessage from '@/Components/FlashMessage';
import { Link, usePage } from '@inertiajs/react';

const nav = [
    { href: () => route('admin.dashboard'), label: '概要', match: 'admin.dashboard' },
    { href: () => route('admin.orders.index'), label: '注文', match: 'admin.orders.*' },
    { href: () => route('admin.inventory.index'), label: '在庫・入荷', match: 'admin.inventory.*' },
];

export default function AdminLayout({ title, children }) {
    const { auth } = usePage().props;

    return (
        <div className="min-h-screen bg-cream-50 text-stone-800">
            <div className="lg:flex">
                <aside className="border-b border-bloom-100 bg-white lg:min-h-screen lg:w-60 lg:shrink-0 lg:border-b-0 lg:border-r">
                    <div className="flex items-center justify-between gap-4 px-4 py-4 lg:block lg:px-6 lg:py-6">
                        <Link href={route('admin.dashboard')} className="block">
                            <p className="text-xs tracking-widest text-bloom-600">ADMIN</p>
                            <p className="font-serif text-xl text-stone-900">Omoi Bouquet</p>
                        </Link>
                        <p className="text-xs text-stone-500 lg:mt-4">{auth.user?.name}</p>
                    </div>
                    <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:block lg:space-y-1 lg:px-3 lg:pb-6">
                        {nav.map((item) => {
                            const active = route().current(item.match);

                            return (
                                <Link
                                    key={item.label}
                                    href={item.href()}
                                    className={`whitespace-nowrap rounded-full px-3 py-2 text-sm lg:block lg:rounded-xl ${
                                        active
                                            ? 'bg-bloom-600 text-white'
                                            : 'text-stone-600 hover:bg-bloom-50'
                                    }`}
                                >
                                    {item.label}
                                </Link>
                            );
                        })}
                    </nav>
                    <div className="hidden space-y-2 px-6 pb-6 text-sm lg:block">
                        <Link href={route('home')} className="block text-stone-500 hover:text-stone-800">
                            ショップを見る
                        </Link>
                        <Link
                            href={route('logout')}
                            method="post"
                            as="button"
                            className="text-stone-500 hover:text-stone-800"
                        >
                            ログアウト
                        </Link>
                    </div>
                </aside>

                <div className="min-w-0 flex-1">
                    <header className="border-b border-bloom-100 bg-white/80">
                        <div className="flex items-center justify-between gap-4 px-4 py-5 sm:px-6">
                            <h1 className="font-serif text-2xl text-stone-900">{title}</h1>
                            <div className="flex items-center gap-4 text-sm lg:hidden">
                                <Link href={route('home')} className="text-stone-500">
                                    ショップ
                                </Link>
                                <Link href={route('logout')} method="post" as="button" className="text-stone-500">
                                    ログアウト
                                </Link>
                            </div>
                        </div>
                    </header>
                    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
                </div>
            </div>
            <FlashMessage />
        </div>
    );
}

export function StatusBadge({ status, labels }) {
    const tones = {
        pending: 'bg-amber-100 text-amber-900',
        confirmed: 'bg-bloom-100 text-bloom-800',
        ready: 'bg-sage-100 text-sage-600',
        completed: 'bg-stone-100 text-stone-600',
        cancelled: 'bg-stone-200 text-stone-500',
    };

    return (
        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${tones[status] ?? tones.pending}`}>
            {labels?.[status] ?? status}
        </span>
    );
}

export function StockBadge({ level, stock }) {
    const tones = {
        out: 'bg-red-100 text-red-800',
        low: 'bg-amber-100 text-amber-900',
        ok: 'bg-sage-100 text-sage-600',
    };
    const labels = {
        out: '在庫切れ',
        low: '残りわずか',
        ok: '十分',
    };

    return (
        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${tones[level] ?? tones.ok}`}>
            {labels[level] ?? '十分'}
            {typeof stock === 'number' ? ` ${stock}` : ''}
        </span>
    );
}

export function Pager({ paginator }) {
    if (!paginator || paginator.last_page <= 1) {
        return null;
    }

    return (
        <div className="mt-6 flex items-center justify-between text-sm text-stone-500">
            <span>
                {paginator.from}–{paginator.to} / {paginator.total}件
            </span>
            <div className="flex gap-2">
                {paginator.prev_page_url ? (
                    <Link href={paginator.prev_page_url} className="rounded-full border border-stone-200 bg-white px-4 py-1.5 hover:bg-bloom-50">
                        前へ
                    </Link>
                ) : (
                    <span className="rounded-full px-4 py-1.5 text-stone-300">前へ</span>
                )}
                {paginator.next_page_url ? (
                    <Link href={paginator.next_page_url} className="rounded-full border border-stone-200 bg-white px-4 py-1.5 hover:bg-bloom-50">
                        次へ
                    </Link>
                ) : (
                    <span className="rounded-full px-4 py-1.5 text-stone-300">次へ</span>
                )}
            </div>
        </div>
    );
}
