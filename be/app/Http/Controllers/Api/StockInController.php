<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Item;
use App\Models\StockIn;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class StockInController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = StockIn::with(['item.category', 'supplier', 'user:id,name'])
            ->orderByDesc('transaction_date')
            ->orderByDesc('id');

        if ($itemId = $request->query('item_id')) {
            $query->where('item_id', $itemId);
        }
        if ($startDate = $request->query('start_date')) {
            $query->whereDate('transaction_date', '>=', $startDate);
        }
        if ($endDate = $request->query('end_date')) {
            $query->whereDate('transaction_date', '<=', $endDate);
        }

        return response()->json(['data' => $query->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'transaction_date' => ['required', 'date'],
            'item_id' => ['required', 'exists:items,id'],
            'supplier_id' => ['nullable', 'exists:suppliers,id'],
            'quantity' => ['required', 'integer', 'min:1'],
            'notes' => ['nullable', 'string'],
        ]);

        $stockIn = DB::transaction(function () use ($validated, $request) {
            $item = Item::lockForUpdate()->findOrFail($validated['item_id']);
            $item->increment('current_stock', $validated['quantity']);

            return StockIn::create([
                'transaction_date' => $validated['transaction_date'],
                'item_id' => $validated['item_id'],
                'supplier_id' => $validated['supplier_id'] ?? null,
                'user_id' => $request->user()?->id,
                'quantity' => $validated['quantity'],
                'notes' => $validated['notes'] ?? null,
            ]);
        });

        return response()->json([
            'message' => 'Transaksi barang masuk berhasil dicatat dan stok bertambah.',
            'data' => $stockIn->load(['item', 'supplier', 'user:id,name']),
        ], 201);
    }

    public function show(StockIn $stockIn): JsonResponse
    {
        return response()->json([
            'data' => $stockIn->load(['item.category', 'supplier', 'user:id,name']),
        ]);
    }

    public function destroy(StockIn $stockIn): JsonResponse
    {
        $result = DB::transaction(function () use ($stockIn) {
            $item = Item::lockForUpdate()->findOrFail($stockIn->item_id);

            if ($item->current_stock < $stockIn->quantity) {
                return false;
            }

            $item->decrement('current_stock', $stockIn->quantity);
            $stockIn->delete();

            return true;
        });

        if (! $result) {
            return response()->json([
                'message' => 'Gagal menghapus: stok barang saat ini lebih kecil dari jumlah transaksi masuk ini.',
            ], 422);
        }

        return response()->json(['message' => 'Transaksi barang masuk dihapus dan stok disesuaikan.']);
    }
}
