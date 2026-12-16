<?php

namespace Tests\Feature;

use App\Models\Budget;
use App\Models\Category;
use App\Models\Family;
use App\Models\FamilyMember;
use App\Models\HealthLog;
use App\Models\SavingGoal;
use App\Models\Transaction;
use App\Models\User;
use App\Models\UtilityReading;
use App\Models\Wallet;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class EndToEndInputAuditTest extends TestCase
{
    use RefreshDatabase;

    public function test_fresh_registration_auto_provisions_family_member_categories_and_wallets_and_saves_all_modules(): void
    {
        Storage::fake('public');

        // 1. Fresh user registration
        $this->post('/register', [
            'registration_mode' => 'create',
            'name' => 'Rina Trial',
            'email' => 'rina.trial@example.com',
            'family_name' => 'Keluarga Rina Trial',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ])->assertRedirect(route('dashboard', absolute: false));

        $user = User::where('email', 'rina.trial@example.com')->firstOrFail();
        $this->assertNotNull($user->family_id);
        $this->assertSame('admin', $user->role);

        $family = Family::findOrFail($user->family_id);
        $this->assertSame('Keluarga Rina Trial', $family->name);

        // Auto-provisioned member, categories, and wallets (including Dompet Tunai)
        $this->assertDatabaseHas('family_members', [
            'family_id' => $family->id,
            'user_id' => $user->id,
            'name' => 'Rina Trial',
        ]);
        $this->assertDatabaseHas('wallets', [
            'family_id' => $family->id,
            'name' => 'Dompet Tunai',
            'type' => 'cash',
        ]);
        $this->assertGreaterThanOrEqual(5, Category::forFamily($family->id)->where('type', 'income')->count());
        $this->assertGreaterThanOrEqual(10, Category::forFamily($family->id)->where('type', 'expense')->count());

        // Immediately can load dashboard (not redirected to /family/setup)
        $this->actingAs($user)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Dashboard')
                ->has('wallets', 3)
            );

        $cashWallet = Wallet::forFamily($family->id)->where('type', 'cash')->firstOrFail();
        $bankWallet = Wallet::forFamily($family->id)->where('type', 'bank')->firstOrFail();
        $savingWallet = Wallet::forFamily($family->id)->where('type', 'saving')->firstOrFail();
        $incomeCat = Category::forFamily($family->id)->where('type', 'income')->firstOrFail();
        $expenseCat = Category::forFamily($family->id)->where('type', 'expense')->firstOrFail();

        // Also add an e-wallet with formatted Indonesian currency string
        $this->actingAs($user)->post(route('wallets.store'), [
            'name' => 'GoPay Keluarga',
            'type' => 'ewallet',
            'ownership' => 'shared',
            'initial_balance' => '250.000',
        ])->assertRedirect();

        $ewallet = Wallet::forFamily($family->id)->where('name', 'GoPay Keluarga')->firstOrFail();
        $this->assertEquals(250000.0, (float) $ewallet->current_balance);

        // 2. Transactions: Income, Expense (with receipt), and Transfer across wallet types (including formatted currency)
        $this->actingAs($user)->post(route('transactions.store'), [
            'type' => 'income',
            'wallet_id' => $bankWallet->id,
            'category_id' => $incomeCat->id,
            'amount' => '5.000.000',
            'transaction_date' => '2026-12-16',
            'note' => 'Gaji bulanan',
        ])->assertRedirect();

        $this->assertEquals(5000000.0, (float) $bankWallet->fresh()->current_balance);

        $receipt = UploadedFile::fake()->create('struk-belanja.jpg', 80, 'image/jpeg');
        $this->actingAs($user)->post(route('transactions.store'), [
            'type' => 'expense',
            'wallet_id' => $cashWallet->id,
            'category_id' => $expenseCat->id,
            'amount' => '150.000',
            'transaction_date' => '2026-12-16',
            'note' => 'Belanja pasar',
            'attachment' => $receipt,
        ])->assertRedirect();

        $this->assertEquals(-150000.0, (float) $cashWallet->fresh()->current_balance);
        $expenseTrx = Transaction::forFamily($family->id)->where('type', 'expense')->firstOrFail();
        $this->assertNotNull($expenseTrx->attachment_path);
        Storage::disk('public')->assertExists($expenseTrx->attachment_path);

        // Transfer from bank (personal) to saving (shared, owner_user_id null)
        $this->actingAs($user)->post(route('transactions.store'), [
            'type' => 'transfer',
            'wallet_id' => $bankWallet->id,
            'destination_wallet_id' => $savingWallet->id,
            'amount' => '1.000.000',
            'transaction_date' => '2026-12-16',
            'note' => 'Transfer ke tabungan bersama',
        ])->assertRedirect();

        $this->assertEquals(4000000.0, (float) $bankWallet->fresh()->current_balance);
        $this->assertEquals(1000000.0, (float) $savingWallet->fresh()->current_balance);

        // Transfer from bank to ewallet
        $this->actingAs($user)->post(route('transactions.store'), [
            'type' => 'transfer',
            'wallet_id' => $bankWallet->id,
            'destination_wallet_id' => $ewallet->id,
            'amount' => '500.000',
            'transaction_date' => '2026-12-16',
            'note' => 'Top up GoPay',
        ])->assertRedirect();

        $this->assertEquals(3500000.0, (float) $bankWallet->fresh()->current_balance);
        $this->assertEquals(750000.0, (float) $ewallet->fresh()->current_balance);

        // 3. Utility Readings: Postpaid water & Prepaid electricity using comma decimals
        $meterPhoto = UploadedFile::fake()->create('meter.png', 90, 'image/png');
        $this->actingAs($user)->post(route('utilities.store'), [
            'utility_type' => 'water',
            'meter_name' => 'PDAM Utama',
            'reading_type' => 'postpaid',
            'reading_value' => '120,5',
            'rate_per_unit' => '5.000',
            'reading_date' => '2026-12-01',
            'photo' => $meterPhoto,
        ])->assertRedirect(route('utilities.index', ['tab' => 'water']));

        $this->actingAs($user)->post(route('utilities.store'), [
            'utility_type' => 'water',
            'meter_name' => 'PDAM Utama',
            'reading_type' => 'postpaid',
            'reading_value' => '135,75',
            'rate_per_unit' => '5.000',
            'reading_date' => '2026-12-16',
        ])->assertRedirect(route('utilities.index', ['tab' => 'water']));

        $waterSecond = UtilityReading::forFamily($family->id)->where('utility_type', 'water')->latest('id')->firstOrFail();
        $this->assertEquals(15.25, (float) $waterSecond->usage_diff);
        $this->assertEquals(76250.0, (float) $waterSecond->estimated_cost);

        // Prepaid electricity topup + subsequent check
        $this->actingAs($user)->post(route('utilities.store'), [
            'utility_type' => 'electricity',
            'meter_name' => 'PLN Token',
            'reading_type' => 'prepaid',
            'is_topup' => true,
            'reading_value' => '250,5',
            'rate_per_unit' => '1.445',
            'reading_date' => '2026-12-10',
        ])->assertRedirect(route('utilities.index', ['tab' => 'electricity']));

        $this->actingAs($user)->post(route('utilities.store'), [
            'utility_type' => 'electricity',
            'meter_name' => 'PLN Token',
            'reading_type' => 'prepaid',
            'is_topup' => false,
            'reading_value' => '200,25',
            'rate_per_unit' => '1.445',
            'reading_date' => '2026-12-16',
        ])->assertRedirect(route('utilities.index', ['tab' => 'electricity']));

        $elecLatest = UtilityReading::forFamily($family->id)->where('utility_type', 'electricity')->latest('id')->firstOrFail();
        $this->assertEquals(50.25, (float) $elecLatest->usage_diff);

        // 4. Health: add member & store log with Indonesian comma decimals
        $this->actingAs($user)->post(route('health.members.store'), [
            'name' => 'Adik Bima',
            'birth_date' => '2022-05-10',
            'gender' => 'male',
            'height_cm' => '102,5',
            'target_weight_kg' => '16,5',
        ])->assertRedirect();

        $child = FamilyMember::forFamily($family->id)->where('name', 'Adik Bima')->firstOrFail();
        $this->assertEquals(102.5, (float) $child->height_cm);
        $this->assertEquals(16.5, (float) $child->target_weight_kg);

        $this->actingAs($user)->post(route('health.logs.store'), [
            'member_id' => $child->id,
            'log_date' => '2026-12-16',
            'condition_type' => 'routine_check',
            'weight_kg' => '15,8',
            'height_cm' => '103,2',
            'body_temp' => '36,7',
            'notes' => 'Sehat dan aktif',
        ])->assertRedirect();

        $healthLog = HealthLog::forFamily($family->id)->where('member_id', $child->id)->firstOrFail();
        $this->assertEquals(15.8, (float) $healthLog->weight_kg);
        $this->assertEquals(103.2, (float) $healthLog->height_cm);
        $this->assertEquals(36.7, (float) $healthLog->body_temp);
        $this->assertEquals(103.2, (float) $child->fresh()->height_cm);

        // 5. Budget, Saving Goal, Recurring Expense with formatted currency
        $this->actingAs($user)->post(route('budgets.store'), [
            'category_id' => $expenseCat->id,
            'period_month' => 12,
            'period_year' => 2026,
            'amount_limit' => '2.500.000',
        ])->assertRedirect();

        $this->assertDatabaseHas('budgets', [
            'family_id' => $family->id,
            'category_id' => $expenseCat->id,
            'amount_limit' => 2500000,
        ]);

        $this->actingAs($user)->post(route('saving-goals.store'), [
            'title' => 'Dana Darurat',
            'target_amount' => '10.000.000',
            'current_amount' => '500.000',
            'start_date' => '2026-12-16',
            'deadline_date' => '2027-12-16',
            'linked_wallet_id' => $savingWallet->id,
        ])->assertRedirect();

        $goal = SavingGoal::forFamily($family->id)->where('title', 'Dana Darurat')->firstOrFail();
        $this->assertEquals(10000000.0, (float) $goal->target_amount);
        $this->assertEquals(500000.0, (float) $goal->current_amount);

        $this->actingAs($user)->post(route('saving-goals.contribute', $goal), [
            'mode' => 'transfer',
            'amount' => '250.000',
            'wallet_id' => $bankWallet->id,
            'destination_wallet_id' => $savingWallet->id,
            'transaction_date' => '2026-12-16',
        ])->assertRedirect();

        $this->assertEquals(750000.0, (float) $goal->fresh()->current_amount);
        $this->assertEquals(3250000.0, (float) $bankWallet->fresh()->current_balance);
        $this->assertEquals(1250000.0, (float) $savingWallet->fresh()->current_balance);

        $this->actingAs($user)->post(route('recurring-expenses.store'), [
            'title' => 'WiFi Rumah',
            'wallet_id' => $bankWallet->id,
            'category_id' => $expenseCat->id,
            'amount' => '375.000',
            'frequency' => 'monthly',
            'next_due_date' => '2026-12-20',
            'auto_record' => true,
        ])->assertRedirect();

        $this->assertDatabaseHas('recurring_expenses', [
            'family_id' => $family->id,
            'title' => 'WiFi Rumah',
            'amount' => 375000,
        ]);
    }

    public function test_partner_in_same_family_can_transact_with_shared_and_other_member_wallets(): void
    {
        $family = Family::create(['name' => 'Keluarga Bersama']);
        $admin = User::factory()->create(['family_id' => $family->id, 'role' => 'admin']);
        $partner = User::factory()->create(['family_id' => $family->id, 'role' => 'member']);

        $adminPersonalWallet = Wallet::create([
            'family_id' => $family->id,
            'owner_user_id' => $admin->id,
            'name' => 'Dompet Admin',
            'type' => 'cash',
            'initial_balance' => 1000000,
            'current_balance' => 1000000,
            'is_active' => true,
        ]);

        $sharedWallet = Wallet::create([
            'family_id' => $family->id,
            'owner_user_id' => null,
            'name' => 'Tabungan Bersama',
            'type' => 'saving',
            'initial_balance' => 500000,
            'current_balance' => 500000,
            'is_active' => true,
        ]);

        $expenseCat = Category::create([
            'family_id' => $family->id,
            'name' => 'Makan & Minum',
            'type' => 'expense',
            'icon' => 'utensils',
            'color' => '#EA580C',
        ]);

        // Partner can record expense on shared wallet AND on admin's wallet in same family
        $this->actingAs($partner)->post(route('transactions.store'), [
            'type' => 'expense',
            'wallet_id' => $sharedWallet->id,
            'category_id' => $expenseCat->id,
            'amount' => 100000,
            'transaction_date' => '2026-12-16',
        ])->assertRedirect();

        $this->actingAs($partner)->post(route('transactions.store'), [
            'type' => 'transfer',
            'wallet_id' => $adminPersonalWallet->id,
            'destination_wallet_id' => $sharedWallet->id,
            'amount' => 200000,
            'transaction_date' => '2026-12-16',
        ])->assertRedirect();

        $this->assertEquals(800000.0, (float) $adminPersonalWallet->fresh()->current_balance);
        $this->assertEquals(600000.0, (float) $sharedWallet->fresh()->current_balance);
    }

    public function test_cross_family_relation_ids_are_rejected_with_validation_errors(): void
    {
        $familyA = Family::create(['name' => 'Keluarga A']);
        $userA = User::factory()->create(['family_id' => $familyA->id, 'role' => 'admin']);
        $walletA = Wallet::create([
            'family_id' => $familyA->id,
            'name' => 'Dompet A',
            'type' => 'cash',
            'initial_balance' => 100000,
            'current_balance' => 100000,
            'is_active' => true,
        ]);
        $catA = Category::create([
            'family_id' => $familyA->id,
            'name' => 'Belanja A',
            'type' => 'expense',
            'icon' => 'shopping-basket',
            'color' => '#D97706',
        ]);
        $memberA = FamilyMember::create([
            'family_id' => $familyA->id,
            'name' => 'Anggota A',
            'gender' => 'male',
        ]);

        $familyB = Family::create(['name' => 'Keluarga B']);
        $userB = User::factory()->create(['family_id' => $familyB->id, 'role' => 'admin']);

        $this->actingAs($userB)->post(route('transactions.store'), [
            'type' => 'expense',
            'wallet_id' => $walletA->id,
            'category_id' => $catA->id,
            'amount' => 50000,
            'transaction_date' => '2026-12-16',
        ])->assertSessionHasErrors(['wallet_id', 'category_id']);

        $this->actingAs($userB)->post(route('health.logs.store'), [
            'member_id' => $memberA->id,
            'log_date' => '2026-12-16',
            'condition_type' => 'routine_check',
            'weight_kg' => 60,
        ])->assertSessionHasErrors(['member_id']);
    }
}
