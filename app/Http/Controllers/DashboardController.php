<?php

namespace App\Http\Controllers;

use App\Models\Budget;
use App\Models\FamilyMember;
use App\Models\HealthLog;
use App\Models\RecurringExpense;
use App\Models\SavingGoal;
use App\Models\Transaction;
use App\Models\UtilityReading;
use App\Models\Wallet;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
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
        $today = Carbon::today();

        $selectedMonth = (int) $request->query('month', $today->month);
        $selectedYear = (int) $request->query('year', $today->year);

        if ($selectedMonth < 1 || $selectedMonth > 12) {
            $selectedMonth = $today->month;
        }
        if ($selectedYear < 2000 || $selectedYear > 2100) {
            $selectedYear = $today->year;
        }

        $periodStart = Carbon::create($selectedYear, $selectedMonth, 1)->startOfDay();
        $periodEnd = $periodStart->copy()->endOfMonth();
        $startStr = $periodStart->format('Y-m-d');
        $endStr = $periodEnd->format('Y-m-d');

        // 1. Active Wallets & Combined Balance
        $wallets = Wallet::forFamily($familyId)
            ->where('is_active', true)
            ->orderByDesc('current_balance')
            ->orderBy('name')
            ->get(['id', 'name', 'type', 'current_balance', 'owner_user_id'])
            ->map(fn (Wallet $w) => [
                'id' => $w->id,
                'name' => $w->name,
                'type' => $w->type,
                'is_shared' => $w->owner_user_id === null,
                'current_balance' => round((float) $w->current_balance, 2),
            ])
            ->values();

        $netWorth = round((float) $wallets->sum('current_balance'), 2);

        // 2. Selected Month Income & Expense (excluding transfer)
        $monthlyIncome = round((float) Transaction::forFamily($familyId)
            ->where('type', 'income')
            ->whereBetween('transaction_date', [$startStr, $endStr])
            ->sum('amount'), 2);

        $monthlyExpense = round((float) Transaction::forFamily($familyId)
            ->where('type', 'expense')
            ->whereBetween('transaction_date', [$startStr, $endStr])
            ->sum('amount'), 2);

        // 3. Budget Summary for selected month
        $monthBudgets = Budget::forFamily($familyId)
            ->where('period_month', $selectedMonth)
            ->where('period_year', $selectedYear)
            ->get(['category_id', 'amount_limit']);

        $budgetTotalLimit = round((float) $monthBudgets->sum('amount_limit'), 2);
        $budgetedCategoryIds = $monthBudgets->pluck('category_id')->all();

        $budgetTotalSpent = $budgetedCategoryIds !== []
            ? round((float) Transaction::forFamily($familyId)
                ->where('type', 'expense')
                ->whereIn('category_id', $budgetedCategoryIds)
                ->whereBetween('transaction_date', [$startStr, $endStr])
                ->sum('amount'), 2)
            : 0.0;

        $budgetRemaining = round($budgetTotalLimit - $budgetTotalSpent, 2);
        $budgetPercentage = $budgetTotalLimit > 0
            ? round(($budgetTotalSpent / $budgetTotalLimit) * 100, 1)
            : 0.0;

        // 4. Donut Chart: Expense Breakdown by Category for selected month
        $expenseRows = Transaction::forFamily($familyId)
            ->where('type', 'expense')
            ->whereBetween('transaction_date', [$startStr, $endStr])
            ->with('category:id,name,color')
            ->get(['id', 'category_id', 'amount']);

        $expenseByCategory = $expenseRows
            ->groupBy('category_id')
            ->map(function ($group) use ($monthlyExpense): array {
                $first = $group->first();
                $total = round((float) $group->sum('amount'), 2);

                return [
                    'category_id' => $first->category_id,
                    'name' => $first->category?->name ?? 'Tanpa Kategori',
                    'color' => $first->category?->color ?? '#475569',
                    'value' => $total,
                    'percentage' => $monthlyExpense > 0
                        ? round(($total / $monthlyExpense) * 100, 1)
                        : 0.0,
                    'count' => $group->count(),
                ];
            })
            ->sortByDesc('value')
            ->values();

        // 5. Bar Chart: 6-Month Income vs Expense Trend (ending at selected month)
        $trendStart = $periodStart->copy()->subMonths(5)->startOfMonth();
        $trendRows = Transaction::forFamily($familyId)
            ->whereIn('type', ['income', 'expense'])
            ->whereBetween('transaction_date', [$trendStart->format('Y-m-d'), $endStr])
            ->get(['type', 'amount', 'transaction_date']);

        $groupedTrend = $trendRows->groupBy(fn (Transaction $t) => $t->transaction_date->format('Y-m'));

        $sixMonthTrend = [];
        for ($i = 5; $i >= 0; $i--) {
            $cursor = $periodStart->copy()->subMonths($i);
            $key = $cursor->format('Y-m');
            $group = $groupedTrend->get($key);

            $sixMonthTrend[] = [
                'key' => $key,
                'label' => self::MONTHS_SHORT_ID[$cursor->month].' '.$cursor->format('y'),
                'income' => $group ? round((float) $group->where('type', 'income')->sum('amount'), 2) : 0.0,
                'expense' => $group ? round((float) $group->where('type', 'expense')->sum('amount'), 2) : 0.0,
            ];
        }

        // 6. Recurring Bills Due within 7 days or Overdue
        $dueThreshold = $today->copy()->addDays(7)->format('Y-m-d');
        $dueBills = RecurringExpense::forFamily($familyId)
            ->where('next_due_date', '<=', $dueThreshold)
            ->with(['wallet:id,name', 'category:id,name'])
            ->orderBy('next_due_date')
            ->orderBy('title')
            ->get()
            ->map(function (RecurringExpense $item) use ($today): array {
                $daysDiff = (int) $today->diffInDays($item->next_due_date->copy()->startOfDay(), false);

                if ($daysDiff < 0) {
                    $status = 'overdue';
                    $statusLabel = 'Lewat '.abs($daysDiff).' hari';
                } elseif ($daysDiff === 0) {
                    $status = 'due_today';
                    $statusLabel = 'Jatuh Tempo Hari Ini';
                } else {
                    $status = 'due_soon';
                    $statusLabel = 'H-'.$daysDiff;
                }

                return [
                    'id' => $item->id,
                    'title' => $item->title,
                    'amount' => round((float) $item->amount, 2),
                    'frequency' => $item->frequency,
                    'next_due_date' => $item->next_due_date->format('Y-m-d'),
                    'wallet_name' => $item->wallet?->name ?? '-',
                    'category_name' => $item->category?->name ?? '-',
                    'status' => $status,
                    'status_label' => $statusLabel,
                ];
            })
            ->values();

        // 7. Active Saving Goals (top 3)
        $activeGoals = SavingGoal::forFamily($familyId)
            ->where('status', 'in_progress')
            ->orderByRaw('CASE WHEN deadline_date IS NULL THEN 1 ELSE 0 END')
            ->orderBy('deadline_date')
            ->limit(3)
            ->get()
            ->map(function (SavingGoal $goal): array {
                $target = round((float) $goal->target_amount, 2);
                $current = round((float) $goal->current_amount, 2);
                $pct = $target > 0 ? min(100.0, round(($current / $target) * 100, 1)) : 0.0;

                return [
                    'id' => $goal->id,
                    'title' => $goal->title,
                    'target_amount' => $target,
                    'current_amount' => $current,
                    'remaining_amount' => max(0.0, round($target - $current, 2)),
                    'progress_percentage' => $pct,
                    'deadline_date' => $goal->deadline_date?->format('Y-m-d'),
                ];
            })
            ->values();

        // 8. Utilities Summary (selected month + latest reading)
        $utilityMonthRows = UtilityReading::forFamily($familyId)
            ->whereBetween('reading_date', [$startStr, $endStr])
            ->get(['utility_type', 'usage_diff', 'estimated_cost']);

        $latestElectricity = UtilityReading::forFamily($familyId)
            ->where('utility_type', 'electricity')
            ->orderByDesc('reading_date')
            ->orderByDesc('id')
            ->first(['reading_value', 'reading_date']);

        $latestWater = UtilityReading::forFamily($familyId)
            ->where('utility_type', 'water')
            ->orderByDesc('reading_date')
            ->orderByDesc('id')
            ->first(['reading_value', 'reading_date']);

        $utilitySummary = [
            'electricity' => [
                'usage' => round((float) $utilityMonthRows->where('utility_type', 'electricity')->sum('usage_diff'), 2),
                'cost' => round((float) $utilityMonthRows->where('utility_type', 'electricity')->sum('estimated_cost'), 2),
                'latest_stand' => $latestElectricity ? round((float) $latestElectricity->reading_value, 2) : null,
                'latest_date' => $latestElectricity?->reading_date?->format('Y-m-d'),
            ],
            'water' => [
                'usage' => round((float) $utilityMonthRows->where('utility_type', 'water')->sum('usage_diff'), 2),
                'cost' => round((float) $utilityMonthRows->where('utility_type', 'water')->sum('estimated_cost'), 2),
                'latest_stand' => $latestWater ? round((float) $latestWater->reading_value, 2) : null,
                'latest_date' => $latestWater?->reading_date?->format('Y-m-d'),
            ],
        ];

        // 9. Latest Weight & BMI per Family Member
        $members = FamilyMember::forFamily($familyId)
            ->orderBy('id')
            ->get();

        $latestWeightsByMember = HealthLog::forFamily($familyId)
            ->whereNotNull('weight_kg')
            ->orderByDesc('log_date')
            ->orderByDesc('id')
            ->get(['member_id', 'weight_kg', 'bmi', 'log_date'])
            ->unique('member_id')
            ->keyBy('member_id');

        $memberWeights = $members->map(function (FamilyMember $member) use ($today, $latestWeightsByMember): array {
            $log = $latestWeightsByMember->get($member->id);
            $ageLabel = null;
            $isAdult = true;

            if ($member->birth_date) {
                $diff = $member->birth_date->copy()->startOfDay()->diff($today);
                $isAdult = $diff->y >= 18;
                if ($diff->y < 5) {
                    $ageLabel = $diff->y === 0
                        ? $diff->m.' bln'
                        : ($diff->m === 0 ? $diff->y.' thn' : $diff->y.' thn '.$diff->m.' bln');
                } else {
                    $ageLabel = $diff->y.' thn';
                }
            }

            $bmiVal = $log?->bmi !== null ? round((float) $log->bmi, 1) : null;
            $bmiLabel = null;
            if ($bmiVal !== null && $isAdult) {
                $bmiLabel = $bmiVal < 18.5
                    ? 'Kurus'
                    : ($bmiVal < 25.0 ? 'Ideal' : ($bmiVal < 30.0 ? 'Berlebih' : 'Obesitas'));
            }

            return [
                'id' => $member->id,
                'name' => $member->name,
                'age_label' => $ageLabel,
                'latest_weight_kg' => $log ? round((float) $log->weight_kg, 2) : null,
                'latest_weight_date' => $log?->log_date?->format('Y-m-d'),
                'bmi' => $bmiVal,
                'bmi_label' => $bmiLabel,
            ];
        })->values();

        // 10. Recent 5 Transactions in selected month
        $recentTransactions = Transaction::forFamily($familyId)
            ->whereBetween('transaction_date', [$startStr, $endStr])
            ->with(['user:id,name', 'wallet:id,name', 'destinationWallet:id,name', 'category:id,name'])
            ->orderByDesc('transaction_date')
            ->orderByDesc('id')
            ->limit(5)
            ->get()
            ->map(fn (Transaction $trx) => [
                'id' => $trx->id,
                'type' => $trx->type,
                'amount' => round((float) $trx->amount, 2),
                'transaction_date' => $trx->transaction_date?->format('Y-m-d'),
                'note' => $trx->note,
                'user_name' => $trx->user?->name ?? 'Anggota',
                'wallet_name' => $trx->wallet?->name ?? '-',
                'destination_wallet_name' => $trx->destinationWallet?->name,
                'category_name' => $trx->category?->name,
            ])
            ->values();

        return Inertia::render('Dashboard', [
            'filters' => [
                'month' => $selectedMonth,
                'year' => $selectedYear,
            ],
            'wallets' => $wallets,
            'overview' => [
                'net_worth' => $netWorth,
                'monthly_income' => $monthlyIncome,
                'monthly_expense' => $monthlyExpense,
                'net_cashflow' => round($monthlyIncome - $monthlyExpense, 2),
            ],
            'budgetSummary' => [
                'has_budget' => $monthBudgets->isNotEmpty(),
                'total_limit' => $budgetTotalLimit,
                'total_spent' => $budgetTotalSpent,
                'remaining' => $budgetRemaining,
                'percentage' => $budgetPercentage,
            ],
            'expenseByCategory' => $expenseByCategory,
            'sixMonthTrend' => $sixMonthTrend,
            'dueBills' => $dueBills,
            'activeGoals' => $activeGoals,
            'utilitySummary' => $utilitySummary,
            'memberWeights' => $memberWeights,
            'recentTransactions' => $recentTransactions,
        ]);
    }
}
