<?php

namespace Tests\Feature;

use App\Models\Family;
use App\Models\FamilyMember;
use App\Models\HealthLog;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class HealthTrackingTest extends TestCase
{
    use RefreshDatabase;

    private function createUserAndFamily(): array
    {
        $family = Family::create(['name' => 'Keluarga Sehat']);
        $user = User::factory()->create([
            'family_id' => $family->id,
            'role' => 'admin',
            'name' => 'Ayah Budi',
        ]);

        $adult = FamilyMember::create([
            'family_id' => $family->id,
            'user_id' => $user->id,
            'name' => 'Ayah Budi',
            'birth_date' => '1994-06-14',
            'gender' => 'male',
            'height_cm' => 170,
            'target_weight_kg' => 65,
        ]);

        return compact('family', 'user', 'adult');
    }

    public function test_child_under_five_shows_years_and_months_and_hides_adult_bmi_category(): void
    {
        Carbon::setTestNow(Carbon::create(2026, 12, 14));
        $fx = $this->createUserAndFamily();
        $user = $fx['user'];

        // Add child born 2 years 4 months ago (2024-08-14)
        $this->actingAs($user)->post(route('health.members.store'), [
            'name' => 'Adik Rafi',
            'birth_date' => '2024-08-14',
            'gender' => 'male',
            'height_cm' => 88,
            'target_weight_kg' => 13,
        ])->assertRedirect();

        $child = FamilyMember::where('name', 'Adik Rafi')->firstOrFail();

        // Log weight & updated height (90 cm -> should auto-update member height_cm)
        $this->actingAs($user)->post(route('health.logs.store'), [
            'member_id' => $child->id,
            'log_date' => '2026-12-14',
            'condition_type' => 'sick',
            'weight_kg' => 12.5,
            'height_cm' => 90,
            'body_temp' => 38.2,
            'notes' => 'Demam ringan, diberi parasetamol 5ml',
        ])->assertRedirect();

        $this->assertEquals(90.0, (float) $child->fresh()->height_cm);

        $this->actingAs($user)
            ->get(route('health.index', ['member_id' => $child->id]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Health/Index')
                ->where('activeProfile.age_label', '2 tahun 4 bulan')
                ->where('activeProfile.is_child', true)
                ->where('activeProfile.bmi_category', null)
                ->where('activeProfile.effective_height_cm', 90)
                ->has('weightSeries', 1)
                ->has('heightSeries', 1)
                ->where('logs.0.condition_type', 'sick')
            );

        Carbon::setTestNow();
    }

    public function test_adult_bmi_and_weight_target_diff_are_calculated_accurately(): void
    {
        Carbon::setTestNow(Carbon::create(2026, 12, 14));
        $fx = $this->createUserAndFamily();
        ['user' => $user, 'adult' => $adult] = $fx;

        // 68 kg / (1.70^2 = 2.89) = 23.53 -> Ideal, diff to target 65 = +3.0 kg
        $this->actingAs($user)->post(route('health.logs.store'), [
            'member_id' => $adult->id,
            'log_date' => '2026-12-14',
            'condition_type' => 'routine_check',
            'weight_kg' => 68,
            'blood_pressure' => '120/80',
            'notes' => 'Timbang pagi',
        ])->assertRedirect();

        $log = HealthLog::firstOrFail();
        $this->assertEquals(23.53, (float) $log->bmi);

        $this->actingAs($user)
            ->get(route('health.index', ['member_id' => $adult->id]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Health/Index')
                ->where('activeProfile.age_label', '32 tahun')
                ->where('activeProfile.bmi', 23.5)
                ->where('activeProfile.bmi_category.label', 'Normal / Ideal')
                ->where('activeProfile.weight_diff_to_target', 3)
                ->has('bmiSeries', 1)
            );

        Carbon::setTestNow();
    }

    public function test_cross_family_access_to_members_and_health_logs_is_forbidden(): void
    {
        $fxA = $this->createUserAndFamily();
        $logA = HealthLog::create([
            'family_id' => $fxA['family']->id,
            'member_id' => $fxA['adult']->id,
            'log_date' => '2026-12-14',
            'weight_kg' => 68,
            'condition_type' => 'routine_check',
        ]);

        $familyB = Family::create(['name' => 'Keluarga Lain']);
        $userB = User::factory()->create(['family_id' => $familyB->id, 'role' => 'admin']);

        $this->actingAs($userB)
            ->delete(route('health.members.destroy', $fxA['adult']))
            ->assertForbidden();

        $this->actingAs($userB)
            ->delete(route('health.logs.destroy', $logA))
            ->assertForbidden();
    }
}
