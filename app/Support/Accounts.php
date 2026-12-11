<?php

namespace App\Support;

use App\Enums\Role;
use App\Models\User;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class Accounts
{
    /**
     * Validation rules shared by every place an account is created or edited.
     *
     * @return array<string, list<mixed>>
     */
    public static function rules(?User $ignore = null): array
    {
        return [
            'name' => ['required', 'string', 'max:100'],
            'username' => [
                'required', 'string', 'min:3', 'max:50', 'regex:/^[A-Za-z0-9._-]+$/',
                Rule::unique('users', 'username')->ignore($ignore?->id),
            ],
            'mobile' => ['nullable', 'string', 'regex:/^\+?[0-9]{7,15}$/'],
        ];
    }

    /**
     * Create an account with a generated password the user must change.
     *
     * @param  array{name: string, username: string, mobile?: string|null}  $data
     * @return array{0: User, 1: array{name: string, username: string, password: string}}
     */
    public static function create(Role $role, array $data): array
    {
        $password = self::generatePassword();

        $user = User::create([
            'name' => trim($data['name']),
            'username' => Str::lower(trim($data['username'])),
            'mobile' => self::mobile($data['mobile'] ?? null),
            'role' => $role,
            'is_active' => true,
            'must_change_password' => true,
            'password' => $password,
        ]);

        return [$user, self::credentials($user, $password)];
    }

    /**
     * Give an account a new generated password the user must change.
     *
     * @return array{name: string, username: string, password: string}
     */
    public static function resetPassword(User $user): array
    {
        $password = self::generatePassword();

        $user->forceFill([
            'password' => $password,
            'must_change_password' => true,
        ])->save();

        return self::credentials($user, $password);
    }

    public static function mobile(?string $mobile): ?string
    {
        $mobile = trim((string) $mobile);

        return $mobile === '' ? null : $mobile;
    }

    private static function generatePassword(): string
    {
        return Str::password(8, letters: true, numbers: true, symbols: false, spaces: false);
    }

    /**
     * @return array{name: string, username: string, password: string}
     */
    private static function credentials(User $user, string $password): array
    {
        return [
            'name' => $user->name,
            'username' => $user->username,
            'password' => $password,
        ];
    }
}
