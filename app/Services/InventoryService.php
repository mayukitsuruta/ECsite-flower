<?php

namespace App\Services;

use App\Models\Flower;
use App\Models\Order;
use App\Models\StockReceipt;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class InventoryService
{
    public const LOW_STOCK = 10;

    /**
     * @param  iterable<int, object>  $lines
     */
    public function consumeLines(iterable $lines): void
    {
        $totals = $this->totalsFromLines($lines);
        $shortages = [];
        $updates = [];

        foreach ($totals as $flowerId => $quantity) {
            $flower = Flower::query()->lockForUpdate()->find($flowerId);

            if (! $flower) {
                continue;
            }

            if ($flower->stock < $quantity) {
                $shortages[] = "{$flower->name}の在庫が不足しています（必要 {$quantity} / 残り {$flower->stock}）。";

                continue;
            }

            $updates[] = [$flower, $quantity];
        }

        if ($shortages !== []) {
            throw ValidationException::withMessages([
                'stock' => implode(' ', $shortages),
            ]);
        }

        foreach ($updates as [$flower, $quantity]) {
            $flower->decrement('stock', $quantity);
        }
    }

    /**
     * @param  iterable<int, object>  $lines
     */
    public function restoreLines(iterable $lines): void
    {
        foreach ($this->totalsFromLines($lines) as $flowerId => $quantity) {
            Flower::query()->whereKey($flowerId)->increment('stock', $quantity);
        }
    }

    public function transition(Order $order, string $status): void
    {
        DB::transaction(function () use ($order, $status) {
            $locked = Order::query()->lockForUpdate()->findOrFail($order->id);

            if ($locked->status === $status) {
                return;
            }

            $locked->load('items');

            if ($locked->stock_tracked && $locked->status !== 'cancelled' && $status === 'cancelled' && $locked->stock_adjusted) {
                $this->restoreLines($locked->items);
                $locked->stock_adjusted = false;
            }

            if ($locked->stock_tracked && $locked->status === 'cancelled' && $status !== 'cancelled' && ! $locked->stock_adjusted) {
                $this->consumeLines($locked->items);
                $locked->stock_adjusted = true;
            }

            $locked->status = $status;
            $locked->save();
        });
    }

    public function receive(Flower $flower, int $quantity, string $receivedOn, ?string $note, ?User $user): StockReceipt
    {
        return DB::transaction(function () use ($flower, $quantity, $receivedOn, $note, $user) {
            $locked = Flower::query()->lockForUpdate()->findOrFail($flower->id);
            $locked->increment('stock', $quantity);

            return StockReceipt::create([
                'flower_id' => $locked->id,
                'user_id' => $user?->id,
                'quantity' => $quantity,
                'received_on' => $receivedOn,
                'note' => $note,
            ]);
        });
    }

    public static function stockLevel(int $stock): string
    {
        if ($stock <= 0) {
            return 'out';
        }

        if ($stock <= self::LOW_STOCK) {
            return 'low';
        }

        return 'ok';
    }

    /**
     * @param  iterable<int, object>  $lines
     * @return array<int, int>
     */
    private function totalsFromLines(iterable $lines): array
    {
        $totals = [];

        foreach ($lines as $line) {
            if ($this->isMessage($line)) {
                continue;
            }

            if (($line->item_type ?? null) === 'bouquet') {
                foreach ($line->bouquet_items ?? [] as $row) {
                    if (! is_array($row) || empty($row['flower_id'])) {
                        continue;
                    }

                    $quantity = (int) ($row['quantity'] ?? 0) * (int) $line->quantity;

                    if ($quantity <= 0) {
                        continue;
                    }

                    $flowerId = (int) $row['flower_id'];
                    $totals[$flowerId] = ($totals[$flowerId] ?? 0) + $quantity;
                }

                continue;
            }

            if (! empty($line->flower_id)) {
                $quantity = (int) $line->quantity;

                if ($quantity <= 0) {
                    continue;
                }

                $flowerId = (int) $line->flower_id;
                $totals[$flowerId] = ($totals[$flowerId] ?? 0) + $quantity;
            }
        }

        ksort($totals);

        return $totals;
    }

    private function isMessage(object $line): bool
    {
        return ($line->item_type ?? null) === 'message_card'
            || ($line->name ?? $line->bouquet_name ?? null) === 'メッセージカード';
    }
}
