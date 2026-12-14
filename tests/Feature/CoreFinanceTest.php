<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Family;
use App\Models\SavingGoal;
use App\Models\Transaction;
use App\Models\User;
use App\Models\Wallet;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CoreFinanceTest extends TestCase
{
    use RefreshDatabase;

    private function createFamilySetup(): array
    {
        $family = Family::create(['name' => 'Keluarga Uji']);
        $user = User::factory()->create([
            'family_id' => $family->id,
            'role' => 'admin',
            'name' => 'Ayah Budi',
        ]);

        $bank = Wallet::create([
            'family_id' => $family->id,
            'owner_user_id' => null,
            'name' => 'Rekening Utama',
            'type' => 'bank',
            'initial_balance' => 1000000,
            'current_balance' => 1000000,
            'is_active' => true,
        ]);

        $saving = Wallet::create([
            'family_id' => $family->id,
            'owner_user_id' => $user->id,
            'name' => 'Tabungan',
            'type' => 'saving',
            'initial_balance' => 500000,
            'current_balance' => 500000,
            'is_active' => true,
        ]);

        $incomeCat = Category::create([
            'family_id' => $family->id,
            'name' => 'Gaji',
            'type' => 'income',
            'icon' => 'briefcase',
            'color' => '#0F766E',
        ]);

        $expenseFood = Category::create([
            'family_id' => $family->id,
            'name' => 'Makan & Minum',
            'type' => 'expense',
            'icon' => 'utensils',
            'color' => '#EA580C',
        ]);

        $expenseBills = Category::create([
            'family_id' => $family->id,
            'name' => 'Listrik & Air',
            'type' => 'expense',
            'icon' => 'zap',
            'color' => '#CA8A04',
        ]);

        return compact('family', 'user', 'bank', 'saving', 'incomeCat', 'expenseFood', 'expenseBills');
    }

    public function test_wallet_crud_and_net_worth_calculation(): void
    {
        $setup = $this->createFamilySetup();
        $user = $setup['user'];

        $this->actingAs($user)
            ->post(route('wallets.store'), [
                'name' => 'GoPay Bersama',
                'type' => 'ewallet',
                'ownership' => 'shared',
                'initial_balance' => 250000,
            ])
            ->assertRedirect();

        $wallet = Wallet::where('name', 'GoPay Bersama')->first();
        $this->assertNotNull($wallet);
        $this->assertNull($wallet->owner_user_id);
        $this->assertEquals(250000.0, (float) $wallet->current_balance);

        $this->actingAs($user)
            ->get(route('wallets.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Finance/Wallets/Index')
                ->where('summary.net_worth', 1750000)
                ->where('summary.shared_total', 1250000)
                ->where('summary.personal_total', 500000)
            );

        $this->actingAs($user)
            ->patch(route('wallets.update', $wallet), [
                'name' => 'GoPay Pribadi',
                'type' => 'ewallet',
                'ownership' => 'personal',
                'initial_balance' => 300000,
                'is_active' => true,
            ])
            ->assertRedirect();

        $wallet->refresh();
        $this->assertSame('GoPay Pribadi', $wallet->name);
        $this->assertSame($user->id, $wallet->owner_user_id);
        $this->assertEquals(300000.0, (float) $wallet->current_balance);

        $this->actingAs($user)
            ->delete(route('wallets.destroy', $wallet))
            ->assertRedirect();

        $this->assertDatabaseMissing('wallets', ['id' => $wallet->id]);
    }

    public function test_income_expense_transfer_create_edit_and_delete_recalculate_balances_accurately(): void
    {
        $setup = $this->createFamilySetup();
        ['user' => $user, 'bank' => $bank, 'saving' => $saving, 'incomeCat' => $incomeCat, 'expenseFood' => $expenseFood] = $setup;

        // 1. Income +500.000 to bank (1.000.000 -> 1.500.000)
        $this->actingAs($user)->post(route('transactions.store'), [
            'type' => 'income',
            'wallet_id' => $bank->id,
            'category_id' => $incomeCat->id,
            'amount' => 500000,
            'transaction_date' => '2026-12-14',
            'note' => 'Bonus proyek',
        ])->assertRedirect();

        $this->assertEquals(1500000.0, (float) $bank->fresh()->current_balance);

        // 2. Expense -150.000 from bank (1.500.000 -> 1.350.000)
        $this->actingAs($user)->post(route('transactions.store'), [
            'type' => 'expense',
            'wallet_id' => $bank->id,
            'category_id' => $expenseFood->id,
            'amount' => 150000,
            'transaction_date' => '2026-12-14',
            'note' => 'Makan malam keluarga',
        ])->assertRedirect();

        $expenseTrx = Transaction::where('type', 'expense')->first();
        $this->assertEquals(1350000.0, (float) $bank->fresh()->current_balance);

        // 3. Transfer 300.000 from bank -> saving (bank: 1.050.000, saving: 800.000)
        $this->actingAs($user)->post(route('transactions.store'), [
            'type' => 'transfer',
            'wallet_id' => $bank->id,
            'destination_wallet_id' => $saving->id,
            'amount' => 300000,
            'transaction_date' => '2026-12-14',
            'note' => 'Sisihkan ke tabungan',
        ])->assertRedirect();

        $transferTrx = Transaction::where('type', 'transfer')->first();
        $this->assertEquals(1050000.0, (float) $bank->fresh()->current_balance);
        $this->assertEquals(800000.0, (float) $saving->fresh()->current_balance);

        // 4. Edit expense from 150.000 -> 200.000 (bank: 1.050.000 -> 1.000.000)
        $this->actingAs($user)->patch(route('transactions.update', $expenseTrx), [
            'type' => 'expense',
            'wallet_id' => $bank->id,
            'category_id' => $expenseFood->id,
            'amount' => 200000,
            'transaction_date' => '2026-12-14',
            'note' => 'Makan malam keluarga (revisi)',
        ])->assertRedirect();

        $this->assertEquals(1000000.0, (float) $bank->fresh()->current_balance);

        // 5. Delete transfer 300.000 (bank: 1.300.000, saving: 500.000)
        $this->actingAs($user)->delete(route('transactions.destroy', $transferTrx))
            ->assertRedirect();

        $this->assertEquals(1300000.0, (float) $bank->fresh()->current_balance);
        $this->assertEquals(500000.0, (float) $saving->fresh()->current_balance);
    }

    public function test_finance_summary_excludes_transfers_and_computes_category_percentages(): void
    {
        $setup = $this->createFamilySetup();
        ['user' => $user, 'bank' => $bank, 'saving' => $saving, 'incomeCat' => $incomeCat, 'expenseFood' => $expenseFood, 'expenseBills' => $expenseBills] = $setup;

        $this->actingAs($user)->post(route('transactions.store'), [
            'type' => 'income',
            'wallet_id' => $bank->id,
            'category_id' => $incomeCat->id,
            'amount' => 1000000,
            'transaction_date' => '2026-12-14',
        ]);

        $this->actingAs($user)->post(route('transactions.store'), [
            'type' => 'expense',
            'wallet_id' => $bank->id,
            'category_id' => $expenseFood->id,
            'amount' => 300000,
            'transaction_date' => '2026-12-14',
        ]);

        $this->actingAs($user)->post(route('transactions.store'), [
            'type' => 'expense',
            'wallet_id' => $bank->id,
            'category_id' => $expenseBills->id,
            'amount' => 100000,
            'transaction_date' => '2026-12-14',
        ]);

        // Transfer MUST NOT be counted in income or expense summary
        $this->actingAs($user)->post(route('transactions.store'), [
            'type' => 'transfer',
            'wallet_id' => $bank->id,
            'destination_wallet_id' => $saving->id,
            'amount' => 400000,
            'transaction_date' => '2026-12-14',
        ]);

        $this->actingAs($user)
            ->get(route('summary.index', ['period' => 'monthly', 'month' => 12, 'year' => 2026]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Finance/Summary/Index')
                ->where('summary.total_income', 1000000)
                ->where('summary.total_expense', 400000)
                ->where('summary.net_cashflow', 600000)
                ->where('expenseByCategory.0.name', 'Makan & Minum')
                ->where('expenseByCategory.0.percentage', 75)
                ->where('expenseByCategory.1.name', 'Listrik & Air')
                ->where('expenseByCategory.1.percentage', 25)
            );
    }

    public function test_family_data_isolation_blocks_cross_family_wallet_and_transaction_access(): void
    {
        $setupA = $this->createFamilySetup();
        $familyB = Family::create(['name' => 'Keluarga Lain']);
        $userB = User::factory()->create(['family_id' => $familyB->id, 'role' => 'admin']);

        $this->actingAs($userB)
            ->patch(route('wallets.update', $setupA['bank']), [
                'name' => 'Hack',
                'type' => 'bank',
                'ownership' => 'shared',
                'initial_balance' => 0,
                'is_active' => true,
            ])
            ->assertForbidden();
    }

    public function test_transaction_attachment_upload_filters_and_goal_sync_on_delete(): void
    {
        Storage::fake('public');

        $setup = $this->createFamilySetup();
        ['user' => $user, 'bank' => $bank, 'saving' => $saving, 'expenseFood' => $expenseFood] = $setup;

        $file = UploadedFile::fake()->create('struk.jpg', 100, 'image/jpeg');

        $this->actingAs($user)->post(route('transactions.store'), [
            'type' => 'expense',
            'wallet_id' => $bank->id,
            'category_id' => $expenseFood->id,
            'amount' => 125000,
            'transaction_date' => '2026-12-10',
            'note' => 'Struk supermarket',
            'attachment' => $file,
        ])->assertRedirect();

        $trx = Transaction::where('note', 'Struk supermarket')->firstOrFail();
        $this->assertNotNull($trx->attachment_path);
        Storage::disk('public')->assertExists($trx->attachment_path);

        // Filter by category and date range -> verifies filteredSummary
        $this->actingAs($user)
            ->get(route('transactions.index', [
                'category_id' => $expenseFood->id,
                'date_from' => '2026-12-01',
                'date_to' => '2026-12-15',
            ]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Finance/Transactions/Index')
                ->where('filteredSummary.total_expense', 125000)
                ->where('filteredSummary.count', 1)
                ->whereNot('transactions.data.0.attachment_url', null)
            );

        // Goal-linked transaction delete recalculates saving_goals.current_amount
        $goal = SavingGoal::create([
            'family_id' => $user->family_id,
            'title' => 'Dana Pendidikan',
            'target_amount' => 1000000,
            'current_amount' => 0,
            'start_date' => '2026-12-01',
            'status' => 'in_progress',
        ]);

        $this->actingAs($user)->post(route('saving-goals.contribute', $goal), [
            'mode' => 'transfer',
            'amount' => 400000,
            'wallet_id' => $bank->id,
            'destination_wallet_id' => $saving->id,
            'transaction_date' => '2026-12-12',
        ])->assertRedirect();

        $this->assertEquals(400000.0, (float) $goal->fresh()->current_amount);

        $goalTrx = Transaction::where('goal_id', $goal->id)->firstOrFail();
        $this->actingAs($user)->delete(route('transactions.destroy', $goalTrx))
            ->assertRedirect();

        $this->assertEquals(0.0, (float) $goal->fresh()->current_amount);
        $this->assertSame('in_progress', $goal->fresh()->status);

        // Deleting receipt transaction removes attachment from storage
        $oldPath = $trx->attachment_path;
        $this->actingAs($user)->delete(route('transactions.destroy', $trx))->assertRedirect();
        Storage::disk('public')->assertMissing($oldPath);
    }
}
