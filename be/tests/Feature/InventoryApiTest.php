<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Item;
use App\Models\Supplier;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class InventoryApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_valid_and_invalid(): void
    {
        User::create([
            'name' => 'Owner',
            'email' => 'owner@umkm.test',
            'password' => Hash::make('password123'),
            'role' => 'owner',
        ]);

        $this->postJson('/api/auth/login', [
            'email' => 'owner@umkm.test',
            'password' => 'wrong',
        ])->assertStatus(401);

        $res = $this->postJson('/api/auth/login', [
            'email' => 'owner@umkm.test',
            'password' => 'password123',
        ])->assertStatus(200);

        $res->assertJsonStructure(['token', 'user' => ['id', 'name', 'email', 'role']]);
    }

    public function test_stock_in_out_low_stock_and_report_flow(): void
    {
        $owner = User::create([
            'name' => 'Owner',
            'email' => 'owner@umkm.test',
            'password' => Hash::make('password123'),
            'role' => 'owner',
        ]);

        $token = $owner->createToken('test')->plainTextToken;
        $headers = ['Authorization' => "Bearer {$token}"];

        $cat = Category::create(['name' => 'Bahan Baku']);
        $sup = Supplier::create(['name' => 'CV Sumber Makmur']);

        $itemRes = $this->withHeaders($headers)->postJson('/api/items', [
            'code' => 'BRG-100',
            'name' => 'Gula Pasir',
            'category_id' => $cat->id,
            'unit' => 'kg',
            'current_stock' => 10,
            'minimum_stock' => 8,
        ])->assertStatus(201);

        $itemId = $itemRes->json('data.id');

        // Stock In (+5 -> 15)
        $this->withHeaders($headers)->postJson('/api/stock-ins', [
            'transaction_date' => '2026-12-14',
            'item_id' => $itemId,
            'supplier_id' => $sup->id,
            'quantity' => 5,
            'notes' => 'Restock',
        ])->assertStatus(201);

        $this->assertEquals(15, Item::find($itemId)->current_stock);

        // Stock Out exceeding stock (20 > 15 -> 422)
        $this->withHeaders($headers)->postJson('/api/stock-outs', [
            'transaction_date' => '2026-12-14',
            'item_id' => $itemId,
            'quantity' => 20,
        ])->assertStatus(422);

        // Valid Stock Out (-8 -> 7, which is <= minimum_stock 8 -> low stock!)
        $this->withHeaders($headers)->postJson('/api/stock-outs', [
            'transaction_date' => '2026-12-14',
            'item_id' => $itemId,
            'quantity' => 8,
            'destination' => 'Produksi',
        ])->assertStatus(201);

        $item = Item::find($itemId);
        $this->assertEquals(7, $item->current_stock);
        $this->assertTrue($item->is_low_stock);

        // Dashboard reflects low stock
        $dash = $this->withHeaders($headers)->getJson('/api/dashboard')->assertStatus(200);
        $this->assertEquals(1, $dash->json('summary.low_stock_count'));

        // Report reflects total_in=5 and total_out=8
        $rep = $this->withHeaders($headers)->getJson('/api/reports/inventory')->assertStatus(200);
        $this->assertEquals(5, $rep->json('data.0.total_in'));
        $this->assertEquals(8, $rep->json('data.0.total_out'));
    }

    public function test_admin_cannot_manage_users_but_owner_can(): void
    {
        $owner = User::create([
            'name' => 'Owner',
            'email' => 'owner@umkm.test',
            'password' => Hash::make('password123'),
            'role' => 'owner',
        ]);
        $admin = User::create([
            'name' => 'Admin',
            'email' => 'admin@umkm.test',
            'password' => Hash::make('password123'),
            'role' => 'admin',
        ]);

        $adminToken = $admin->createToken('test')->plainTextToken;
        $ownerToken = $owner->createToken('test')->plainTextToken;

        $this->withHeaders(['Authorization' => "Bearer {$adminToken}"])
            ->getJson('/api/users')
            ->assertStatus(403);

        $this->app['auth']->forgetGuards();

        $this->withHeaders(['Authorization' => "Bearer {$ownerToken}"])
            ->getJson('/api/users')
            ->assertStatus(200);
    }
}
