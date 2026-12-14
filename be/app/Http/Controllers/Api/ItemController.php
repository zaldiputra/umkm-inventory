<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Item;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ItemController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Item::with('category')->orderBy('name');

        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('code', 'like', "%{$search}%")
                  ->orWhere('name', 'like', "%{$search}%");
            });
        }

        if ($categoryId = $request->query('category_id')) {
            $query->where('category_id', $categoryId);
        }

        if ($request->boolean('low_stock')) {
            $query->whereColumn('current_stock', '<=', 'minimum_stock');
        }

        return response()->json(['data' => $query->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:50', 'unique:items,code'],
            'name' => ['required', 'string', 'max:255'],
            'category_id' => ['nullable', 'exists:categories,id'],
            'unit' => ['required', 'string', 'max:30'],
            'current_stock' => ['sometimes', 'integer', 'min:0'],
            'minimum_stock' => ['required', 'integer', 'min:0'],
            'description' => ['nullable', 'string'],
        ]);

        $item = Item::create($validated)->load('category');

        return response()->json([
            'message' => 'Barang berhasil ditambahkan.',
            'data' => $item,
        ], 201);
    }

    public function show(Item $item): JsonResponse
    {
        $ins = $item->stockIns()->with(['supplier:id,name', 'user:id,name'])->get()->map(function ($row) {
            return [
                'id' => 'in-' . $row->id,
                'type' => 'in',
                'transaction_date' => $row->transaction_date?->format('Y-m-d'),
                'quantity' => $row->quantity,
                'party' => $row->supplier?->name ?? '-',
                'notes' => $row->notes,
                'user_name' => $row->user?->name ?? '-',
                'created_at' => $row->created_at?->toISOString(),
            ];
        });

        $outs = $item->stockOuts()->with(['user:id,name'])->get()->map(function ($row) {
            return [
                'id' => 'out-' . $row->id,
                'type' => 'out',
                'transaction_date' => $row->transaction_date?->format('Y-m-d'),
                'quantity' => $row->quantity,
                'party' => $row->destination ?? '-',
                'notes' => $row->notes,
                'user_name' => $row->user?->name ?? '-',
                'created_at' => $row->created_at?->toISOString(),
            ];
        });

        $mutations = $ins->concat($outs)
            ->sortByDesc(fn ($m) => ($m['transaction_date'] ?? '') . '|' . ($m['created_at'] ?? ''))
            ->values();

        return response()->json([
            'data' => $item->load('category'),
            'mutations' => $mutations,
        ]);
    }

    public function update(Request $request, Item $item): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:50', 'unique:items,code,' . $item->id],
            'name' => ['required', 'string', 'max:255'],
            'category_id' => ['nullable', 'exists:categories,id'],
            'unit' => ['required', 'string', 'max:30'],
            'current_stock' => ['sometimes', 'integer', 'min:0'],
            'minimum_stock' => ['required', 'integer', 'min:0'],
            'description' => ['nullable', 'string'],
        ]);

        $item->update($validated);

        return response()->json([
            'message' => 'Barang berhasil diperbarui.',
            'data' => $item->load('category'),
        ]);
    }

    public function destroy(Item $item): JsonResponse
    {
        $item->delete();

        return response()->json(['message' => 'Barang berhasil dihapus.']);
    }
}
