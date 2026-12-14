<?php

namespace Tests\Feature;

use App\Models\Budget;
use App\Models\Category;
use App\Models\Family;
use App\Models\FamilyMember;
use App\Models\HealthLog;
use App\Models\RecurringExpense;
use App\Models\SavingGoal;
use App\Models\Transaction;
use App\Models\User;
use App\Models\UtilityReading;
use App\Models\Wallet;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_dashboard_aggregates_all_family_widgets_charts_and_due_bills(): void
    {
        Carbon::setTestNow(Carbon::create(2026, 12, 14));

        $family = Family::create(['name' => 'Keluarga Utama']);
        $user = User::factory()->create([
            'family_id' => $family->id,
            'role' => 'admin',
            'name' => 'Budi',
        ]);

        $wallet = Wallet::create([
            'family_id' => $family->id,
            'name' => 'Rekening Utama',
            'type' => 'bank',
            'initial_balance' => 2000000,
            'current_balance' => 2000000,
            'is_active' => true,
        ]);

        $expenseCat = Category::create([
            'family_id' => $family->id,
            'name' => 'Belanja Dapur',
            'type' => 'expense',
            'icon' => 'shopping-basket',
            'color' => '#D97706',
        ]);

        Budget::create([
            'family_id' => $family->id,
            'category_id' => $expenseCat->id,
            'period_month' => 12,
            'period_year' => 2026,
            'amount_limit' => 1000000,
        ]);

        Transaction::create([
            'family_id' => $family->id,
            'user_id' => $user->id,
            'wallet_id' => $wallet->id,
            'category_id' => $expenseCat->id,
            'type' => 'expense',
            'amount' => 400000,
            'transaction_date' => '2026-12-10',
        ]);

        // Due within 7 days (should appear in dueBills)
        RecurringExpense::create([
            'family_id' => $family->id,
            'wallet_id' => $wallet->id,
            'category_id' => $expenseCat->id,
            'title' => 'Internet Rumah',
            'amount' => 350000,
            'frequency' => 'monthly',
            'next_due_date' => '2026-12-16',
            'auto_record' => false,
        ]);

        // Due in 20 days (should NOT appear in 7-day reminder)
        RecurringExpense::create([
            'family_id' => $family->id,
            'wallet_id' => $wallet->id,
            'category_id' => $expenseCat->id,
            'title' => 'Pajak Tahunan',
            'amount' => 1000000,
            'frequency' => 'yearly',
            'next_due_date' => '2027-01-03',
            'auto_record' => false,
        ]);

        SavingGoal::create([
            'family_id' => $family->id,
            'title' => 'Dana Darurat',
            'target_amount' => 10000000,
            'current_amount' => 2500000,
            'start_date' => '2026-01-01',
            'deadline_date' => '2027-06-01',
            'status' => 'in_progress',
        ]);

        UtilityReading::create([
            'family_id' => $family->id,
            'recorded_by' => $user->id,
            'utility_type' => 'electricity',
            'meter_name' => 'Meteran Listrik',
            'reading_type' => 'postpaid',
            'is_topup' => false,
            'reading_value' => 1200,
            'usage_diff' => 120,
            'rate_per_unit' => 1500,
            'estimated_cost' => 180000,
            'reading_date' => '2026-12-12',
        ]);

        $member = FamilyMember::create([
            'family_id' => $family->id,
            'user_id' => $user->id,
            'name' => 'Budi',
            'birth_date' => '1992-05-10',
            'gender' => 'male',
            'height_cm' => 170,
        ]);

        HealthLog::create([
            'family_id' => $family->id,
            'member_id' => $member->id,
            'log_date' => '2026-12-14',
            'weight_kg' => 66.5,
            'bmi' => 23.0,
            'condition_type' => 'routine_check',
        ]);

        // Noise from another family that MUST NOT appear
        $otherFamily = Family::create(['name' => 'Keluarga Lain']);
        Wallet::create([
            'family_id' => $otherFamily->id,
            'name' => 'Dompet Lain',
            'type' => 'bank',
            'initial_balance' => 9999999,
            'current_balance' => 9999999,
            'is_active' => true,
        ]);

        $this->actingAs($user)
            ->get(route('dashboard', ['month' => 12, 'year' => 2026]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Dashboard')
                ->where('filters.month', 12)
                ->where('filters.year', 2026)
                ->has('wallets', 1)
                ->where('overview.net_worth', 2000000)
                ->where('overview.monthly_expense', 400000)
                ->where('budgetSummary.remaining', 600000)
                ->where('expenseByCategory.0.name', 'Belanja Dapur')
                ->where('expenseByCategory.0.color', '#D97706')
                ->where('expenseByCategory.0.percentage', 100)
                ->has('sixMonthTrend', 6)
                ->has('dueBills', 1)
                ->where('dueBills.0.title', 'Internet Rumah')
                ->where('activeGoals.0.title', 'Dana Darurat')
                ->where('activeGoals.0.progress_percentage', 25)
                ->where('utilitySummary.electricity.usage', 120)
                ->where('utilitySummary.electricity.latest_stand', 1200)
                ->where('memberWeights.0.name', 'Budi')
                ->where('memberWeights.0.latest_weight_kg', 66.5)
                ->where('memberWeights.0.bmi', 23)
                ->where('memberWeights.0.bmi_label', 'Ideal')
            );

        Carbon::setTestNow();
    }
}
