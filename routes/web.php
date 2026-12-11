<?php

use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\Auth\PasswordController;
use App\Http\Controllers\DownloadController;
use App\Http\Controllers\Portal\PortalController;
use App\Http\Controllers\Teacher\ClassroomController;
use App\Http\Controllers\Teacher\ClassWorkController;
use App\Http\Controllers\Teacher\ClassWorkStatusHistoryController;
use App\Http\Controllers\Teacher\CoinController;
use App\Http\Controllers\Teacher\CoinReasonController;
use App\Http\Controllers\Teacher\EnrolmentController;
use App\Http\Controllers\Teacher\MaterialController;
use App\Http\Controllers\Teacher\PeopleController;
use App\Http\Controllers\Teacher\SeasonController;
use App\Http\Controllers\Teacher\SmsController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::middleware('guest')->group(function () {
    Route::get('/login', [LoginController::class, 'create'])->name('login');
    Route::post('/login', [LoginController::class, 'store']);
});

Route::middleware(['auth', 'ready'])->group(function () {
    Route::post('/logout', [LoginController::class, 'destroy'])->name('logout');

    Route::get('/password', [PasswordController::class, 'edit'])->name('password.edit');
    Route::put('/password', [PasswordController::class, 'update'])->name('password.update');

    Route::get('/', function (Request $request) {
        return $request->user()->isTeacher()
            ? redirect()->route('teacher.classes.index')
            : redirect()->route('portal.home');
    })->name('home');

    Route::get('/materials/{material}/download', [DownloadController::class, 'material'])->name('materials.download');
    Route::get('/works/{work}/attachments/{attachment}', [DownloadController::class, 'classWork'])
        ->scopeBindings()
        ->name('works.attachment');

    /*
    |--------------------------------------------------------------------------
    | Teacher
    |--------------------------------------------------------------------------
    */
    Route::middleware('role:teacher')->prefix('teacher')->name('teacher.')->group(function () {
        Route::get('/', [ClassroomController::class, 'index'])->name('classes.index');
        Route::post('/classes', [ClassroomController::class, 'store'])->name('classes.store');
        Route::put('/classes/{classroom}', [ClassroomController::class, 'update'])->name('classes.update');
        Route::post('/classes/{classroom}/archive', [ClassroomController::class, 'toggleArchive'])->name('classes.archive');

        // Coins and ranking
        Route::get('/classes/{classroom}', [CoinController::class, 'show'])->name('classes.show');
        Route::post('/classes/{classroom}/coins', [CoinController::class, 'store'])->name('coins.store');
        Route::get('/classes/{classroom}/students/{student}/coins', [CoinController::class, 'history'])->name('coins.history');
        Route::put('/coins/{entry}', [CoinController::class, 'update'])->name('coins.update');
        Route::post('/coins/{entry}/cancel', [CoinController::class, 'toggleCancel'])->name('coins.cancel');
        Route::post('/coins/undo', [CoinController::class, 'undo'])->middleware('signed:relative')->name('coins.undo');

        Route::get('/coin-reasons', [CoinReasonController::class, 'index'])->name('coin-reasons.index');
        Route::post('/coin-reasons', [CoinReasonController::class, 'store'])->name('coin-reasons.store');
        Route::put('/coin-reasons/{reason}', [CoinReasonController::class, 'update'])->name('coin-reasons.update');

        // Students of a class
        Route::get('/classes/{classroom}/students', [EnrolmentController::class, 'index'])->name('students.index');
        Route::post('/classes/{classroom}/students', [EnrolmentController::class, 'store'])->name('students.store');
        Route::post('/classes/{classroom}/students/new', [EnrolmentController::class, 'storeNew'])->name('students.store-new');
        Route::post('/classes/{classroom}/students/import', [EnrolmentController::class, 'import'])->name('students.import');
        Route::get('/students/import-template', [EnrolmentController::class, 'template'])->name('students.template');
        Route::delete('/classes/{classroom}/students/{student}', [EnrolmentController::class, 'destroy'])->name('students.destroy');

        // Student and parent accounts
        Route::get('/people', [PeopleController::class, 'index'])->name('people.index');
        Route::post('/people', [PeopleController::class, 'store'])->name('people.store');
        Route::put('/people/{user}', [PeopleController::class, 'update'])->name('people.update');
        Route::post('/people/{user}/reset-password', [PeopleController::class, 'resetPassword'])->name('people.reset-password');
        Route::post('/people/{user}/toggle-active', [PeopleController::class, 'toggleActive'])->name('people.toggle-active');

        // Class works
        Route::get('/classes/{classroom}/works', [ClassWorkController::class, 'index'])->name('works.index');
        Route::post('/classes/{classroom}/works', [ClassWorkController::class, 'store'])->name('works.store');
        Route::get('/works/{work}', [ClassWorkController::class, 'show'])->name('works.show');
        Route::post('/works/{work}', [ClassWorkController::class, 'update'])->name('works.update');
        Route::delete('/works/{work}', [ClassWorkController::class, 'destroy'])->name('works.destroy');
        Route::post('/works/{work}/statuses', [ClassWorkController::class, 'updateStatuses'])->name('works.statuses');
        Route::get('/works/{work}/students/{student}/history', ClassWorkStatusHistoryController::class)->name('works.status-history');

        // Materials
        Route::get('/classes/{classroom}/materials', [MaterialController::class, 'index'])->name('materials.index');
        Route::post('/classes/{classroom}/materials', [MaterialController::class, 'store'])->name('materials.store');
        Route::put('/materials/{material}', [MaterialController::class, 'update'])->name('materials.update');
        Route::post('/materials/{material}/toggle-hidden', [MaterialController::class, 'toggleHidden'])->name('materials.toggle-hidden');
        Route::delete('/materials/{material}', [MaterialController::class, 'destroy'])->name('materials.destroy');

        // Seasons
        Route::get('/classes/{classroom}/seasons', [SeasonController::class, 'index'])->name('seasons.index');
        Route::post('/classes/{classroom}/seasons', [SeasonController::class, 'store'])->name('seasons.store');

        // SMS
        Route::get('/classes/{classroom}/sms', [SmsController::class, 'index'])->name('sms.index');
        Route::post('/classes/{classroom}/sms', [SmsController::class, 'store'])->name('sms.store');
    });

    /*
    |--------------------------------------------------------------------------
    | Students and parents
    |--------------------------------------------------------------------------
    */
    Route::middleware('role:student,parent')->name('portal.')->group(function () {
        Route::get('/home', [PortalController::class, 'home'])->name('home');

        Route::prefix('/students/{student}/classes/{classroom}')->group(function () {
            Route::get('/', [PortalController::class, 'ranking'])->name('ranking');
            Route::get('/coins', [PortalController::class, 'coins'])->name('coins');
            Route::get('/works', [PortalController::class, 'works'])->name('works');
            Route::get('/works/{work}', [PortalController::class, 'work'])->name('work');
            Route::get('/materials', [PortalController::class, 'materials'])->name('materials');
        });
    });
});
