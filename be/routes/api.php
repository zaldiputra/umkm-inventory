<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\ItemController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\StockInController;
use App\Http\Controllers\Api\StockOutController;
use App\Http\Controllers\Api\SupplierController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

Route::get('/health', function () {
    return response()->json([
        'status' => 'ok',
        'app' => 'UMKM Inventory API',
    ]);
});

Route::post('/auth/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);

    Route::get('/dashboard', [ReportController::class, 'dashboard']);
    Route::get('/reports/inventory', [ReportController::class, 'inventory']);

    Route::apiResource('categories', CategoryController::class);
    Route::apiResource('suppliers', SupplierController::class);
    Route::apiResource('items', ItemController::class);
    Route::apiResource('stock-ins', StockInController::class)->only(['index', 'store', 'show', 'destroy']);
    Route::apiResource('stock-outs', StockOutController::class)->only(['index', 'store', 'show', 'destroy']);
    Route::apiResource('users', UserController::class)->only(['index', 'store', 'update', 'destroy']);
});
