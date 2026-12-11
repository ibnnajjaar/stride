<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\CoinReason;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CoinReasonController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Teacher/CoinReasons/Index', [
            'reasons' => CoinReason::query()
                ->orderByDesc('is_active')
                ->orderByDesc('amount')
                ->orderBy('label')
                ->get(['id', 'label', 'amount', 'is_active']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        CoinReason::create($this->validated($request));

        return back()->with('success', 'Preset added.');
    }

    public function update(Request $request, CoinReason $reason): RedirectResponse
    {
        $reason->update($this->validated($request));

        return back()->with('success', 'Preset saved.');
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request): array
    {
        return $request->validate([
            'label' => ['required', 'string', 'max:100'],
            'amount' => ['required', 'integer', 'between:-1000,1000', 'not_in:0'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
    }
}
