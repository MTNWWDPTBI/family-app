<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\UtilityReading;
use App\Models\Wallet;
use App\Services\TransactionService;
use App\Support\InputNormalizer;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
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

    public function __construct(
        private readonly TransactionService $transactionService
    ) {}

    public function index(Request $request): Response
    {
        $familyId = (int) $request->user()->family_id;
        $tab = $request->string('tab', 'electricity')->toString();
        if (! in_array($tab, ['electricity', 'water'], true)) {
            $tab = 'electricity';
        }

        $meterFilter = $request->string('meter_name')->trim()->toString();

        $availableMeters = UtilityReading::forFamily($familyId)
            ->where('utility_type', $tab)
            ->select('meter_name')
            ->distinct()
            ->orderBy('meter_name')
            ->pluck('meter_name')
            ->values();

        $baseQuery = UtilityReading::forFamily($familyId)
            ->where('utility_type', $tab);

        if ($meterFilter !== '') {
            $baseQuery->where('meter_name', $meterFilter);
        }

        $today = Carbon::today();
        $startOfMonth = $today->copy()->startOfMonth()->format('Y-m-d');
        $endOfMonth = $today->copy()->endOfMonth()->format('Y-m-d');
        $startOfLastMonth = $today->copy()->subMonthNoOverflow()->startOfMonth()->format('Y-m-d');
        $endOfLastMonth = $today->copy()->subMonthNoOverflow()->endOfMonth()->format('Y-m-d');

        $currentMonthReadings = (clone $baseQuery)
            ->whereBetween('reading_date', [$startOfMonth, $endOfMonth])
            ->get(['usage_diff', 'estimated_cost']);

        $lastMonthReadings = (clone $baseQuery)
            ->whereBetween('reading_date', [$startOfLastMonth, $endOfLastMonth])
            ->get(['usage_diff', 'estimated_cost']);

        $totalUsageThisMonth = round((float) $currentMonthReadings->sum('usage_diff'), 2);
        $lastMonthUsage = round((float) $lastMonthReadings->sum('usage_diff'), 2);
        $avgDailyUsage = round($totalUsageThisMonth / max(1, $today->day), 2);
        $estimatedMonthlyCost = round((float) $currentMonthReadings->sum('estimated_cost'), 2);
        $lastMonthCost = round((float) $lastMonthReadings->sum('estimated_cost'), 2);

        $usageChangePct = $lastMonthUsage > 0
            ? round((($totalUsageThisMonth - $lastMonthUsage) / $lastMonthUsage) * 100, 1)
            : null;

        // 6-month usage & cost trend
        $sixMonthsStart = $today->copy()->subMonths(5)->startOfMonth();
        $trendRows = (clone $baseQuery)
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

        $readings = (clone $baseQuery)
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

        // Latest snapshot per (utility_type, meter_name) for exact live calculator preview
        $meterSnapshots = [
            'electricity' => $this->getMeterSnapshots($familyId, 'electricity'),
            'water' => $this->getMeterSnapshots($familyId, 'water'),
        ];

        $wallets = Wallet::forFamily($familyId)
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'type', 'current_balance'])
            ->map(fn (Wallet $w) => [
                'id' => $w->id,
                'name' => $w->name,
                'current_balance' => (float) $w->current_balance,
            ]);

        $expenseCategories = Category::forFamily($familyId)
            ->where('type', 'expense')
            ->orderBy('name')
            ->get(['id', 'name', 'color']);

        return Inertia::render('Utilities/Index', [
            'activeTab' => $tab,
            'meterFilter' => $meterFilter,
            'availableMeters' => $availableMeters,
            'stats' => [
                'total_usage' => $totalUsageThisMonth,
                'last_month_usage' => $lastMonthUsage,
                'usage_change_pct' => $usageChangePct,
                'average_daily_usage' => $avgDailyUsage,
                'estimated_monthly_cost' => $estimatedMonthlyCost,
                'last_month_cost' => $lastMonthCost,
            ],
            'monthlyTrend' => $monthlyTrend,
            'readings' => $readings->values(),
            'defaults' => $defaults,
            'meterSnapshots' => $meterSnapshots,
            'wallets' => $wallets,
            'expenseCategories' => $expenseCategories,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        $familyId = (int) $user->family_id;

        InputNormalizer::mergeInto($request, [
            'reading_value' => 'decimal',
            'rate_per_unit' => 'currency',
            'reading_date' => 'date',
            'wallet_id' => 'nullableId',
            'category_id' => 'nullableId',
        ]);

        $recordAsExpense = $request->boolean('record_as_expense');
        if (! $recordAsExpense) {
            $request->merge([
                'wallet_id' => null,
                'category_id' => null,
            ]);
        }

        $validated = $request->validate([
            'utility_type' => ['required', 'in:electricity,water'],
            'meter_name' => ['required', 'string', 'max:100'],
            'reading_type' => ['required', 'in:postpaid,prepaid'],
            'is_topup' => ['sometimes', 'boolean'],
            'reading_value' => ['required', 'numeric', 'min:0', 'max:999999999.99'],
            'rate_per_unit' => ['nullable', 'numeric', 'min:0', 'max:99999999.99'],
            'reading_date' => ['required', 'date_format:Y-m-d'],
            'photo' => ['nullable', 'image', 'max:5120'],
            'note' => ['nullable', 'string', 'max:500'],
            'record_as_expense' => ['sometimes', 'boolean'],
            'wallet_id' => [
                Rule::requiredIf($recordAsExpense),
                'nullable',
                'integer',
                Rule::exists('wallets', 'id')->where('family_id', $familyId),
            ],
            'category_id' => [
                Rule::requiredIf($recordAsExpense),
                'nullable',
                'integer',
                Rule::exists('categories', 'id')
                    ->where('family_id', $familyId)
                    ->where('type', 'expense'),
            ],
        ], [
            'utility_type.in' => 'Jenis utilitas tidak valid.',
            'meter_name.required' => 'Nama meteran wajib diisi.',
            'reading_type.in' => 'Mode meteran tidak valid.',
            'reading_value.required' => 'Angka stand meter wajib diisi.',
            'reading_value.numeric' => 'Angka stand meter harus berupa angka yang valid (contoh: 1245.5).',
            'reading_value.min' => 'Angka stand meter tidak boleh negatif.',
            'rate_per_unit.numeric' => 'Tarif per unit harus berupa angka.',
            'rate_per_unit.min' => 'Tarif per unit tidak boleh negatif.',
            'reading_date.required' => 'Tanggal pencatatan wajib diisi.',
            'reading_date.date_format' => 'Format tanggal pencatatan harus YYYY-MM-DD.',
            'photo.image' => 'File harus berupa gambar (JPG, PNG, atau WebP).',
            'photo.max' => 'Ukuran foto maksimal 5 MB.',
            'wallet_id.required' => 'Pilih dompet untuk mencatat transaksi pengeluaran.',
            'wallet_id.exists' => 'Dompet pembayaran tidak ditemukan dalam keluarga Anda.',
            'category_id.required' => 'Pilih kategori untuk mencatat transaksi pengeluaran.',
            'category_id.exists' => 'Kategori pengeluaran tidak ditemukan dalam keluarga Anda.',
        ]);

        $utilityType = $validated['utility_type'];
        $meterName = trim($validated['meter_name']);
        $readingType = $utilityType === 'water' ? 'postpaid' : $validated['reading_type'];
        $isTopup = $readingType === 'prepaid' && (bool) ($validated['is_topup'] ?? false);
        $readingValue = round((float) $validated['reading_value'], 2);
        $ratePerUnit = isset($validated['rate_per_unit']) && $validated['rate_per_unit'] !== '' && $validated['rate_per_unit'] !== null
            ? round((float) $validated['rate_per_unit'], 2)
            : null;

        $photoPath = null;
        if ($request->hasFile('photo')) {
            $photoPath = $request->file('photo')->store("utility-readings/{$familyId}", 'public');
        }

        $expenseRecorded = false;

        try {
            DB::transaction(function () use (
                $user,
                $familyId,
                $utilityType,
                $meterName,
                $readingType,
                $isTopup,
                $readingValue,
                $ratePerUnit,
                $validated,
                $photoPath,
                $recordAsExpense,
                &$expenseRecorded
            ): void {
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

                if ($recordAsExpense && $estimatedCost !== null && $estimatedCost > 0) {
                    $unit = $utilityType === 'water' ? 'm³' : 'kWh';
                    $this->transactionService->create($user, [
                        'type' => 'expense',
                        'wallet_id' => (int) $validated['wallet_id'],
                        'category_id' => (int) $validated['category_id'],
                        'amount' => $estimatedCost,
                        'transaction_date' => $validated['reading_date'],
                        'note' => "Utilitas {$meterName} ({$usageDiff} {$unit})",
                    ]);
                    $expenseRecorded = true;
                }
            });
        } catch (\Throwable $e) {
            if ($photoPath && Storage::disk('public')->exists($photoPath)) {
                Storage::disk('public')->delete($photoPath);
            }

            throw $e;
        }

        $message = $expenseRecorded
            ? 'Catatan meteran & transaksi pengeluaran berhasil disimpan.'
            : 'Catatan meteran berhasil disimpan.';

        return redirect()
            ->route('utilities.index', ['tab' => $utilityType])
            ->with('status', $message);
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

    /**
     * @return array<string, array<string, mixed>>
     */
    private function getMeterSnapshots(int $familyId, string $utilityType): array
    {
        $rows = UtilityReading::forFamily($familyId)
            ->where('utility_type', $utilityType)
            ->orderByDesc('reading_date')
            ->orderByDesc('id')
            ->get(['meter_name', 'reading_type', 'reading_value', 'rate_per_unit', 'reading_date']);

        $snapshots = [];
        foreach ($rows as $row) {
            if (isset($snapshots[$row->meter_name])) {
                continue;
            }
            $snapshots[$row->meter_name] = [
                'reading_type' => $row->reading_type,
                'last_reading_value' => (float) $row->reading_value,
                'last_reading_date' => $row->reading_date->format('Y-m-d'),
                'rate_per_unit' => $row->rate_per_unit !== null ? (float) $row->rate_per_unit : null,
            ];
        }

        return $snapshots;
    }
}
