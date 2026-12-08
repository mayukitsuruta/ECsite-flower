<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Flower;
use App\Models\StockReceipt;
use App\Services\InventoryService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class InventoryController extends Controller
{
    public function index(Request $request): Response
    {
        $stock = $request->string('stock')->toString();
        $search = trim($request->string('search')->toString());

        if (! in_array($stock, ['all', 'out', 'low', 'ok'], true)) {
            $stock = 'all';
        }

        $flowers = Flower::query()
            ->withMax('receipts as last_received_on', 'received_on')
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($query) use ($search) {
                    $query->where('name', 'like', "%{$search}%")
                        ->orWhere('flower_language', 'like', "%{$search}%");
                });
            })
            ->when($stock === 'out', fn ($query) => $query->where('stock', '<=', 0))
            ->when($stock === 'low', fn ($query) => $query->where('stock', '>', 0)->where('stock', '<=', InventoryService::LOW_STOCK))
            ->when($stock === 'ok', fn ($query) => $query->where('stock', '>', InventoryService::LOW_STOCK))
            ->orderBy('stock')
            ->orderBy('name')
            ->paginate(20)
            ->withQueryString()
            ->through(fn (Flower $flower) => [
                'id' => $flower->id,
                'name' => $flower->name,
                'category' => Flower::categories()[$flower->category] ?? $flower->category,
                'price' => $flower->price,
                'stock' => $flower->stock,
                'level' => InventoryService::stockLevel($flower->stock),
                'is_active' => $flower->is_active,
                'last_received_on' => $flower->last_received_on
                    ? substr((string) $flower->last_received_on, 0, 10)
                    : null,
            ]);

        return Inertia::render('Admin/Inventory/Index', [
            'flowers' => $flowers,
            'stock' => $stock,
            'search' => $search,
            'lowStockThreshold' => InventoryService::LOW_STOCK,
            'summary' => [
                'skuCount' => Flower::query()->count(),
                'outCount' => Flower::query()->where('stock', '<=', 0)->count(),
                'lowCount' => Flower::query()
                    ->where('stock', '>', 0)
                    ->where('stock', '<=', InventoryService::LOW_STOCK)
                    ->count(),
                'stockValue' => (int) Flower::query()->sum(DB::raw('price * stock')),
            ],
            'flowerOptions' => Flower::query()
                ->orderBy('name')
                ->get(['id', 'name', 'stock']),
            'receipts' => StockReceipt::query()
                ->with(['flower:id,name', 'user:id,name'])
                ->latest('received_on')
                ->latest('id')
                ->limit(20)
                ->get()
                ->map(fn (StockReceipt $receipt) => [
                    'id' => $receipt->id,
                    'flower_name' => $receipt->flower?->name ?? '削除された花',
                    'quantity' => $receipt->quantity,
                    'received_on' => $receipt->received_on?->toDateString(),
                    'note' => $receipt->note,
                    'user_name' => $receipt->user?->name,
                ]),
        ]);
    }

    public function store(Request $request, int $flower, InventoryService $inventory): RedirectResponse
    {
        $flower = Flower::query()->findOrFail($flower);

        $validated = $request->validate([
            'quantity' => ['required', 'integer', 'min:1', 'max:9999'],
            'received_on' => ['required', 'date'],
            'note' => ['nullable', 'string', 'max:200'],
        ]);

        $inventory->receive(
            $flower,
            $validated['quantity'],
            $validated['received_on'],
            $validated['note'] ?? null,
            $request->user(),
        );

        return back()->with('success', "{$flower->name}の入荷を記録しました。");
    }
}
