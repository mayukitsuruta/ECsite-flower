<?php

namespace Tests\Feature\Admin;

use App\Models\Flower;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AdminDashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_login(): void
    {
        $this->get(route('admin.dashboard'))->assertRedirect(route('login'));
    }

    public function test_customers_cannot_open_the_admin_screen(): void
    {
        $customer = User::factory()->create();

        $this->actingAs($customer)->get(route('admin.dashboard'))->assertForbidden();
        $this->actingAs($customer)->get(route('admin.orders.index'))->assertForbidden();
        $this->actingAs($customer)->get(route('admin.inventory.index'))->assertForbidden();
    }

    public function test_admin_can_see_sales_ranking_and_stock_alerts(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $popular = $this->flower('人気の花束', 'popular-bouquet', 'bouquet', 4800, 4);
        $rose = $this->flower('赤バラ（1本）', 'red-rose', 'rose', 800, 3);

        $first = $this->order($admin, 4800, now());
        OrderItem::create([
            'order_id' => $first->id,
            'item_type' => 'flower',
            'flower_id' => $popular->id,
            'name' => $popular->name,
            'quantity' => 1,
            'unit_price' => 4800,
            'line_total' => 4800,
        ]);

        $second = $this->order($admin, 2400, now()->subDay());
        OrderItem::create([
            'order_id' => $second->id,
            'item_type' => 'bouquet',
            'name' => '想いの花束',
            'bouquet_items' => [[
                'flower_id' => $rose->id,
                'name' => $rose->name,
                'quantity' => 3,
                'unit_price' => 800,
            ]],
            'quantity' => 1,
            'unit_price' => 2400,
            'line_total' => 2400,
        ]);

        $this->actingAs($admin)
            ->get(route('admin.dashboard', ['period' => 'all']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Dashboard')
                ->where('ranking.products.0.name', '人気の花束')
                ->where('ranking.products.0.revenue', 4800)
                ->where('ranking.materials.0.name', '赤バラ（1本）')
                ->where('ranking.materials.0.quantity', 3)
                ->where('summary.outOfStockCount', 0)
                ->where('lowStock.0.name', '赤バラ（1本）')
                ->where('summary.totalSales', 7200));
    }

    public function test_recording_a_receipt_increases_stock(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $flower = $this->flower('かすみ草', 'baby-breath', 'filler', 300, 2);

        $this->actingAs($admin)->post(route('admin.inventory.receipts.store', $flower->id), [
            'quantity' => 12,
            'received_on' => now()->toDateString(),
            'note' => '市場',
        ])->assertRedirect();

        $this->assertSame(14, $flower->fresh()->stock);
        $this->assertDatabaseHas('stock_receipts', [
            'flower_id' => $flower->id,
            'quantity' => 12,
            'note' => '市場',
        ]);
    }

    public function test_checkout_decrements_stock_and_cancel_restores_it(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $customer = User::factory()->create();
        $flower = $this->flower('白バラ（1本）', 'white-rose', 'rose', 750, 5);

        $this->actingAs($customer)->post(route('cart.store'), [
            'flower_id' => $flower->id,
            'quantity' => 2,
        ]);

        $this->post(route('checkout.store'), [
            'fulfillment_type' => 'pickup',
            'pickup_store' => 'omoi-shibuya',
            'pickup_at' => now()->addDay()->toDateTimeString(),
            'recipient_name' => '山田花',
            'recipient_phone' => '09000000000',
        ])->assertRedirect();

        $this->assertSame(3, $flower->fresh()->stock);

        $order = Order::query()->firstOrFail();

        $this->actingAs($admin)->patch(route('admin.orders.update', $order), [
            'status' => 'cancelled',
        ])->assertRedirect();

        $this->assertSame('cancelled', $order->fresh()->status);
        $this->assertSame(5, $flower->fresh()->stock);
    }

    public function test_checkout_is_rejected_when_stock_is_short(): void
    {
        $customer = User::factory()->create();
        $flower = $this->flower('白ユリ', 'white-lily', 'lily', 900, 1);

        $this->actingAs($customer)->post(route('cart.store'), [
            'flower_id' => $flower->id,
            'quantity' => 2,
        ]);

        $this->post(route('checkout.store'), [
            'fulfillment_type' => 'delivery',
            'recipient_name' => '山田花',
            'recipient_phone' => '09000000000',
            'delivery_address' => '東京都渋谷区1-1-1',
        ])->assertSessionHasErrors('stock');

        $this->assertSame(0, Order::query()->count());
        $this->assertSame(1, $flower->fresh()->stock);
    }

    public function test_legacy_orders_do_not_change_stock_when_cancelled(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $flower = $this->flower('赤バラ（1本）', 'legacy-rose', 'rose', 800, 10);
        $order = $this->order($admin, 800, now());

        OrderItem::create([
            'order_id' => $order->id,
            'item_type' => 'flower',
            'flower_id' => $flower->id,
            'name' => $flower->name,
            'quantity' => 2,
            'unit_price' => 800,
            'line_total' => 1600,
        ]);

        $this->actingAs($admin)->patch(route('admin.orders.update', $order), [
            'status' => 'cancelled',
        ])->assertRedirect();

        $this->assertSame(10, $flower->fresh()->stock);
        $this->assertFalse($order->fresh()->stock_tracked);
    }

    private function flower(string $name, string $slug, string $category, int $price, int $stock): Flower
    {
        return Flower::create([
            'name' => $name,
            'slug' => $slug,
            'price' => $price,
            'flower_language' => 'テスト',
            'category' => $category,
            'stock' => $stock,
            'is_active' => true,
        ]);
    }

    private function order(User $user, int $total, $createdAt): Order
    {
        $order = Order::create([
            'user_id' => $user->id,
            'order_number' => 'OM-TEST-'.strtoupper(str()->random(6)),
            'status' => 'pending',
            'subtotal' => $total,
            'total' => $total,
            'fulfillment_type' => 'pickup',
            'recipient_name' => '受取人',
            'recipient_phone' => '09000000000',
        ]);

        $order->forceFill(['created_at' => $createdAt, 'updated_at' => $createdAt])->save();

        return $order;
    }
}
