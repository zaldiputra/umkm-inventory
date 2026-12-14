<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Item;
use App\Models\StockIn;
use App\Models\StockOut;
use App\Models\Supplier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReportController extends Controller
{
    public function dashboard(): JsonResponse
    {
        $lowStockItems = Item::with('category')
            ->whereColumn('current_stock', '<=', 'minimum_stock')
            ->orderBy('current_stock')
            ->get();

        $recentStockIns = StockIn::with(['item:id,code,name,unit', 'supplier:id,name'])
            ->orderByDesc('transaction_date')
            ->orderByDesc('id')
            ->limit(5)
            ->get();

        $recentStockOuts = StockOut::with(['item:id,code,name,unit'])
            ->orderByDesc('transaction_date')
            ->orderByDesc('id')
            ->limit(5)
            ->get();

        $dailyMutations = collect(range(6, 0))->map(function (int $daysAgo) {
            $date = now()->subDays($daysAgo);
            $dateStr = $date->toDateString();

            return [
                'date' => $dateStr,
                'label' => $date->translatedFormat('d M'),
                'stock_in' => (int) StockIn::whereDate('transaction_date', $dateStr)->sum('quantity'),
                'stock_out' => (int) StockOut::whereDate('transaction_date', $dateStr)->sum('quantity'),
            ];
        })->values();

        $stockByCategory = Category::with('items:id,category_id,current_stock')
            ->get()
            ->map(function (Category $cat) {
                return [
                    'name' => $cat->name,
                    'items_count' => $cat->items->count(),
                    'total_stock' => (int) $cat->items->sum('current_stock'),
                ];
            })
            ->values();

        return response()->json([
            'summary' => [
                'total_items' => Item::count(),
                'total_stock_units' => (int) Item::sum('current_stock'),
                'total_categories' => Category::count(),
                'total_suppliers' => Supplier::count(),
                'low_stock_count' => $lowStockItems->count(),
            ],
            'low_stock_items' => $lowStockItems,
            'recent_stock_ins' => $recentStockIns,
            'recent_stock_outs' => $recentStockOuts,
            'daily_mutations' => $dailyMutations,
            'stock_by_category' => $stockByCategory,
        ]);
    }

    public function inventory(Request $request): JsonResponse
    {
        $startDate = $request->query('start_date');
        $endDate = $request->query('end_date');

        $items = Item::with('category')->orderBy('name')->get()->map(function ($item) use ($startDate, $endDate) {
            $inQuery = $item->stockIns();
            $outQuery = $item->stockOuts();

            if ($startDate) {
                $inQuery->whereDate('transaction_date', '>=', $startDate);
                $outQuery->whereDate('transaction_date', '>=', $startDate);
            }
            if ($endDate) {
                $inQuery->whereDate('transaction_date', '<=', $endDate);
                $outQuery->whereDate('transaction_date', '<=', $endDate);
            }

            return [
                'id' => $item->id,
                'code' => $item->code,
                'name' => $item->name,
                'category' => $item->category?->name,
                'unit' => $item->unit,
                'total_in' => (int) $inQuery->sum('quantity'),
                'total_out' => (int) $outQuery->sum('quantity'),
                'current_stock' => $item->current_stock,
                'minimum_stock' => $item->minimum_stock,
                'is_low_stock' => $item->is_low_stock,
            ];
        });

        return response()->json([
            'filters' => [
                'start_date' => $startDate,
                'end_date' => $endDate,
            ],
            'data' => $items,
        ]);
    }
}
