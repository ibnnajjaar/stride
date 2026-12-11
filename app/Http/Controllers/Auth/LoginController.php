<?php

namespace App\Http\Controllers\Auth;

use App\Enums\Role;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class LoginController extends Controller
{
    private const MAX_ATTEMPTS = 5;

    public function create(): Response
    {
        return Inertia::render('Auth/Login', [
            'devLogin' => $this->devLogin(),
        ]);
    }

    /**
     * One-click sign-in buttons for local development, offered only where
     * spatie/laravel-login-link is installed and allowed to run.
     *
     * @return array{url: string, accounts: list<array{role: string, name: string, key: int}>}|null
     */
    private function devLogin(): ?array
    {
        if (! Route::has('loginLinkLogin') || ! app()->environment(config('login-link.allowed_environments', []))) {
            return null;
        }

        $accounts = [
            User::query()->where('role', Role::Teacher)->where('is_active', true)->orderBy('id')->first(),
            User::query()->where('role', Role::Student)->where('is_active', true)->has('classrooms')->orderBy('id')->first(),
            User::query()->where('role', Role::Guardian)->where('is_active', true)->has('children')->orderBy('id')->first(),
        ];

        return [
            'url' => route('loginLinkLogin'),
            'accounts' => collect($accounts)->filter()->map(fn (User $user) => [
                'role' => $user->role->label(),
                'name' => $user->name,
                'key' => $user->id,
            ])->values()->all(),
        ];
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'username' => ['required', 'string'],
            'password' => ['required', 'string'],
        ]);

        $username = Str::lower(trim($data['username']));
        $throttleKey = 'login:'.$username.'|'.$request->ip();

        if (RateLimiter::tooManyAttempts($throttleKey, self::MAX_ATTEMPTS)) {
            throw ValidationException::withMessages([
                'username' => 'Too many attempts. Try again in '.RateLimiter::availableIn($throttleKey).' seconds.',
            ]);
        }

        $credentials = ['username' => $username, 'password' => $data['password'], 'is_active' => true];

        if (! Auth::attempt($credentials, $request->boolean('remember'))) {
            RateLimiter::hit($throttleKey, 60);

            throw ValidationException::withMessages([
                'username' => 'The username or password is incorrect.',
            ]);
        }

        RateLimiter::clear($throttleKey);
        $request->session()->regenerate();

        return redirect()->intended('/');
    }

    public function destroy(Request $request): RedirectResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('login');
    }
}
