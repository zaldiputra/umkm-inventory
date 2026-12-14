<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Item;
use App\Models\StockIn;
use App\Models\StockOut;
use App\Models\Supplier;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $owner = User::create([
            'name' => 'Pemilik UMKM',
            'email' => 'owner@umkm.test',
            'password' => Hash::make('password123'),
            'role' => 'owner',
        ]);

        $admin = User::create([
            'name' => 'Admin Gudang',
            'email' => 'admin@umkm.test',
            'password' => Hash::make('password123'),
            'role' => 'admin',
        ]);

        $catBahan = Category::create(['name' => 'Bahan Baku', 'description' => 'Bahan baku produksi utama']);
        $catKemasan = Category::create(['name' => 'Kemasan', 'description' => 'Plastik, dus, dan label kemasan']);
        $catJadi = Category::create(['name' => 'Produk Siap Jual', 'description' => 'Barang jadi siap distribusi']);

        $sup1 = Supplier::create([
            'name' => 'CV Sumber Makmur',
            'phone' => '081234567890',
            'email' => 'order@sumbermakmur.id',
            'address' => 'Jl. Raya Rungkut No. 12, Surabaya',
        ]);

        $sup2 = Supplier::create([
            'name' => 'UD Kemasan Jaya',
            'phone' => '085678901234',
            'email' => 'sales@kemasanjaya.id',
            'address' => 'Jl. Margomulyo No. 45, Surabaya',
        ]);

        $item1 = Item::create([
            'code' => 'BRG-001',
            'name' => 'Tepung Terigu Premium',
            'category_id' => $catBahan->id,
            'unit' => 'kg',
            'current_stock' => 45,
            'minimum_stock' => 15,
            'description' => 'Tepung terigu serbaguna kemasan 1 kg',
        ]);

        $item2 = Item::create([
            'code' => 'BRG-002',
            'name' => 'Gula Pasir Halus',
            'category_id' => $catBahan->id,
            'unit' => 'kg',
            'current_stock' => 8,
            'minimum_stock' => 10,
            'description' => 'Stok menipis — perlu restock segera',
        ]);

        $item3 = Item::create([
            'code' => 'BRG-003',
            'name' => 'Standing Pouch 250g',
            'category_id' => $catKemasan->id,
            'unit' => 'pcs',
            'current_stock' => 120,
            'minimum_stock' => 50,
            'description' => 'Kemasan klip ziplock food grade',
        ]);

        $item4 = Item::create([
            'code' => 'BRG-004',
            'name' => 'Kopi Bubuk Robusta 200g',
            'category_id' => $catJadi->id,
            'unit' => 'pcs',
            'current_stock' => 4,
            'minimum_stock' => 10,
            'description' => 'Produk jadi siap kirim',
        ]);

        StockIn::create([
            'transaction_date' => now()->subDays(3)->toDateString(),
            'item_id' => $item1->id,
            'supplier_id' => $sup1->id,
            'user_id' => $admin->id,
            'quantity' => 50,
            'notes' => 'Pengadaan mingguan',
        ]);

        StockIn::create([
            'transaction_date' => now()->subDays(2)->toDateString(),
            'item_id' => $item3->id,
            'supplier_id' => $sup2->id,
            'user_id' => $admin->id,
            'quantity' => 150,
            'notes' => 'Restock kemasan bulanan',
        ]);

        StockOut::create([
            'transaction_date' => now()->subDay()->toDateString(),
            'item_id' => $item1->id,
            'user_id' => $owner->id,
            'quantity' => 5,
            'destination' => 'Produksi Harian',
            'notes' => 'Pemakaian shift pagi',
        ]);

        StockOut::create([
            'transaction_date' => now()->toDateString(),
            'item_id' => $item3->id,
            'user_id' => $admin->id,
            'quantity' => 30,
            'destination' => 'Pengemasan Batch #12',
            'notes' => null,
        ]);
    }
}
