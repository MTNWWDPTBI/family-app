<?php

namespace Tests\Feature\Auth;

use App\Models\Category;
use App\Models\Family;
use App\Models\User;
use App\Models\Wallet;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RegistrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_screen_can_be_rendered(): void
    {
        $response = $this->get('/register');

        $response->assertStatus(200);
    }

    public function test_new_users_can_register_and_create_a_new_family(): void
    {
        $response = $this->post('/register', [
            'registration_mode' => 'create',
            'name' => 'Test User',
            'email' => 'test@example.com',
            'family_name' => 'Keluarga Test',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $this->assertAuthenticated();
        $response->assertRedirect(route('dashboard', absolute: false));

        $user = User::where('email', 'test@example.com')->firstOrFail();
        $this->assertSame('admin', $user->role);
        $this->assertNotNull($user->family_id);

        $family = Family::findOrFail($user->family_id);
        $this->assertSame('Keluarga Test', $family->name);
        $this->assertMatchesRegularExpression('/^[A-Z0-9]{8}$/', $family->invite_code);

        $this->assertDatabaseHas('family_members', [
            'family_id' => $family->id,
            'user_id' => $user->id,
            'name' => 'Test User',
        ]);
        $this->assertDatabaseHas('wallets', [
            'family_id' => $family->id,
            'name' => 'Dompet Tunai',
        ]);
        $this->assertGreaterThan(0, Category::forFamily($family->id)->count());
    }

    public function test_create_mode_requires_family_name(): void
    {
        $response = $this->post('/register', [
            'registration_mode' => 'create',
            'name' => 'Test User',
            'email' => 'missing-family@example.com',
            'family_name' => '',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertSessionHasErrors('family_name');
        $this->assertGuest();
    }

    public function test_new_user_can_join_existing_family_using_case_insensitive_invite_code(): void
    {
        $family = Family::create(['name' => 'Keluarga Pratama']);
        $initialWalletCount = Wallet::forFamily($family->id)->count();

        $response = $this->post('/register', [
            'registration_mode' => 'join',
            'name' => 'Siti Pratama',
            'email' => 'siti.pratama@example.com',
            'invite_code' => strtolower($family->invite_code),
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $this->assertAuthenticated();
        $response->assertRedirect(route('dashboard', absolute: false));

        $user = User::where('email', 'siti.pratama@example.com')->firstOrFail();
        $this->assertSame($family->id, $user->family_id);
        $this->assertSame('member', $user->role);

        $this->assertDatabaseHas('family_members', [
            'family_id' => $family->id,
            'user_id' => $user->id,
            'name' => 'Siti Pratama',
        ]);

        // Joining must not duplicate default wallets
        $this->assertSame($initialWalletCount, Wallet::forFamily($family->id)->count());
    }

    public function test_join_mode_rejects_unknown_invite_code_with_clear_error(): void
    {
        $response = $this->post('/register', [
            'registration_mode' => 'join',
            'name' => 'Siti Salah',
            'email' => 'siti.salah@example.com',
            'invite_code' => 'ZZZZ9999',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertSessionHasErrors([
            'invite_code' => 'Kode undangan keluarga tidak ditemukan. Periksa kembali kode 8 karakter Anda.',
        ]);
        $this->assertGuest();
        $this->assertDatabaseMissing('users', ['email' => 'siti.salah@example.com']);
    }
}
