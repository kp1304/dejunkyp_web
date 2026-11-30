<?php

use App\Content\SiteContent;
use App\Http\Controllers\CanvasController;
use App\Http\Controllers\VaultController;
use Illuminate\Support\Facades\Route;

Route::get('/', CanvasController::class)->name('canvas');

Route::get('/{area}/{note?}', VaultController::class)
    ->whereIn('area', array_keys((new SiteContent)->nodes()))
    ->where('note', '[a-z0-9-]+')
    ->name('vault');
