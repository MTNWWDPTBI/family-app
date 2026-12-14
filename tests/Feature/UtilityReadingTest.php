<?php

namespace Tests\Feature;

use App\Models\Family;
use App\Models\User;
use App\Models\UtilityReading;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class UtilityReadingTest extends TestCase
{
    use RefreshDatabase;

    private function createUserWithFamily(): User
    {
        $family = Family::create(['name' => 'Keluarga Utilitas']);

        return User::factory()->create([
            'family_id' => $family->id,
            'role' => 'admin',
            'name' => 'Ayah Andi',
        ]);
    }

    public function test_postpaid_water_reading_computes_usage_diff_and_estimated_cost(): void
    {
        Carbon::setTestNow(Carbon::create(2026, 12, 10));
        $user = $this->createUserWithFamily();

        // First reading (baseline) -> usage_diff = 0
        $this->actingAs($user)->post(route('utilities.store'), [
            'utility_type' => 'water',
            'meter_name' => 'Meteran Air PDAM',
            'reading_type' => 'postpaid',
            'reading_value' => 120.5,
            'rate_per_unit' => 5000,
            'reading_date' => '2026-12-01',
        ])->assertRedirect(route('utilities.index', ['tab' => 'water']));

        $first = UtilityReading::firstOrFail();
        $this->assertEquals(0.0, (float) $first->usage_diff);
        $this->assertEquals(0.0, (float) $first->estimated_cost);

        // Second reading -> usage_diff = 135.5 - 120.5 = 15.0, cost = 15 * 5000 = 75.000
        $this->actingAs($user)->post(route('utilities.store'), [
            'utility_type' => 'water',
            'meter_name' => 'Meteran Air PDAM',
            'reading_type' => 'postpaid',
            'reading_value' => 135.5,
            'rate_per_unit' => 5000,
            'reading_date' => '2026-12-10',
        ])->assertRedirect(route('utilities.index', ['tab' => 'water']));

        $this->actingAs($user)
            ->get(route('utilities.index', ['tab' => 'water']))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Utilities/Index')
                ->where('activeTab', 'water')
                ->where('stats.total_usage', 15)
                ->where('stats.average_daily_usage', 1.5)
                ->where('stats.estimated_monthly_cost', 75000)
                ->where('defaults.water.rate_per_unit', 5000)
                ->has('monthlyTrend', 6)
            );

        Carbon::setTestNow();
    }

    public function test_prepaid_electricity_supports_topup_reset_and_countdown_usage(): void
    {
        Carbon::setTestNow(Carbon::create(2026, 12, 14));
        $user = $this->createUserWithFamily();

        // Topup token -> stand 200 kWh, is_topup = true -> usage_diff = 0
        $this->actingAs($user)->post(route('utilities.store'), [
            'utility_type' => 'electricity',
            'meter_name' => 'Meteran Token',
            'reading_type' => 'prepaid',
            'is_topup' => true,
            'reading_value' => 200,
            'rate_per_unit' => 1500,
            'reading_date' => '2026-12-10',
            'note' => 'Isi token baru',
        ])->assertRedirect(route('utilities.index', ['tab' => 'electricity']));

        $topup = UtilityReading::firstOrFail();
        $this->assertTrue($topup->is_topup);
        $this->assertEquals(0.0, (float) $topup->usage_diff);

        // Next check -> stand 140 kWh -> usage_diff = 200 - 140 = 60 kWh, cost = 90.000
        $this->actingAs($user)->post(route('utilities.store'), [
            'utility_type' => 'electricity',
            'meter_name' => 'Meteran Token',
            'reading_type' => 'prepaid',
            'is_topup' => false,
            'reading_value' => 140,
            'rate_per_unit' => 1500,
            'reading_date' => '2026-12-14',
        ])->assertRedirect(route('utilities.index', ['tab' => 'electricity']));

        $latest = UtilityReading::latest('id')->firstOrFail();
        $this->assertFalse($latest->is_topup);
        $this->assertEquals(60.0, (float) $latest->usage_diff);
        $this->assertEquals(90000.0, (float) $latest->estimated_cost);

        Carbon::setTestNow();
    }

    public function test_photo_upload_and_delete_cleanup_with_family_isolation(): void
    {
        Storage::fake('public');

        $userA = $this->createUserWithFamily();
        $file = UploadedFile::fake()->create('meteran.jpg', 120, 'image/jpeg');

        $this->actingAs($userA)->post(route('utilities.store'), [
            'utility_type' => 'electricity',
            'meter_name' => 'Meteran Utama',
            'reading_type' => 'postpaid',
            'reading_value' => 500,
            'reading_date' => '2026-12-14',
            'photo' => $file,
        ])->assertRedirect();

        $reading = UtilityReading::firstOrFail();
        $this->assertNotNull($reading->photo_path);
        Storage::disk('public')->assertExists($reading->photo_path);

        // Cross-family delete must be forbidden
        $familyB = Family::create(['name' => 'Keluarga Lain']);
        $userB = User::factory()->create(['family_id' => $familyB->id, 'role' => 'admin']);

        $this->actingAs($userB)
            ->delete(route('utilities.destroy', $reading))
            ->assertForbidden();

        // Owner family can delete and photo is removed
        $path = $reading->photo_path;
        $this->actingAs($userA)
            ->delete(route('utilities.destroy', $reading))
            ->assertRedirect();

        $this->assertDatabaseMissing('utility_readings', ['id' => $reading->id]);
        Storage::disk('public')->assertMissing($path);
    }
}
