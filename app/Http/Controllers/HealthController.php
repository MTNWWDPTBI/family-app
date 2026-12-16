<?php

namespace App\Http\Controllers;

use App\Models\FamilyMember;
use App\Models\HealthLog;
use App\Support\InputNormalizer;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class HealthController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $familyId = (int) $user->family_id;
        $today = Carbon::today();

        $members = FamilyMember::forFamily($familyId)
            ->orderBy('id')
            ->get();

        $requestedMemberId = $request->query('member_id');
        $selectedMember = null;

        if ($requestedMemberId && ctype_digit((string) $requestedMemberId)) {
            $selectedMember = $members->firstWhere('id', (int) $requestedMemberId);
        }

        if (! $selectedMember) {
            $selectedMember = $members->first();
        }

        $conditionFilter = $request->string('condition', 'all')->toString();
        if (! in_array($conditionFilter, ['all', 'routine_check', 'sick', 'checkup'], true)) {
            $conditionFilter = 'all';
        }

        $mappedMembers = $members->map(fn (FamilyMember $m) => $this->formatMember($m, $today, $user->id))->values();

        $activeProfile = null;
        $weightSeries = [];
        $heightSeries = [];
        $bmiSeries = [];
        $logs = [];

        if ($selectedMember) {
            $memberData = $this->formatMember($selectedMember, $today, $user->id);

            $latestWeightLog = HealthLog::forFamily($familyId)
                ->where('member_id', $selectedMember->id)
                ->whereNotNull('weight_kg')
                ->orderByDesc('log_date')
                ->orderByDesc('id')
                ->first();

            $latestWeight = $latestWeightLog ? round((float) $latestWeightLog->weight_kg, 2) : null;
            $effectiveHeight = $selectedMember->height_cm !== null
                ? round((float) $selectedMember->height_cm, 2)
                : ($latestWeightLog?->height_cm !== null ? round((float) $latestWeightLog->height_cm, 2) : null);

            $bmi = ($latestWeight !== null && $effectiveHeight !== null && $effectiveHeight > 0)
                ? round($latestWeight / (($effectiveHeight / 100) ** 2), 1)
                : null;

            $bmiCategory = null;
            if ($bmi !== null && $memberData['is_adult']) {
                $bmiCategory = $this->resolveAdultBmiCategory($bmi);
            }

            $weightDiffToTarget = ($latestWeight !== null && $selectedMember->target_weight_kg !== null)
                ? round($latestWeight - (float) $selectedMember->target_weight_kg, 2)
                : null;

            $activeProfile = [
                ...$memberData,
                'latest_weight_kg' => $latestWeight,
                'latest_weight_date' => $latestWeightLog?->log_date?->format('Y-m-d'),
                'effective_height_cm' => $effectiveHeight,
                'bmi' => $bmi,
                'bmi_category' => $bmiCategory,
                'weight_diff_to_target' => $weightDiffToTarget,
            ];

            $weightSeries = HealthLog::forFamily($familyId)
                ->where('member_id', $selectedMember->id)
                ->whereNotNull('weight_kg')
                ->orderByDesc('log_date')
                ->orderByDesc('id')
                ->limit(15)
                ->get(['log_date', 'weight_kg'])
                ->reverse()
                ->values()
                ->map(fn (HealthLog $row) => [
                    'date' => $row->log_date->format('Y-m-d'),
                    'value' => round((float) $row->weight_kg, 2),
                ])
                ->all();

            $heightSeries = HealthLog::forFamily($familyId)
                ->where('member_id', $selectedMember->id)
                ->whereNotNull('height_cm')
                ->orderByDesc('log_date')
                ->orderByDesc('id')
                ->limit(15)
                ->get(['log_date', 'height_cm'])
                ->reverse()
                ->values()
                ->map(fn (HealthLog $row) => [
                    'date' => $row->log_date->format('Y-m-d'),
                    'value' => round((float) $row->height_cm, 2),
                ])
                ->all();

            $bmiSeries = HealthLog::forFamily($familyId)
                ->where('member_id', $selectedMember->id)
                ->whereNotNull('bmi')
                ->orderByDesc('log_date')
                ->orderByDesc('id')
                ->limit(15)
                ->get(['log_date', 'bmi'])
                ->reverse()
                ->values()
                ->map(fn (HealthLog $row) => [
                    'date' => $row->log_date->format('Y-m-d'),
                    'value' => round((float) $row->bmi, 1),
                ])
                ->all();

            $logsQuery = HealthLog::forFamily($familyId)
                ->where('member_id', $selectedMember->id)
                ->orderByDesc('log_date')
                ->orderByDesc('id');

            if ($conditionFilter !== 'all') {
                $logsQuery->where('condition_type', $conditionFilter);
            }

            $logs = $logsQuery
                ->limit(40)
                ->get()
                ->map(function (HealthLog $log) use ($memberData): array {
                    $bmiVal = $log->bmi !== null ? round((float) $log->bmi, 1) : null;

                    return [
                        'id' => $log->id,
                        'member_id' => $log->member_id,
                        'log_date' => $log->log_date->format('Y-m-d'),
                        'weight_kg' => $log->weight_kg !== null ? round((float) $log->weight_kg, 2) : null,
                        'height_cm' => $log->height_cm !== null ? round((float) $log->height_cm, 2) : null,
                        'bmi' => $bmiVal,
                        'bmi_category' => ($bmiVal !== null && $memberData['is_adult'])
                            ? $this->resolveAdultBmiCategory($bmiVal)
                            : null,
                        'blood_pressure' => $log->blood_pressure,
                        'body_temp' => $log->body_temp !== null ? round((float) $log->body_temp, 1) : null,
                        'condition_type' => $log->condition_type,
                        'notes' => $log->notes,
                    ];
                })
                ->values()
                ->all();
        }

        return Inertia::render('Health/Index', [
            'members' => $mappedMembers,
            'activeProfile' => $activeProfile,
            'conditionFilter' => $conditionFilter,
            'weightSeries' => $weightSeries,
            'heightSeries' => $heightSeries,
            'bmiSeries' => $bmiSeries,
            'logs' => $logs,
        ]);
    }

    public function storeMember(Request $request): RedirectResponse
    {
        $familyId = (int) $request->user()->family_id;
        $validated = $this->validateMemberPayload($request);

        $member = DB::transaction(function () use ($familyId, $validated): FamilyMember {
            return FamilyMember::create([
                'family_id' => $familyId,
                'user_id' => null,
                'name' => trim($validated['name']),
                'birth_date' => ! empty($validated['birth_date']) ? $validated['birth_date'] : null,
                'gender' => $validated['gender'],
                'height_cm' => isset($validated['height_cm']) && $validated['height_cm'] !== '' && $validated['height_cm'] !== null
                    ? round((float) $validated['height_cm'], 2)
                    : null,
                'target_weight_kg' => isset($validated['target_weight_kg']) && $validated['target_weight_kg'] !== '' && $validated['target_weight_kg'] !== null
                    ? round((float) $validated['target_weight_kg'], 2)
                    : null,
            ]);
        });

        return redirect()
            ->route('health.index', ['member_id' => $member->id])
            ->with('status', "Profil anggota \"{$member->name}\" berhasil ditambahkan.");
    }

    public function updateMember(Request $request, FamilyMember $familyMember): RedirectResponse
    {
        if ((int) $familyMember->family_id !== (int) $request->user()->family_id) {
            abort(403);
        }

        $validated = $this->validateMemberPayload($request);

        DB::transaction(function () use ($familyMember, $validated): void {
            $familyMember->update([
                'name' => trim($validated['name']),
                'birth_date' => ! empty($validated['birth_date']) ? $validated['birth_date'] : null,
                'gender' => $validated['gender'],
                'height_cm' => isset($validated['height_cm']) && $validated['height_cm'] !== '' && $validated['height_cm'] !== null
                    ? round((float) $validated['height_cm'], 2)
                    : null,
                'target_weight_kg' => isset($validated['target_weight_kg']) && $validated['target_weight_kg'] !== '' && $validated['target_weight_kg'] !== null
                    ? round((float) $validated['target_weight_kg'], 2)
                    : null,
            ]);
        });

        return redirect()
            ->route('health.index', ['member_id' => $familyMember->id])
            ->with('status', "Profil anggota \"{$familyMember->name}\" berhasil diperbarui.");
    }

    public function destroyMember(Request $request, FamilyMember $familyMember): RedirectResponse
    {
        $user = $request->user();

        if ((int) $familyMember->family_id !== (int) $user->family_id) {
            abort(403);
        }

        if ((int) $familyMember->user_id === (int) $user->id) {
            return back()->withErrors([
                'member' => 'Profil yang terhubung dengan akun login Anda sendiri tidak dapat dihapus.',
            ]);
        }

        $familyMember->delete();

        return redirect()
            ->route('health.index')
            ->with('status', 'Profil anggota keluarga berhasil dihapus.');
    }

    public function storeLog(Request $request): RedirectResponse
    {
        $familyId = (int) $request->user()->family_id;

        if (! $request->filled('member_id') && $request->filled('family_member_id')) {
            $request->merge(['member_id' => $request->input('family_member_id')]);
        }

        InputNormalizer::mergeInto($request, [
            'member_id' => 'nullableId',
            'log_date' => 'date',
            'weight_kg' => 'decimal',
            'height_cm' => 'decimal',
            'body_temp' => 'decimal',
        ]);

        $validated = $request->validate([
            'member_id' => [
                'required',
                'integer',
                Rule::exists('family_members', 'id')->where('family_id', $familyId),
            ],
            'log_date' => ['required', 'date_format:Y-m-d'],
            'condition_type' => ['required', 'in:routine_check,sick,checkup'],
            'weight_kg' => ['nullable', 'numeric', 'min:0.5', 'max:350'],
            'height_cm' => ['nullable', 'numeric', 'min:20', 'max:260'],
            'blood_pressure' => ['nullable', 'string', 'max:20'],
            'body_temp' => ['nullable', 'numeric', 'min:30', 'max:45'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ], [
            'member_id.required' => 'Pilih anggota keluarga terlebih dahulu.',
            'member_id.exists' => 'Anggota keluarga yang dipilih tidak ditemukan.',
            'log_date.required' => 'Tanggal pencatatan wajib diisi.',
            'log_date.date_format' => 'Format tanggal pencatatan harus YYYY-MM-DD.',
            'condition_type.in' => 'Jenis kondisi kesehatan tidak valid.',
            'weight_kg.numeric' => 'Berat badan harus berupa angka (contoh: 64.5).',
            'weight_kg.min' => 'Berat badan minimal 0.5 kg.',
            'weight_kg.max' => 'Berat badan maksimal 350 kg.',
            'height_cm.numeric' => 'Tinggi badan harus berupa angka (contoh: 168.5).',
            'height_cm.min' => 'Tinggi badan minimal 20 cm.',
            'height_cm.max' => 'Tinggi badan maksimal 260 cm.',
            'body_temp.numeric' => 'Suhu tubuh harus berupa angka (contoh: 36.5).',
            'body_temp.min' => 'Suhu tubuh minimal 30 °C.',
            'body_temp.max' => 'Suhu tubuh maksimal 45 °C.',
        ]);

        DB::transaction(function () use ($familyId, $validated): void {
            $member = FamilyMember::forFamily($familyId)
                ->whereKey((int) $validated['member_id'])
                ->lockForUpdate()
                ->firstOrFail();

            $weightKg = isset($validated['weight_kg']) && $validated['weight_kg'] !== '' && $validated['weight_kg'] !== null
                ? round((float) $validated['weight_kg'], 2)
                : null;

            $heightCm = isset($validated['height_cm']) && $validated['height_cm'] !== '' && $validated['height_cm'] !== null
                ? round((float) $validated['height_cm'], 2)
                : null;

            if ($heightCm !== null) {
                $member->update(['height_cm' => $heightCm]);
            }

            $effectiveHeight = $heightCm ?? ($member->height_cm !== null ? (float) $member->height_cm : null);

            $bmi = ($weightKg !== null && $effectiveHeight !== null && $effectiveHeight > 0)
                ? round($weightKg / (($effectiveHeight / 100) ** 2), 2)
                : null;

            HealthLog::create([
                'family_id' => $familyId,
                'member_id' => $member->id,
                'log_date' => $validated['log_date'],
                'weight_kg' => $weightKg,
                'height_cm' => $heightCm,
                'bmi' => $bmi,
                'blood_pressure' => isset($validated['blood_pressure']) && trim((string) $validated['blood_pressure']) !== ''
                    ? trim((string) $validated['blood_pressure'])
                    : null,
                'body_temp' => isset($validated['body_temp']) && $validated['body_temp'] !== '' && $validated['body_temp'] !== null
                    ? round((float) $validated['body_temp'], 1)
                    : null,
                'condition_type' => $validated['condition_type'],
                'notes' => isset($validated['notes']) && trim((string) $validated['notes']) !== ''
                    ? trim((string) $validated['notes'])
                    : null,
            ]);
        });

        return redirect()
            ->route('health.index', ['member_id' => (int) $validated['member_id']])
            ->with('status', 'Catatan kesehatan berhasil disimpan.');
    }

    public function destroyLog(Request $request, HealthLog $healthLog): RedirectResponse
    {
        if ((int) $healthLog->family_id !== (int) $request->user()->family_id) {
            abort(403);
        }

        $memberId = $healthLog->member_id;
        $healthLog->delete();

        return redirect()
            ->route('health.index', ['member_id' => $memberId])
            ->with('status', 'Catatan kesehatan berhasil dihapus.');
    }

    /**
     * @return array<string, mixed>
     */
    private function validateMemberPayload(Request $request): array
    {
        InputNormalizer::mergeInto($request, [
            'birth_date' => 'date',
            'height_cm' => 'decimal',
            'target_weight_kg' => 'decimal',
        ]);

        return $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'birth_date' => ['nullable', 'date_format:Y-m-d', 'before_or_equal:today'],
            'gender' => ['required', 'in:male,female'],
            'height_cm' => ['nullable', 'numeric', 'min:20', 'max:260'],
            'target_weight_kg' => ['nullable', 'numeric', 'min:1', 'max:300'],
        ], [
            'name.required' => 'Nama anggota keluarga wajib diisi.',
            'birth_date.date_format' => 'Format tanggal lahir harus YYYY-MM-DD.',
            'birth_date.before_or_equal' => 'Tanggal lahir tidak boleh melebihi hari ini.',
            'gender.required' => 'Pilih jenis kelamin.',
            'gender.in' => 'Pilihan jenis kelamin tidak valid.',
            'height_cm.numeric' => 'Tinggi badan harus berupa angka (contoh: 168.5).',
            'height_cm.min' => 'Tinggi badan minimal 20 cm.',
            'height_cm.max' => 'Tinggi badan maksimal 260 cm.',
            'target_weight_kg.numeric' => 'Target berat badan harus berupa angka.',
            'target_weight_kg.min' => 'Target berat badan minimal 1 kg.',
            'target_weight_kg.max' => 'Target berat badan maksimal 300 kg.',
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function formatMember(FamilyMember $member, Carbon $today, int $currentUserId): array
    {
        $ageYears = null;
        $ageMonths = null;
        $ageLabel = null;
        $isChild = false;
        $isAdult = true;

        if ($member->birth_date) {
            $birth = $member->birth_date->copy()->startOfDay();
            $diff = $birth->diff($today);
            $ageYears = $diff->y;
            $ageMonths = $diff->m;
            $isChild = $ageYears < 18;
            $isAdult = $ageYears >= 18;

            if ($ageYears < 5) {
                if ($ageYears === 0) {
                    $ageLabel = $ageMonths.' bulan';
                } elseif ($ageMonths === 0) {
                    $ageLabel = $ageYears.' tahun';
                } else {
                    $ageLabel = $ageYears.' tahun '.$ageMonths.' bulan';
                }
            } else {
                $ageLabel = $ageYears.' tahun';
            }
        }

        return [
            'id' => $member->id,
            'user_id' => $member->user_id,
            'is_current_user' => (int) $member->user_id === $currentUserId,
            'name' => $member->name,
            'birth_date' => $member->birth_date?->format('Y-m-d'),
            'gender' => $member->gender,
            'height_cm' => $member->height_cm !== null ? round((float) $member->height_cm, 2) : null,
            'target_weight_kg' => $member->target_weight_kg !== null ? round((float) $member->target_weight_kg, 2) : null,
            'age_years' => $ageYears,
            'age_months' => $ageMonths,
            'age_label' => $ageLabel,
            'is_child' => $isChild,
            'is_adult' => $isAdult,
        ];
    }

    /**
     * @return array{label: string, status: string}
     */
    private function resolveAdultBmiCategory(float $bmi): array
    {
        if ($bmi < 18.5) {
            return ['label' => 'Berat Kurang', 'status' => 'underweight'];
        }
        if ($bmi < 25.0) {
            return ['label' => 'Normal / Ideal', 'status' => 'normal'];
        }
        if ($bmi < 30.0) {
            return ['label' => 'Berat Berlebih', 'status' => 'overweight'];
        }

        return ['label' => 'Obesitas', 'status' => 'obese'];
    }
}
