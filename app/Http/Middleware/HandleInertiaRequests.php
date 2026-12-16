<?php

namespace App\Http\Middleware;

use App\Models\Category;
use App\Models\FamilyMember;
use App\Models\Wallet;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        $familyId = $user?->family_id;

        return [
            ...parent::share($request),
            'auth' => [
                'user' => $user,
                'family' => $user?->family?->only(['id', 'name', 'invite_code']),
            ],
            'quickAdd' => fn () => $familyId ? [
                'wallets' => Wallet::forFamily((int) $familyId)
                    ->where('is_active', true)
                    ->orderBy('name')
                    ->get(['id', 'name', 'type', 'current_balance'])
                    ->map(fn (Wallet $w) => [
                        'id' => $w->id,
                        'name' => $w->name,
                        'type' => $w->type,
                        'current_balance' => (float) $w->current_balance,
                    ]),
                'categories' => Category::forFamily((int) $familyId)
                    ->orderBy('type')
                    ->orderBy('name')
                    ->get(['id', 'name', 'type', 'icon', 'color']),
                'members_count' => FamilyMember::forFamily((int) $familyId)->count(),
            ] : null,
            'flash' => [
                'status' => fn () => $request->session()->get('status'),
                'error' => fn () => $request->session()->get('error'),
                'goal_achieved' => fn () => $request->session()->get('goal_achieved'),
            ],
        ];
    }
}
