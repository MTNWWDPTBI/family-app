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
    public function index(Request $request): Response
    {
        $familyId = (int) $request->user()->family_id;
        $today = Carbon::today();
        $startOfMonth = $today->copy()->startOfMonth()->format('Y-m-d');
        $endOfMonth = $today->copy()->endOfMonth()->format('Y-m-d');

        // 1. Finance Overview (excluding transfers from income/expense)
        $netWorth = round((float) Wallet::forFamily($familyId)
            ->where('is_active', true)
            ->sum('current_balance'), 2);

        $monthlyIncome = round((float) Transaction::forFamily($familyId)
            ->where('type', 'income')
            ->whereBetween('transaction_date', [$startOfMonth, $endOfMonth])
            ->sum('amount'), 2);

        $monthlyExpense = round((float) Transaction::forFamily($familyId)
            ->where('type', 'expense')
            ->whereBetween('transaction_date', [$startOfMonth, $endOfMonth])
            ->sum('amount'), 2);

        // 2. Main Budget Summary for current month
        $monthBudgets = Budget::forFamily($familyId)
            ->where('period_month', $today->month)
            ->where('period_year', $today->year)
            ->get(['category_id', 'amount_limit']);

        $budgetTotalLimit = round((float) $monthBudgets->sum('amount_limit'), 2);
        $budgetedCategoryIds = $monthBudgets->pluck('category_id')->all();

        $budgetTotalSpent = $budgetedCategoryIds !== []
            ? round((float) Transaction::forFamily($familyId)
                ->where('type', 'expense')
                ->whereIn('category_id', $budgetedCategoryIds)
                ->whereBetween('transaction_date', [$startOfMonth, $endOfMonth])
                ->sum('amount'), 2)
            : 0.0;

        $budgetRemaining = round($budgetTotalLimit - $budgetTotalSpent, 2);
        $budgetPercentage = $budgetTotalLimit > 0
            ? round(($budgetTotalSpent / $budgetTotalLimit) * 100, 1)
            : 0.0;

        // 3. Upcoming 3 Recurring Expenses
        $upcomingBills = RecurringExpense::forFamily($familyId)
            ->with('wallet:id,name')
            ->orderBy('next_due_date')
            ->orderBy('title')
            ->limit(3)
            ->get()
            ->map(function (RecurringExpense $item) use ($today): array {
                $daysDiff = (int) $today->diffInDays($item->next_due_date->copy()->startOfDay(), false);

                if ($daysDiff < 0) {
                    $status = 'overdue';
                    $statusLabel = 'Lewat Jatuh Tempo';
                } elseif ($daysDiff === 0) {
                    $status = 'due_today';
                    $statusLabel = 'Hari Ini';
                } elseif ($daysDiff <= 3) {
                    $status = 'due_soon';
                    $statusLabel = 'H-'.$daysDiff;
                } else {
                    $status = 'upcoming';
                    $statusLabel = 'H-'.$daysDiff;
                }

                return [
                    'id' => $item->id,
                    'title' => $item->title,
                    'amount' => round((float) $item->amount, 2),
                    'next_due_date' => $item->next_due_date->format('Y-m-d'),
                    'wallet_name' => $item->wallet?->name ?? '-',
                    'status' => $status,
                    'status_label' => $statusLabel,
                ];
            })
            ->values();

        // 4. Active Saving Goals (top 3)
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

        // 5. Current Month Utilities Summary (Electricity & Water)
        $utilityRows = UtilityReading::forFamily($familyId)
            ->whereBetween('reading_date', [$startOfMonth, $endOfMonth])
            ->get(['utility_type', 'usage_diff', 'estimated_cost']);

        $electricityRows = $utilityRows->where('utility_type', 'electricity');
        $waterRows = $utilityRows->where('utility_type', 'water');

        $utilitySummary = [
            'electricity' => [
                'usage' => round((float) $electricityRows->sum('usage_diff'), 2),
                'cost' => round((float) $electricityRows->sum('estimated_cost'), 2),
            ],
            'water' => [
                'usage' => round((float) $waterRows->sum('usage_diff'), 2),
                'cost' => round((float) $waterRows->sum('estimated_cost'), 2),
            ],
        ];

        // 6. Latest Weight per Family Member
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
                'target_weight_kg' => $member->target_weight_kg !== null ? round((float) $member->target_weight_kg, 2) : null,
                'bmi_label' => $bmiLabel,
            ];
        })->values();

        // 7. Recent 5 Transactions
        $recentTransactions = Transaction::forFamily($familyId)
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
            'upcomingBills' => $upcomingBills,
            'activeGoals' => $activeGoals,
            'utilitySummary' => $utilitySummary,
            'memberWeights' => $memberWeights,
            'recentTransactions' => $recentTransactions,
        ]);
    }
}
