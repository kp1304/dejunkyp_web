<?php

use App\Content\SiteContent;
use App\Http\Controllers\CanvasController;
use App\Http\Controllers\LinkPlacementController;
use App\Http\Controllers\VaultController;
use App\Http\Middleware\EnsureLocalEnvironment;
use Illuminate\Support\Facades\Route;

Route::get('/', CanvasController::class)->name('canvas');

// Local-only editing: pin Awesome links treasures and stops by hand.
Route::middleware(EnsureLocalEnvironment::class)->prefix('edit')->group(function (): void {
    Route::get('/links', [LinkPlacementController::class, 'edit'])->name('links.placement.edit');
    Route::put('/links', [LinkPlacementController::class, 'update'])->name('links.placement.update');
});

Route::get('/{area}/{note?}', VaultController::class)
    ->whereIn('area', array_keys((new SiteContent)->nodes()))
    ->where('note', '[a-z0-9-]+')
    ->name('vault');
