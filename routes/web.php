<?php

use App\Http\Controllers\CanvasController;
use Illuminate\Support\Facades\Route;

Route::get('/', CanvasController::class)->name('canvas');
