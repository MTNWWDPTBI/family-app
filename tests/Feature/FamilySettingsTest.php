<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Family;
use App\Models\Transaction;
use App\Models\User;
use App\Models\Wallet;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FamilySettingsTest extends TestCase
{
    use RefreshDatabase;

    public function test_family_settings_displays_invite_code_and_manages_categories(): void
    {
        $family = Family::create(['name' => 'Abah Family']);
        $user = User::factory()->create([
            'family_id' => $family->id,
            'role' => 'admin',
            'name' => 'Abah',
        ]);

        // View settings page
        $this->actingAs($user)
            ->get(route('family.settings'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Family/Settings')
                ->where('family.name', 'Abah Family')
                ->where('family.invite_code', $family->invite_code)
            );

        // Update family name
        $this->actingAs($user)
            ->patch(route('family.settings.update'), [
                'name' => 'Keluarga Abah',
            ])
            ->assertRedirect();

        $this->assertSame('Keluarga Abah', $family->fresh()->name);

        // Create category
        $this->actingAs($user)
            ->post(route('family.categories.store'), [
                'name' => 'Susu & Popok',
                'type' => 'expense',
                'icon' => 'baby',
                'color' => '#0284C7',
            ])
            ->assertRedirect();

        $category = Category::where('name', 'Susu & Popok')->firstOrFail();
        $this->assertSame($family->id, $category->family_id);
        $this->assertSame('baby', $category->icon);
        $this->assertSame('#0284C7', $category->color);

        // Update category
        $this->actingAs($user)
            ->patch(route('family.categories.update', $category), [
                'name' => 'Kebutuhan Anak',
                'type' => 'expense',
                'icon' => 'graduation-cap',
                'color' => '#7C3AED',
            ])
            ->assertRedirect();

        $this->assertSame('Kebutuhan Anak', $category->fresh()->name);

        // Used category cannot be deleted
        $wallet = Wallet::create([
            'family_id' => $family->id,
            'name' => 'Tunai',
            'type' => 'cash',
            'initial_balance' => 500000,
            'current_balance' => 500000,
            'is_active' => true,
        ]);

        $trx = Transaction::create([
            'family_id' => $family->id,
            'user_id' => $user->id,
            'wallet_id' => $wallet->id,
            'category_id' => $category->id,
            'type' => 'expense',
            'amount' => 50000,
            'transaction_date' => '2026-12-14',
        ]);

        $this->actingAs($user)
            ->delete(route('family.categories.destroy', $category))
            ->assertSessionHasErrors('category');

        // Unused category can be deleted
        $trx->delete();
        $this->actingAs($user)
            ->delete(route('family.categories.destroy', $category))
            ->assertRedirect();

        $this->assertDatabaseMissing('categories', ['id' => $category->id]);
    }

    public function test_cross_family_category_modification_is_forbidden(): void
    {
        $familyA = Family::create(['name' => 'Keluarga A']);
        $catA = Category::create([
            'family_id' => $familyA->id,
            'name' => 'Gaji',
            'type' => 'income',
            'icon' => 'briefcase',
            'color' => '#059669',
        ]);

        $familyB = Family::create(['name' => 'Keluarga B']);
        $userB = User::factory()->create(['family_id' => $familyB->id, 'role' => 'admin']);

        $this->actingAs($userB)
            ->delete(route('family.categories.destroy', $catA))
            ->assertForbidden();
    }
}
