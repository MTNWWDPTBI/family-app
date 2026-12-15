<?php

namespace Tests\Feature;

use App\Models\Family;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class DirectPasswordResetTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_reset_password_directly_with_valid_email_and_invite_code(): void
    {
        $family = Family::create(['name' => 'Keluarga Harmonis']);
        $user = User::factory()->create([
            'family_id' => $family->id,
            'role' => 'member',
            'email' => 'istri@example.com',
            'password' => Hash::make('old-password-123'),
        ]);

        $response = $this->post(route('password.email'), [
            'email' => 'istri@example.com',
            'invite_code' => strtolower($family->invite_code),
            'password' => 'new-secret-2026',
            'password_confirmation' => 'new-secret-2026',
        ]);

        $response->assertRedirect(route('login'));
        $response->assertSessionHas(
            'status',
            'Password berhasil diperbarui. Silakan login dengan password baru.'
        );

        $user->refresh();
        $this->assertTrue(Hash::check('new-secret-2026', $user->password));
        $this->assertFalse(Hash::check('old-password-123', $user->password));
    }

    public function test_direct_reset_rejects_mismatched_invite_code_with_clear_message(): void
    {
        $family = Family::create(['name' => 'Keluarga Harmonis']);
        $user = User::factory()->create([
            'family_id' => $family->id,
            'role' => 'member',
            'email' => 'suami@example.com',
            'password' => Hash::make('keep-old-pass'),
        ]);

        $response = $this->post(route('password.email'), [
            'email' => 'suami@example.com',
            'invite_code' => 'WRONG999',
            'password' => 'hacked-password',
            'password_confirmation' => 'hacked-password',
        ]);

        $response->assertSessionHasErrors([
            'email' => 'Email atau kode undangan keluarga tidak sesuai.',
        ]);

        $this->assertTrue(Hash::check('keep-old-pass', $user->fresh()->password));
    }

    public function test_direct_reset_is_rate_limited_after_five_attempts(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->post(route('password.email'), [
                'email' => 'nobody@example.com',
                'invite_code' => 'AAAA1111',
                'password' => 'password123',
                'password_confirmation' => 'password123',
            ])->assertStatus(302);
        }

        $this->post(route('password.email'), [
            'email' => 'nobody@example.com',
            'invite_code' => 'AAAA1111',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ])->assertStatus(429);
    }

    public function test_family_admin_can_reset_another_members_password_while_non_admin_and_other_family_cannot(): void
    {
        $familyA = Family::create(['name' => 'Keluarga A']);
        $adminA = User::factory()->create([
            'family_id' => $familyA->id,
            'role' => 'admin',
            'name' => 'Abah Admin',
        ]);
        $memberA = User::factory()->create([
            'family_id' => $familyA->id,
            'role' => 'member',
            'name' => 'Ibu Anggota',
            'password' => Hash::make('initial-pass'),
        ]);

        // Admin A resets Member A's password
        $this->actingAs($adminA)
            ->post(route('family.members.reset-password', $memberA), [
                'password' => 'reset-by-admin-99',
                'password_confirmation' => 'reset-by-admin-99',
            ])
            ->assertRedirect()
            ->assertSessionHas('status', 'Password akun Ibu Anggota berhasil direset.');

        $this->assertTrue(Hash::check('reset-by-admin-99', $memberA->fresh()->password));

        // Non-admin member cannot reset admin's password
        $this->actingAs($memberA)
            ->post(route('family.members.reset-password', $adminA), [
                'password' => 'unauthorized-123',
                'password_confirmation' => 'unauthorized-123',
            ])
            ->assertForbidden();

        // Admin from another family cannot reset Member A's password
        $familyB = Family::create(['name' => 'Keluarga B']);
        $adminB = User::factory()->create([
            'family_id' => $familyB->id,
            'role' => 'admin',
        ]);

        $this->actingAs($adminB)
            ->post(route('family.members.reset-password', $memberA), [
                'password' => 'cross-family-123',
                'password_confirmation' => 'cross-family-123',
            ])
            ->assertForbidden();
    }
}
