<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Family;
use App\Models\FamilyMember;
use App\Models\User;
use App\Models\Wallet;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FamilyOnboardingTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_without_family_is_redirected_to_family_setup_from_dashboard(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->get('/dashboard');

        $response->assertRedirect(route('family.setup'));
    }

    public function test_user_can_create_new_family_with_default_member_wallets_and_categories(): void
    {
        $user = User::factory()->create(['name' => 'Budi Santoso']);

        $response = $this->actingAs($user)->post(route('family.store'), [
            'family_name' => 'Keluarga Santoso',
            'gender' => 'male',
        ]);

        $response->assertRedirect(route('dashboard'));

        $user->refresh();
        $this->assertNotNull($user->family_id);
        $this->assertSame('admin', $user->role);

        $family = Family::find($user->family_id);
        $this->assertNotNull($family);
        $this->assertSame('Keluarga Santoso', $family->name);
        $this->assertSame(8, strlen($family->invite_code));

        $this->assertDatabaseHas('family_members', [
            'family_id' => $family->id,
            'user_id' => $user->id,
            'name' => 'Budi Santoso',
            'gender' => 'male',
        ]);

        $wallets = Wallet::forFamily($family->id)->pluck('name')->all();
        $this->assertEqualsCanonicalizing(['Rekening Utama', 'Tabungan', 'Tunai'], $wallets);

        $this->assertGreaterThan(0, Category::forFamily($family->id)->where('type', 'income')->count());
        $this->assertGreaterThan(0, Category::forFamily($family->id)->where('type', 'expense')->count());
    }

    public function test_partner_can_join_existing_family_using_invite_code(): void
    {
        $family = Family::create(['name' => 'Keluarga Santoso']);
        $partner = User::factory()->create(['name' => 'Siti Aminah']);

        $response = $this->actingAs($partner)->post(route('family.join'), [
            'invite_code' => strtolower($family->invite_code),
            'gender' => 'female',
        ]);

        $response->assertRedirect(route('dashboard'));

        $partner->refresh();
        $this->assertSame($family->id, $partner->family_id);
        $this->assertSame('member', $partner->role);

        $this->assertDatabaseHas('family_members', [
            'family_id' => $family->id,
            'user_id' => $partner->id,
            'name' => 'Siti Aminah',
            'gender' => 'female',
        ]);
    }

    public function test_joining_with_invalid_invite_code_returns_validation_error(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->post(route('family.join'), [
            'invite_code' => 'ZZZZ9999',
            'gender' => 'female',
        ]);

        $response->assertSessionHasErrors('invite_code');
        $this->assertNull($user->fresh()->family_id);
    }

    public function test_profile_page_exposes_family_invite_code(): void
    {
        $family = Family::create(['name' => 'Keluarga Santoso']);
        $user = User::factory()->create([
            'family_id' => $family->id,
            'role' => 'admin',
        ]);

        $response = $this->actingAs($user)->get(route('profile.edit'));

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('Profile/Edit')
            ->where('family.name', 'Keluarga Santoso')
            ->where('family.invite_code', $family->invite_code)
        );
    }
}
