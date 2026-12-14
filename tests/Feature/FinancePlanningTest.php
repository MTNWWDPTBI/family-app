<?php

namespace Tests\Feature;

use App\Models\Budget;
use App\Models\Category;
use App\Models\Family;
use App\Models\RecurringExpense;
use App\Models\SavingGoal;
use App\Models\Transaction;
use App\Models\User;
use App\Models\Wallet;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FinancePlanningTest extends TestCase
{
    use RefreshDatabase;

    private function createFamilyFixtures(): array
    {
        $family = Family::create(['name' => 'Keluarga Rencana']);
        $user = User::factory()->create([
            'family_id' => $family->id,
            'role' => 'admin',
        ]);

        $mainWallet = Wallet::create([
            'family_id' => $family->id,
            'name' => 'Rekening Utama',
            'type' => 'bank',
            'initial_balance' => 5000000,
            'current_balance' => 5000000,
            'is_active' => true,
        ]);

        $savingWallet = Wallet::create([
            'family_id' => $family->id,
            'name' => 'Tabungan',
            'type' => 'saving',
            'initial_balance' => 1000000,
            'current_balance' => 1000000,
            'is_active' => true,
        ]);

        $billsCategory = Category::create([
            'family_id' => $family->id,
            'name' => 'Internet & Listrik',
            'type' => 'expense',
            'icon' => 'zap',
            'color' => '#CA8A04',
        ]);

        $foodCategory = Category::create([
            'family_id' => $family->id,
            'name' => 'Belanja Dapur',
            'type' => 'expense',
            'icon' => 'shopping-basket',
            'color' => '#D97706',
        ]);

        $healthCategory = Category::create([
            'family_id' => $family->id,
            'name' => 'Kesehatan',
            'type' => 'expense',
            'icon' => 'heart-pulse',
            'color' => '#DC2626',
        ]);

        return compact('family', 'user', 'mainWallet', 'savingWallet', 'billsCategory', 'foodCategory', 'healthCategory');
    }

    public function test_recurring_expense_pay_now_records_expense_deducts_wallet_and_advances_due_date(): void
    {
        Carbon::setTestNow(Carbon::create(2026, 12, 14));

        $fx = $this->createFamilyFixtures();
        ['user' => $user, 'mainWallet' => $mainWallet, 'billsCategory' => $billsCategory] = $fx;

        $monthly = RecurringExpense::create([
            'family_id' => $user->family_id,
            'wallet_id' => $mainWallet->id,
            'category_id' => $billsCategory->id,
            'title' => 'Internet Rumah',
            'amount' => 350000,
            'frequency' => 'monthly',
            'next_due_date' => '2026-12-14',
            'auto_record' => false,
        ]);

        $weekly = RecurringExpense::create([
            'family_id' => $user->family_id,
            'wallet_id' => $mainWallet->id,
            'category_id' => $billsCategory->id,
            'title' => 'Galon Mingguan',
            'amount' => 50000,
            'frequency' => 'weekly',
            'next_due_date' => '2026-12-16',
            'auto_record' => false,
        ]);

        $this->actingAs($user)
            ->get(route('recurring-expenses.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Finance/RecurringExpenses/Index')
                ->where('recurringExpenses.0.title', 'Internet Rumah')
                ->where('recurringExpenses.0.status', 'due_today')
                ->where('recurringExpenses.1.title', 'Galon Mingguan')
                ->where('recurringExpenses.1.status', 'due_soon')
                ->where('recurringExpenses.1.status_label', 'H-2')
            );

        // Pay monthly bill -> deducts 350.000, advances due date to 2027-01-14
        $this->actingAs($user)
            ->post(route('recurring-expenses.pay-now', $monthly))
            ->assertRedirect();

        $this->assertEquals(4650000.0, (float) $mainWallet->fresh()->current_balance);
        $this->assertSame('2027-01-14', $monthly->fresh()->next_due_date->format('Y-m-d'));
        $this->assertDatabaseHas('transactions', [
            'family_id' => $user->family_id,
            'wallet_id' => $mainWallet->id,
            'type' => 'expense',
            'amount' => 350000,
        ]);

        // Pay weekly bill -> deducts 50.000, advances due date by 7 days to 2026-12-23
        $this->actingAs($user)
            ->post(route('recurring-expenses.pay-now', $weekly))
            ->assertRedirect();

        $this->assertEquals(4600000.0, (float) $mainWallet->fresh()->current_balance);
        $this->assertSame('2026-12-23', $weekly->fresh()->next_due_date->format('Y-m-d'));

        Carbon::setTestNow();
    }

    public function test_budgets_compute_safe_warning_and_danger_statuses(): void
    {
        $fx = $this->createFamilyFixtures();
        ['user' => $user, 'mainWallet' => $mainWallet, 'billsCategory' => $billsCategory, 'foodCategory' => $foodCategory, 'healthCategory' => $healthCategory] = $fx;

        // Safe (<75%): 500.000 / 1.000.000 = 50%
        $this->actingAs($user)->post(route('budgets.store'), [
            'category_id' => $healthCategory->id,
            'period_month' => 12,
            'period_year' => 2026,
            'amount_limit' => 1000000,
        ])->assertRedirect();

        // Warning (75%-99%): 800.000 / 1.000.000 = 80%
        $this->actingAs($user)->post(route('budgets.store'), [
            'category_id' => $foodCategory->id,
            'period_month' => 12,
            'period_year' => 2026,
            'amount_limit' => 1000000,
        ])->assertRedirect();

        // Danger (>=100%): 1.100.000 / 1.000.000 = 110%
        $this->actingAs($user)->post(route('budgets.store'), [
            'category_id' => $billsCategory->id,
            'period_month' => 12,
            'period_year' => 2026,
            'amount_limit' => 1000000,
        ])->assertRedirect();

        Transaction::create([
            'family_id' => $user->family_id,
            'user_id' => $user->id,
            'wallet_id' => $mainWallet->id,
            'category_id' => $healthCategory->id,
            'type' => 'expense',
            'amount' => 500000,
            'transaction_date' => '2026-12-10',
        ]);

        Transaction::create([
            'family_id' => $user->family_id,
            'user_id' => $user->id,
            'wallet_id' => $mainWallet->id,
            'category_id' => $foodCategory->id,
            'type' => 'expense',
            'amount' => 800000,
            'transaction_date' => '2026-12-11',
        ]);

        Transaction::create([
            'family_id' => $user->family_id,
            'user_id' => $user->id,
            'wallet_id' => $mainWallet->id,
            'category_id' => $billsCategory->id,
            'type' => 'expense',
            'amount' => 1100000,
            'transaction_date' => '2026-12-12',
        ]);

        $this->actingAs($user)
            ->get(route('budgets.index', ['month' => 12, 'year' => 2026]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Finance/Budgets/Index')
                ->where('budgets.0.status', 'danger')
                ->where('budgets.0.percentage', 110)
                ->where('budgets.1.status', 'warning')
                ->where('budgets.1.percentage', 80)
                ->where('budgets.2.status', 'safe')
                ->where('budgets.2.percentage', 50)
            );
    }

    public function test_saving_goal_calculations_and_contribute_auto_achieves_goal(): void
    {
        Carbon::setTestNow(Carbon::create(2026, 12, 14));

        $fx = $this->createFamilyFixtures();
        ['user' => $user, 'mainWallet' => $mainWallet, 'savingWallet' => $savingWallet] = $fx;

        $this->actingAs($user)->post(route('saving-goals.store'), [
            'title' => 'Dana Liburan Keluarga',
            'target_amount' => 1200000,
            'current_amount' => 0,
            'start_date' => '2026-12-14',
            'deadline_date' => '2027-02-12', // 60 days -> 9 weeks, 2 months
            'linked_wallet_id' => $savingWallet->id,
        ])->assertRedirect();

        $goal = SavingGoal::where('title', 'Dana Liburan Keluarga')->firstOrFail();

        $this->actingAs($user)
            ->get(route('saving-goals.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Finance/SavingGoals/Index')
                ->where('goals.0.remaining_amount', 1200000)
                ->where('goals.0.days_remaining', 60)
                ->where('goals.0.months_remaining', 2)
                ->where('goals.0.recommended_monthly', 600000)
            );

        // Contribute 700.000 via transfer (main -> saving)
        $this->actingAs($user)
            ->post(route('saving-goals.contribute', $goal), [
                'mode' => 'transfer',
                'amount' => 700000,
                'wallet_id' => $mainWallet->id,
                'destination_wallet_id' => $savingWallet->id,
                'transaction_date' => '2026-12-14',
                'note' => 'Setoran pertama',
            ])
            ->assertRedirect();

        $this->assertEquals(4300000.0, (float) $mainWallet->fresh()->current_balance);
        $this->assertEquals(1700000.0, (float) $savingWallet->fresh()->current_balance);
        $this->assertEquals(700000.0, (float) $goal->fresh()->current_amount);
        $this->assertSame('in_progress', $goal->fresh()->status);

        // Contribute remaining 500.000 via direct allocation -> status becomes 'achieved'
        $this->actingAs($user)
            ->post(route('saving-goals.contribute', $goal), [
                'mode' => 'direct',
                'amount' => 500000,
                'wallet_id' => $savingWallet->id,
                'transaction_date' => '2026-12-14',
                'note' => 'Pelunasan target',
            ])
            ->assertRedirect();

        $this->assertEquals(1200000.0, (float) $goal->fresh()->current_amount);
        $this->assertSame('achieved', $goal->fresh()->status);
        $this->assertSame(2, Transaction::where('goal_id', $goal->id)->count());

        Carbon::setTestNow();
    }

    public function test_cross_family_access_to_planning_resources_is_forbidden(): void
    {
        $fxA = $this->createFamilyFixtures();
        $goalA = SavingGoal::create([
            'family_id' => $fxA['family']->id,
            'title' => 'Target Keluarga A',
            'target_amount' => 1000000,
            'current_amount' => 0,
            'start_date' => '2026-12-01',
            'status' => 'in_progress',
        ]);

        $familyB = Family::create(['name' => 'Keluarga B']);
        $userB = User::factory()->create(['family_id' => $familyB->id, 'role' => 'admin']);

        $this->actingAs($userB)
            ->delete(route('saving-goals.destroy', $goalA))
            ->assertForbidden();
    }
}
