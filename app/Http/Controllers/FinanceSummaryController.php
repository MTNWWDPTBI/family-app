<?php

namespace App\Http\Controllers;

use App\Models\Transaction;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class FinanceSummaryController extends Controller
{
    public function index(Request $request): Response
    {
        $familyId = (int) $request->user()->family_id;

        $period = $request->string('period', 'monthly')->toString();
        if (! in_array($period, ['daily', 'weekly', 'monthly'], true)) {
            $period = 'monthly';
        }

        $today = Carbon::today();
        $selectedDate = $this->parseDateOrDefault($request->query('date'), $today);
        $selectedWeekDate = $this->parseDateOrDefault($request->query('week_date'), $today);
        $selectedMonth = (int) $request->query('month', $today->month);
        $selectedYear = (int) $request->query('year', $today->year);

        if ($selectedMonth < 1 || $selectedMonth > 12) {
            $selectedMonth = $today->month;
        }
        if ($selectedYear < 2000 || $selectedYear > 2100) {
            $selectedYear = $today->year;
        }

        if ($period === 'daily') {
            $startDate = $selectedDate->copy()->startOfDay();
            $endDate = $selectedDate->copy()->endOfDay();
        } elseif ($period === 'weekly') {
            $startDate = $selectedWeekDate->copy()->startOfWeek(Carbon::MONDAY);
            $endDate = $selectedWeekDate->copy()->endOfWeek(Carbon::SUNDAY);
        } else {
            $startDate = Carbon::create($selectedYear, $selectedMonth, 1)->startOfDay();
            $endDate = $startDate->copy()->endOfMonth();
        }

        $startStr = $startDate->format('Y-m-d');
        $endStr = $endDate->format('Y-m-d');

        // Aturan Wajib: transaksi bertipe 'transfer' TIDAK dihitung ke dalam pemasukan maupun pengeluaran.
        $totalIncome = (float) Transaction::forFamily($familyId)
            ->where('type', 'income')
            ->whereBetween('transaction_date', [$startStr, $endStr])
            ->sum('amount');

        $totalExpense = (float) Transaction::forFamily($familyId)
            ->where('type', 'expense')
            ->whereBetween('transaction_date', [$startStr, $endStr])
            ->sum('amount');

        $netCashflow = round($totalIncome - $totalExpense, 2);

        $expenseRows = Transaction::forFamily($familyId)
            ->where('type', 'expense')
            ->whereBetween('transaction_date', [$startStr, $endStr])
            ->with('category:id,name,color')
            ->get(['id', 'category_id', 'amount']);

        $expenseByCategory = $expenseRows
            ->groupBy('category_id')
            ->map(function ($group) use ($totalExpense): array {
                $first = $group->first();
                $total = round((float) $group->sum('amount'), 2);
                $percentage = $totalExpense > 0
                    ? round(($total / $totalExpense) * 100, 1)
                    : 0.0;

                return [
                    'category_id' => $first->category_id,
                    'name' => $first->category?->name ?? 'Tanpa Kategori',
                    'color' => $first->category?->color ?? '#475569',
                    'total' => $total,
                    'percentage' => $percentage,
                    'count' => $group->count(),
                ];
            })
            ->sortByDesc('total')
            ->values();

        $periodTransactions = Transaction::forFamily($familyId)
            ->whereBetween('transaction_date', [$startStr, $endStr])
            ->with([
                'user:id,name',
                'wallet:id,name',
                'destinationWallet:id,name',
                'category:id,name,color',
            ])
            ->orderByDesc('transaction_date')
            ->orderByDesc('id')
            ->limit(30)
            ->get()
            ->map(fn (Transaction $trx) => [
                'id' => $trx->id,
                'type' => $trx->type,
                'amount' => (float) $trx->amount,
                'transaction_date' => $trx->transaction_date?->format('Y-m-d'),
                'note' => $trx->note,
                'user_name' => $trx->user?->name ?? 'Anggota',
                'wallet_name' => $trx->wallet?->name ?? '-',
                'destination_wallet_name' => $trx->destinationWallet?->name,
                'category_name' => $trx->category?->name,
                'category_color' => $trx->category?->color,
            ]);

        return Inertia::render('Finance/Summary/Index', [
            'filters' => [
                'period' => $period,
                'date' => $selectedDate->format('Y-m-d'),
                'week_date' => $selectedWeekDate->format('Y-m-d'),
                'month' => $selectedMonth,
                'year' => $selectedYear,
                'range_start' => $startStr,
                'range_end' => $endStr,
            ],
            'summary' => [
                'total_income' => round($totalIncome, 2),
                'total_expense' => round($totalExpense, 2),
                'net_cashflow' => $netCashflow,
            ],
            'expenseByCategory' => $expenseByCategory,
            'transactions' => $periodTransactions,
        ]);
    }

    private function parseDateOrDefault(mixed $value, Carbon $fallback): Carbon
    {
        if (! is_string($value) || trim($value) === '') {
            return $fallback->copy();
        }

        try {
            return Carbon::parse($value);
        } catch (\Throwable) {
            return $fallback->copy();
        }
    }
}
