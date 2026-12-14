<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Item;
use App\Models\StockOut;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class StockOutController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = StockOut::with(['item.category', 'user:id,name'])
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
            'quantity' => ['required', 'integer', 'min:1'],
            'destination' => ['nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string'],
        ]);

        $result = DB::transaction(function () use ($validated, $request) {
            $item = Item::lockForUpdate()->findOrFail($validated['item_id']);

            if ($item->current_stock < $validated['quantity']) {
                return ['error' => true, 'available' => $item->current_stock, 'unit' => $item->unit];
            }

            $item->decrement('current_stock', $validated['quantity']);

            $stockOut = StockOut::create([
                'transaction_date' => $validated['transaction_date'],
                'item_id' => $validated['item_id'],
                'user_id' => $request->user()?->id,
                'quantity' => $validated['quantity'],
                'destination' => $validated['destination'] ?? null,
                'notes' => $validated['notes'] ?? null,
            ]);

            return ['error' => false, 'data' => $stockOut];
        });

        if ($result['error']) {
            return response()->json([
                'message' => "Stok tidak mencukupi. Stok tersedia saat ini: {$result['available']} {$result['unit']}.",
            ], 422);
        }

        return response()->json([
            'message' => 'Transaksi barang keluar berhasil dicatat dan stok berkurang.',
            'data' => $result['data']->load(['item', 'user:id,name']),
        ], 201);
    }

    public function show(StockOut $stockOut): JsonResponse
    {
        return response()->json([
            'data' => $stockOut->load(['item.category', 'user:id,name']),
        ]);
    }

    public function destroy(StockOut $stockOut): JsonResponse
    {
        DB::transaction(function () use ($stockOut) {
            $item = Item::lockForUpdate()->findOrFail($stockOut->item_id);
            $item->increment('current_stock', $stockOut->quantity);
            $stockOut->delete();
        });

        return response()->json(['message' => 'Transaksi barang keluar dihapus dan stok dikembalikan.']);
    }
}
