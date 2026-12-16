<?php

namespace App\Http\Controllers;

use App\Models\Budget;
use App\Models\Category;
use App\Models\Transaction;
use App\Support\InputNormalizer;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class BudgetController extends Controller
{
    public function index(Request $request): Response
    {
        $familyId = (int) $request->user()->family_id;
        $today = Carbon::today();

        $month = (int) $request->query('month', $today->month);
        $year = (int) $request->query('year', $today->year);

        if ($month < 1 || $month > 12) {
            $month = $today->month;
        }
        if ($year < 2000 || $year > 2100) {
            $year = $today->year;
        }

        $startDate = Carbon::create($year, $month, 1)->startOfDay()->format('Y-m-d');
        $endDate = Carbon::create($year, $month, 1)->endOfMonth()->format('Y-m-d');

        $expenseCategories = Category::forFamily($familyId)
            ->where('type', 'expense')
            ->orderBy('name')
            ->get(['id', 'name', 'color']);

        $budgetsByCategory = Budget::forFamily($familyId)
            ->where('period_month', $month)
            ->where('period_year', $year)
            ->get()
            ->keyBy('category_id');

        $spentByCategory = Transaction::forFamily($familyId)
            ->where('type', 'expense')
            ->whereBetween('transaction_date', [$startDate, $endDate])
            ->selectRaw('category_id, SUM(amount) as total_spent')
            ->groupBy('category_id')
            ->pluck('total_spent', 'category_id');

        $budgetItems = $budgetsByCategory->map(function (Budget $budget) use ($expenseCategories, $spentByCategory): array {
            $category = $expenseCategories->firstWhere('id', $budget->category_id);
            $limit = round((float) $budget->amount_limit, 2);
            $spent = round((float) ($spentByCategory[$budget->category_id] ?? 0), 2);
            $remaining = round($limit - $spent, 2);
            $percentage = $limit > 0 ? round(($spent / $limit) * 100, 1) : 0.0;

            if ($percentage > 90) {
                $status = 'danger';
                $statusLabel = $percentage >= 100 ? 'Melebihi Batas' : 'Kritis (>90%)';
            } elseif ($percentage >= 70) {
                $status = 'warning';
                $statusLabel = 'Waspada (70%-90%)';
            } else {
                $status = 'safe';
                $statusLabel = 'Aman (<70%)';
            }

            return [
                'id' => $budget->id,
                'category_id' => $budget->category_id,
                'category_name' => $category?->name ?? 'Kategori',
                'category_color' => $category?->color ?? '#475569',
                'period_month' => $budget->period_month,
                'period_year' => $budget->period_year,
                'amount_limit' => $limit,
                'spent_amount' => $spent,
                'remaining_amount' => $remaining,
                'percentage' => $percentage,
                'status' => $status,
                'status_label' => $statusLabel,
            ];
        })->sortByDesc('percentage')->values();

        $totalLimit = round((float) $budgetItems->sum('amount_limit'), 2);
        $totalSpent = round((float) $budgetItems->sum('spent_amount'), 2);

        return Inertia::render('Finance/Budgets/Index', [
            'filters' => [
                'month' => $month,
                'year' => $year,
            ],
            'budgets' => $budgetItems,
            'categories' => $expenseCategories,
            'summary' => [
                'total_limit' => $totalLimit,
                'total_spent' => $totalSpent,
                'total_remaining' => round($totalLimit - $totalSpent, 2),
                'overall_percentage' => $totalLimit > 0 ? round(($totalSpent / $totalLimit) * 100, 1) : 0.0,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $familyId = (int) $request->user()->family_id;

        InputNormalizer::mergeInto($request, [
            'amount_limit' => 'currency',
            'category_id' => 'nullableId',
        ]);

        $validated = $request->validate([
            'category_id' => [
                'required',
                'integer',
                Rule::exists('categories', 'id')
                    ->where('family_id', $familyId)
                    ->where('type', 'expense'),
            ],
            'period_month' => ['required', 'integer', 'between:1,12'],
            'period_year' => ['required', 'integer', 'between:2000,2100'],
            'amount_limit' => ['required', 'numeric', 'gt:0', 'max:999999999999.99'],
        ], [
            'category_id.required' => 'Pilih kategori pengeluaran.',
            'category_id.exists' => 'Kategori pengeluaran tidak ditemukan dalam keluarga Anda.',
            'period_month.between' => 'Bulan anggaran harus antara 1 sampai 12.',
            'period_year.between' => 'Tahun anggaran tidak valid.',
            'amount_limit.required' => 'Batas anggaran wajib diisi.',
            'amount_limit.numeric' => 'Batas anggaran harus berupa angka.',
            'amount_limit.gt' => 'Batas anggaran harus lebih dari Rp 0.',
        ]);

        DB::transaction(function () use ($familyId, $validated): void {
            Budget::updateOrCreate(
                [
                    'family_id' => $familyId,
                    'category_id' => (int) $validated['category_id'],
                    'period_month' => (int) $validated['period_month'],
                    'period_year' => (int) $validated['period_year'],
                ],
                [
                    'amount_limit' => round((float) $validated['amount_limit'], 2),
                ]
            );
        });

        return back()->with('status', 'Pos anggaran bulanan berhasil disimpan.');
    }

    public function destroy(Request $request, Budget $budget): RedirectResponse
    {
        if ((int) $budget->family_id !== (int) $request->user()->family_id) {
            abort(403);
        }

        $budget->delete();

        return back()->with('status', 'Pos anggaran berhasil dihapus.');
    }
}
