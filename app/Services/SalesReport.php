<?php

namespace App\Services;

use App\Models\Flower;
use App\Models\Order;
use App\Models\OrderItem;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;

class SalesReport
{
    /**
     * @return array{
     *     orderCount: int,
     *     sales: int,
     *     products: list<array{rank: int, name: string, quantity: int, revenue: int}>,
     *     materials: list<array{rank: int, name: string, quantity: int, revenue: int}>
     * }
     */
    public function ranking(string $period): array
    {
        $items = OrderItem::query()
            ->whereHas('order', function (Builder $query) use ($period) {
                $query->where('status', '!=', 'cancelled');
                $this->constrainPeriod($query, $period);
            })
            ->get();

        $orderQuery = Order::query()->where('status', '!=', 'cancelled');
        $this->constrainPeriod($orderQuery, $period);

        $flowerIds = [];

        foreach ($items as $item) {
            if ($this->isMessage($item)) {
                continue;
            }

            if ($item->item_type === 'bouquet') {
                foreach ($item->bouquet_items ?? [] as $row) {
                    if (is_array($row) && ! empty($row['flower_id'])) {
                        $flowerIds[] = (int) $row['flower_id'];
                    }
                }
            } elseif ($item->flower_id) {
                $flowerIds[] = (int) $item->flower_id;
            }
        }

        $flowers = Flower::query()
            ->whereIn('id', array_values(array_unique($flowerIds)))
            ->get()
            ->keyBy('id');

        $products = [];
        $materials = [];

        foreach ($items as $item) {
            if ($this->isMessage($item)) {
                continue;
            }

            $productKey = $item->name;
            $products[$productKey] ??= ['name' => $item->name, 'quantity' => 0, 'revenue' => 0];
            $products[$productKey]['quantity'] += (int) $item->quantity;
            $products[$productKey]['revenue'] += (int) $item->line_total;

            if ($item->item_type === 'bouquet') {
                foreach ($item->bouquet_items ?? [] as $row) {
                    if (! is_array($row) || empty($row['flower_id'])) {
                        continue;
                    }

                    $quantity = (int) ($row['quantity'] ?? 0) * (int) $item->quantity;

                    if ($quantity <= 0) {
                        continue;
                    }

                    $flowerId = (int) $row['flower_id'];
                    $name = $flowers->get($flowerId)?->name ?? ($row['name'] ?? '花');
                    $revenue = (int) ($row['unit_price'] ?? 0) * $quantity;
                    $materials[$flowerId] ??= ['name' => $name, 'quantity' => 0, 'revenue' => 0];
                    $materials[$flowerId]['quantity'] += $quantity;
                    $materials[$flowerId]['revenue'] += $revenue;
                }

                continue;
            }

            if (! $item->flower_id) {
                continue;
            }

            $flower = $flowers->get($item->flower_id);

            if ($flower && $flower->category === 'bouquet') {
                continue;
            }

            $flowerId = (int) $item->flower_id;
            $materials[$flowerId] ??= [
                'name' => $flower?->name ?? $item->name,
                'quantity' => 0,
                'revenue' => 0,
            ];
            $materials[$flowerId]['quantity'] += (int) $item->quantity;
            $materials[$flowerId]['revenue'] += (int) $item->line_total;
        }

        return [
            'orderCount' => (int) $orderQuery->count(),
            'sales' => (int) $orderQuery->sum('total'),
            'products' => $this->rank($products, 'revenue'),
            'materials' => $this->rank($materials, 'quantity'),
        ];
    }

    private function constrainPeriod(Builder $query, string $period): void
    {
        match ($period) {
            'today' => $query->whereDate('created_at', Carbon::today()),
            'week' => $query->where('created_at', '>=', Carbon::today()->subDays(6)),
            'month' => $query->where('created_at', '>=', Carbon::now()->startOfMonth()),
            default => null,
        };
    }

    /**
     * @param  array<int|string, array{name: string, quantity: int, revenue: int}>  $rows
     * @return list<array{rank: int, name: string, quantity: int, revenue: int}>
     */
    private function rank(array $rows, string $primary): array
    {
        $sorted = array_values($rows);

        usort($sorted, function (array $a, array $b) use ($primary) {
            $secondary = $primary === 'revenue' ? 'quantity' : 'revenue';

            return [$b[$primary], $b[$secondary], $a['name']]
                <=> [$a[$primary], $a[$secondary], $b['name']];
        });

        return array_map(function (array $row, int $index) {
            return [
                'rank' => $index + 1,
                'name' => $row['name'],
                'quantity' => $row['quantity'],
                'revenue' => $row['revenue'],
            ];
        }, array_slice($sorted, 0, 10), array_keys(array_slice($sorted, 0, 10)));
    }

    private function isMessage(OrderItem $item): bool
    {
        return $item->item_type === 'message_card' || $item->name === 'メッセージカード';
    }
}
