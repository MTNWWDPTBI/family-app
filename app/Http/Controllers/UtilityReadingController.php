<?php

namespace App\Http\Controllers;

use App\Models\UtilityReading;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class UtilityReadingController extends Controller
{
    private const MONTHS_SHORT_ID = [
        1 => 'Jan',
        2 => 'Feb',
        3 => 'Mar',
        4 => 'Apr',
        5 => 'Mei',
        6 => 'Jun',
        7 => 'Jul',
        8 => 'Agu',
        9 => 'Sep',
        10 => 'Okt',
        11 => 'Nov',
        12 => 'Des',
    ];

    public function index(Request $request): Response
    {
        $familyId = (int) $request->user()->family_id;
        $tab = $request->string('tab', 'electricity')->toString();
        if (! in_array($tab, ['electricity', 'water'], true)) {
            $tab = 'electricity';
        }

        $today = Carbon::today();
        $startOfMonth = $today->copy()->startOfMonth()->format('Y-m-d');
        $endOfMonth = $today->copy()->endOfMonth()->format('Y-m-d');

        $currentMonthReadings = UtilityReading::forFamily($familyId)
            ->where('utility_type', $tab)
            ->whereBetween('reading_date', [$startOfMonth, $endOfMonth])
            ->get(['usage_diff', 'estimated_cost']);

        $totalUsageThisMonth = round((float) $currentMonthReadings->sum('usage_diff'), 2);
        $avgDailyUsage = round($totalUsageThisMonth / max(1, $today->day), 2);
        $estimatedMonthlyCost = round((float) $currentMonthReadings->sum('estimated_cost'), 2);

        // 6-month usage trend
        $sixMonthsStart = $today->copy()->subMonths(5)->startOfMonth();
        $trendRows = UtilityReading::forFamily($familyId)
            ->where('utility_type', $tab)
            ->where('reading_date', '>=', $sixMonthsStart->format('Y-m-d'))
            ->get(['reading_date', 'usage_diff', 'estimated_cost']);

        $groupedTrend = $trendRows->groupBy(fn (UtilityReading $r) => $r->reading_date->format('Y-m'));

        $monthlyTrend = [];
        for ($i = 5; $i >= 0; $i--) {
            $monthDate = $today->copy()->subMonths($i);
            $key = $monthDate->format('Y-m');
            $group = $groupedTrend->get($key);

            $monthlyTrend[] = [
                'key' => $key,
                'label' => self::MONTHS_SHORT_ID[$monthDate->month].' '.$monthDate->format('y'),
                'usage' => $group ? round((float) $group->sum('usage_diff'), 2) : 0.0,
                'cost' => $group ? round((float) $group->sum('estimated_cost'), 2) : 0.0,
                'is_current' => $i === 0,
            ];
        }

        $readings = UtilityReading::forFamily($familyId)
            ->where('utility_type', $tab)
            ->with('recorder:id,name')
            ->orderByDesc('reading_date')
            ->orderByDesc('id')
            ->limit(30)
            ->get()
            ->map(fn (UtilityReading $item) => [
                'id' => $item->id,
                'utility_type' => $item->utility_type,
                'meter_name' => $item->meter_name,
                'reading_type' => $item->reading_type,
                'is_topup' => (bool) $item->is_topup,
                'reading_value' => (float) $item->reading_value,
                'usage_diff' => (float) $item->usage_diff,
                'rate_per_unit' => $item->rate_per_unit !== null ? (float) $item->rate_per_unit : null,
                'estimated_cost' => $item->estimated_cost !== null ? (float) $item->estimated_cost : null,
                'reading_date' => $item->reading_date->format('Y-m-d'),
                'photo_url' => $item->photo_path ? Storage::disk('public')->url($item->photo_path) : null,
                'note' => $item->note,
                'recorded_by_name' => $item->recorder?->name ?? 'Anggota',
            ]);

        $defaults = [
            'electricity' => $this->getUtilityDefaults($familyId, 'electricity'),
            'water' => $this->getUtilityDefaults($familyId, 'water'),
        ];

        return Inertia::render('Utilities/Index', [
            'activeTab' => $tab,
            'stats' => [
                'total_usage' => $totalUsageThisMonth,
                'average_daily_usage' => $avgDailyUsage,
                'estimated_monthly_cost' => $estimatedMonthlyCost,
            ],
            'monthlyTrend' => $monthlyTrend,
            'readings' => $readings->values(),
            'defaults' => $defaults,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        $familyId = (int) $user->family_id;

        $validated = $request->validate([
            'utility_type' => ['required', 'in:electricity,water'],
            'meter_name' => ['required', 'string', 'max:100'],
            'reading_type' => ['required', 'in:postpaid,prepaid'],
            'is_topup' => ['sometimes', 'boolean'],
            'reading_value' => ['required', 'numeric', 'min:0', 'max:999999999.99'],
            'rate_per_unit' => ['nullable', 'numeric', 'min:0', 'max:99999999.99'],
            'reading_date' => ['required', 'date'],
            'photo' => ['nullable', 'image', 'max:5120'],
            'note' => ['nullable', 'string', 'max:500'],
        ], [
            'meter_name.required' => 'Nama meteran wajib diisi.',
            'reading_value.required' => 'Angka stand meter wajib diisi.',
            'reading_value.numeric' => 'Angka stand meter harus berupa angka.',
            'reading_date.required' => 'Tanggal pencatatan wajib diisi.',
            'photo.image' => 'File harus berupa gambar (JPG, PNG, atau WebP).',
            'photo.max' => 'Ukuran foto maksimal 5 MB.',
        ]);

        $utilityType = $validated['utility_type'];
        $meterName = trim($validated['meter_name']);
        $readingType = $utilityType === 'water' ? 'postpaid' : $validated['reading_type'];
        $isTopup = $readingType === 'prepaid' && (bool) ($validated['is_topup'] ?? false);
        $readingValue = round((float) $validated['reading_value'], 2);
        $ratePerUnit = isset($validated['rate_per_unit']) && $validated['rate_per_unit'] !== '' && $validated['rate_per_unit'] !== null
            ? round((float) $validated['rate_per_unit'], 2)
            : null;

        $previousReading = UtilityReading::forFamily($familyId)
            ->where('utility_type', $utilityType)
            ->where('meter_name', $meterName)
            ->where('reading_date', '<=', $validated['reading_date'])
            ->orderByDesc('reading_date')
            ->orderByDesc('id')
            ->first();

        if ($isTopup || ! $previousReading) {
            $usageDiff = 0.0;
        } elseif ($readingType === 'prepaid') {
            $usageDiff = max(0.0, round((float) $previousReading->reading_value - $readingValue, 2));
        } else {
            $usageDiff = max(0.0, round($readingValue - (float) $previousReading->reading_value, 2));
        }

        $estimatedCost = $ratePerUnit !== null
            ? round($usageDiff * $ratePerUnit, 2)
            : null;

        $photoPath = null;
        if ($request->hasFile('photo')) {
            $photoPath = $request->file('photo')->store("utility-readings/{$familyId}", 'public');
        }

        UtilityReading::create([
            'family_id' => $familyId,
            'recorded_by' => $user->id,
            'utility_type' => $utilityType,
            'meter_name' => $meterName,
            'reading_type' => $readingType,
            'is_topup' => $isTopup,
            'reading_value' => $readingValue,
            'usage_diff' => $usageDiff,
            'rate_per_unit' => $ratePerUnit,
            'estimated_cost' => $estimatedCost,
            'reading_date' => $validated['reading_date'],
            'photo_path' => $photoPath,
            'note' => isset($validated['note']) && trim((string) $validated['note']) !== '' ? trim((string) $validated['note']) : null,
        ]);

        return redirect()
            ->route('utilities.index', ['tab' => $utilityType])
            ->with('status', 'Catatan meteran berhasil disimpan.');
    }

    public function destroy(Request $request, UtilityReading $utilityReading): RedirectResponse
    {
        if ((int) $utilityReading->family_id !== (int) $request->user()->family_id) {
            abort(403);
        }

        if ($utilityReading->photo_path && Storage::disk('public')->exists($utilityReading->photo_path)) {
            Storage::disk('public')->delete($utilityReading->photo_path);
        }

        $utilityReading->delete();

        return back()->with('status', 'Catatan meteran berhasil dihapus.');
    }

    /**
     * @return array<string, mixed>
     */
    private function getUtilityDefaults(int $familyId, string $utilityType): array
    {
        $latest = UtilityReading::forFamily($familyId)
            ->where('utility_type', $utilityType)
            ->orderByDesc('reading_date')
            ->orderByDesc('id')
            ->first();

        $latestRate = UtilityReading::forFamily($familyId)
            ->where('utility_type', $utilityType)
            ->whereNotNull('rate_per_unit')
            ->orderByDesc('reading_date')
            ->orderByDesc('id')
            ->value('rate_per_unit');

        return [
            'meter_name' => $latest?->meter_name ?? ($utilityType === 'electricity' ? 'Meteran Listrik Utama' : 'Meteran Air PDAM'),
            'reading_type' => $latest?->reading_type ?? 'postpaid',
            'rate_per_unit' => $latestRate !== null ? (float) $latestRate : null,
            'last_reading_value' => $latest ? (float) $latest->reading_value : null,
            'last_reading_date' => $latest?->reading_date?->format('Y-m-d'),
        ];
    }
}
