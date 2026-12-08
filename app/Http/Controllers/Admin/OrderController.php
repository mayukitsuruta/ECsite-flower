<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\InventoryService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class OrderController extends Controller
{
    public function index(Request $request): Response
    {
        $status = $request->string('status')->toString();

        if (! array_key_exists($status, Order::statusLabels())) {
            $status = '';
        }

        $orders = Order::query()
            ->with('user:id,name,email')
            ->withCount('items')
            ->when($status !== '', fn ($query) => $query->where('status', $status))
            ->latest()
            ->paginate(15)
            ->withQueryString()
            ->through(fn (Order $order) => [
                'id' => $order->id,
                'order_number' => $order->order_number,
                'status' => $order->status,
                'total' => $order->total,
                'fulfillment_type' => $order->fulfillment_type,
                'recipient_name' => $order->recipient_name,
                'customer_name' => $order->user?->name,
                'items_count' => $order->items_count,
                'created_at' => $order->created_at?->toIso8601String(),
                'pickup_at' => $order->pickup_at?->toIso8601String(),
            ]);

        return Inertia::render('Admin/Orders/Index', [
            'orders' => $orders,
            'status' => $status,
            'statusLabels' => Order::statusLabels(),
            'statusCounts' => Order::query()
                ->selectRaw('status, COUNT(*) as aggregate')
                ->groupBy('status')
                ->pluck('aggregate', 'status'),
        ]);
    }

    public function show(Order $order): Response
    {
        $order->load(['items.flower:id,name', 'user:id,name,email']);

        return Inertia::render('Admin/Orders/Show', [
            'order' => $order,
            'statusLabels' => Order::statusLabels(),
            'storeLabels' => Order::storeLabels(),
        ]);
    }

    public function update(Request $request, Order $order, InventoryService $inventory): RedirectResponse
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in(array_keys(Order::statusLabels()))],
        ]);

        $inventory->transition($order, $validated['status']);

        return back()->with('success', '注文ステータスを更新しました。');
    }
}
