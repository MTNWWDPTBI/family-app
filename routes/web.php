<?php

use App\Http\Controllers\BudgetController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\FamilyOnboardingController;
use App\Http\Controllers\FamilySettingsController;
use App\Http\Controllers\FinanceSummaryController;
use App\Http\Controllers\HealthController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\RecurringExpenseController;
use App\Http\Controllers\SavingGoalController;
use App\Http\Controllers\TransactionController;
use App\Http\Controllers\UtilityReadingController;
use App\Http\Controllers\WalletController;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('Welcome', [
        'canLogin' => Route::has('login'),
        'canRegister' => Route::has('register'),
        'canResetPassword' => Route::has('password.request'),
        'laravelVersion' => Application::VERSION,
        'phpVersion' => PHP_VERSION,
    ]);
})->name('welcome');

Route::middleware('auth')->group(function () {
    Route::get('/family/setup', [FamilyOnboardingController::class, 'show'])->name('family.setup');
    Route::post('/family/create', [FamilyOnboardingController::class, 'store'])->name('family.store');
    Route::post('/family/join', [FamilyOnboardingController::class, 'join'])->name('family.join');

    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

Route::middleware(['auth', 'verified', 'family'])->group(function () {
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');

    Route::get('/wallets', [WalletController::class, 'index'])->name('wallets.index');
    Route::post('/wallets', [WalletController::class, 'store'])->name('wallets.store');
    Route::patch('/wallets/{wallet}', [WalletController::class, 'update'])->name('wallets.update');
    Route::delete('/wallets/{wallet}', [WalletController::class, 'destroy'])->name('wallets.destroy');

    Route::get('/transactions', [TransactionController::class, 'index'])->name('transactions.index');
    Route::post('/transactions', [TransactionController::class, 'store'])->name('transactions.store');
    Route::patch('/transactions/{transaction}', [TransactionController::class, 'update'])->name('transactions.update');
    Route::delete('/transactions/{transaction}', [TransactionController::class, 'destroy'])->name('transactions.destroy');

    Route::get('/summary', [FinanceSummaryController::class, 'index'])->name('summary.index');

    Route::get('/recurring-expenses', [RecurringExpenseController::class, 'index'])->name('recurring-expenses.index');
    Route::post('/recurring-expenses', [RecurringExpenseController::class, 'store'])->name('recurring-expenses.store');
    Route::patch('/recurring-expenses/{recurringExpense}', [RecurringExpenseController::class, 'update'])->name('recurring-expenses.update');
    Route::delete('/recurring-expenses/{recurringExpense}', [RecurringExpenseController::class, 'destroy'])->name('recurring-expenses.destroy');
    Route::post('/recurring-expenses/{recurringExpense}/pay-now', [RecurringExpenseController::class, 'payNow'])->name('recurring-expenses.pay-now');

    Route::get('/budgets', [BudgetController::class, 'index'])->name('budgets.index');
    Route::post('/budgets', [BudgetController::class, 'store'])->name('budgets.store');
    Route::delete('/budgets/{budget}', [BudgetController::class, 'destroy'])->name('budgets.destroy');

    Route::get('/saving-goals', [SavingGoalController::class, 'index'])->name('saving-goals.index');
    Route::post('/saving-goals', [SavingGoalController::class, 'store'])->name('saving-goals.store');
    Route::patch('/saving-goals/{savingGoal}', [SavingGoalController::class, 'update'])->name('saving-goals.update');
    Route::delete('/saving-goals/{savingGoal}', [SavingGoalController::class, 'destroy'])->name('saving-goals.destroy');
    Route::post('/saving-goals/{savingGoal}/contribute', [SavingGoalController::class, 'contribute'])->name('saving-goals.contribute');

    Route::get('/utilities', [UtilityReadingController::class, 'index'])->name('utilities.index');
    Route::post('/utilities', [UtilityReadingController::class, 'store'])->name('utilities.store');
    Route::delete('/utilities/{utilityReading}', [UtilityReadingController::class, 'destroy'])->name('utilities.destroy');

    Route::get('/health', [HealthController::class, 'index'])->name('health.index');
    Route::post('/health/members', [HealthController::class, 'storeMember'])->name('health.members.store');
    Route::patch('/health/members/{familyMember}', [HealthController::class, 'updateMember'])->name('health.members.update');
    Route::delete('/health/members/{familyMember}', [HealthController::class, 'destroyMember'])->name('health.members.destroy');
    Route::post('/health/logs', [HealthController::class, 'storeLog'])->name('health.logs.store');
    Route::delete('/health/logs/{healthLog}', [HealthController::class, 'destroyLog'])->name('health.logs.destroy');

    Route::get('/family/settings', [FamilySettingsController::class, 'index'])->name('family.settings');
    Route::patch('/family/settings', [FamilySettingsController::class, 'updateFamily'])->name('family.settings.update');
    Route::post('/family/members/{memberUser}/reset-password', [FamilySettingsController::class, 'resetMemberPassword'])->name('family.members.reset-password');
    Route::post('/family/categories', [FamilySettingsController::class, 'storeCategory'])->name('family.categories.store');
    Route::patch('/family/categories/{category}', [FamilySettingsController::class, 'updateCategory'])->name('family.categories.update');
    Route::delete('/family/categories/{category}', [FamilySettingsController::class, 'destroyCategory'])->name('family.categories.destroy');
});

require __DIR__.'/auth.php';
