<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Flower;
use App\Models\Order;
use App\Models\StockReceipt;
use App\Services\InventoryService;
use App\Services\SalesReport;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request, SalesReport $sales): Response
    {
        $period = $request->string('period')->toString();

        if (! in_array($period, ['today', 'week', 'month', 'all'], true)) {
            $period = 'all';
        }

        $activeOrders = Order::query()->where('status', '!=', 'cancelled');

        return Inertia::render('Admin/Dashboard', [
            'period' => $period,
            'periods' => [
                'today' => '今日',
                'week' => '7日間',
                'month' => '今月',
                'all' => '全期間',
            ],
            'summary' => [
                'todaySales' => (int) (clone $activeOrders)->whereDate('created_at', today())->sum('total'),
                'monthSales' => (int) (clone $activeOrders)->where('created_at', '>=', now()->startOfMonth())->sum('total'),
                'totalSales' => (int) (clone $activeOrders)->sum('total'),
                'pendingCount' => Order::query()->where('status', 'pending')->count(),
                'openCount' => Order::query()->whereIn('status', ['pending', 'confirmed', 'ready'])->count(),
                'lowStockCount' => Flower::query()
                    ->where('stock', '>', 0)
                    ->where('stock', '<=', InventoryService::LOW_STOCK)
                    ->count(),
                'outOfStockCount' => Flower::query()->where('stock', '<=', 0)->count(),
            ],
            'statusCounts' => Order::query()
                ->selectRaw('status, COUNT(*) as aggregate')
                ->groupBy('status')
                ->pluck('aggregate', 'status'),
            'ranking' => $sales->ranking($period),
            'recentOrders' => Order::query()
                ->with('user:id,name,email')
                ->latest()
                ->limit(8)
                ->get()
                ->map(fn (Order $order) => $this->orderRow($order)),
            'pickupsToday' => Order::query()
                ->with('user:id,name,email')
                ->where('fulfillment_type', 'pickup')
                ->whereDate('pickup_at', today())
                ->whereNotIn('status', ['cancelled', 'completed'])
                ->orderBy('pickup_at')
                ->get()
                ->map(fn (Order $order) => [
                    ...$this->orderRow($order),
                    'pickup_at' => $order->pickup_at?->toIso8601String(),
                    'pickup_store' => Order::storeLabels()[$order->pickup_store] ?? $order->pickup_store,
                ]),
            'lowStock' => Flower::query()
                ->where('stock', '<=', InventoryService::LOW_STOCK)
                ->orderBy('stock')
                ->orderBy('name')
                ->limit(8)
                ->get(['id', 'name', 'stock', 'category'])
                ->map(fn (Flower $flower) => [
                    'id' => $flower->id,
                    'name' => $flower->name,
                    'stock' => $flower->stock,
                    'category' => Flower::categories()[$flower->category] ?? $flower->category,
                    'level' => InventoryService::stockLevel($flower->stock),
                ]),
            'receipts' => StockReceipt::query()
                ->with(['flower:id,name', 'user:id,name'])
                ->latest('received_on')
                ->latest('id')
                ->limit(6)
                ->get()
                ->map(fn (StockReceipt $receipt) => [
                    'id' => $receipt->id,
                    'flower_name' => $receipt->flower?->name ?? '削除された花',
                    'quantity' => $receipt->quantity,
                    'received_on' => $receipt->received_on?->toDateString(),
                    'note' => $receipt->note,
                    'user_name' => $receipt->user?->name,
                ]),
            'statusLabels' => Order::statusLabels(),
            'lowStockThreshold' => InventoryService::LOW_STOCK,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function orderRow(Order $order): array
    {
        return [
            'id' => $order->id,
            'order_number' => $order->order_number,
            'status' => $order->status,
            'total' => $order->total,
            'fulfillment_type' => $order->fulfillment_type,
            'recipient_name' => $order->recipient_name,
            'created_at' => $order->created_at?->toIso8601String(),
            'customer_name' => $order->user?->name,
        ];
    }
}
