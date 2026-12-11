<?php

namespace App\Http\Controllers\Teacher;

use App\Enums\Role;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\Accounts;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class PeopleController extends Controller
{
    public function index(): Response
    {
        $students = User::query()
            ->where('role', Role::Student)
            ->with(['classrooms:id,name', 'guardians:id,name'])
            ->orderBy('name')
            ->get();

        $parents = User::query()
            ->where('role', Role::Guardian)
            ->with('children:id,name')
            ->orderBy('name')
            ->get();

        return Inertia::render('Teacher/People/Index', [
            'students' => $students->map(fn (User $student) => [
                ...$this->account($student),
                'classes' => $student->classrooms->pluck('name')->values(),
                'parents' => $student->guardians->pluck('name')->values(),
            ]),
            'parents' => $parents->map(fn (User $parent) => [
                ...$this->account($parent),
                'child_ids' => $parent->children->pluck('id')->values(),
                'children' => $parent->children->pluck('name')->values(),
            ]),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            ...Accounts::rules(),
            'role' => ['required', Rule::in([Role::Student->value, Role::Guardian->value])],
            'child_ids' => ['array'],
            'child_ids.*' => ['integer'],
        ]);

        $role = Role::from($data['role']);
        [$user, $credentials] = Accounts::create($role, $data);

        if ($role === Role::Guardian) {
            $user->children()->sync($this->studentIds($data['child_ids'] ?? []));
        }

        return back()
            ->with('success', "{$user->name} was created.")
            ->with('credentials', [$credentials]);
    }

    public function update(Request $request, User $user): RedirectResponse
    {
        abort_if($user->isTeacher(), 403);

        $data = $request->validate([
            ...Accounts::rules($user),
            'child_ids' => ['array'],
            'child_ids.*' => ['integer'],
        ]);

        $user->update([
            'name' => trim($data['name']),
            'username' => Str::lower(trim($data['username'])),
            'mobile' => Accounts::mobile($data['mobile'] ?? null),
        ]);

        if ($user->isGuardian()) {
            $user->children()->sync($this->studentIds($data['child_ids'] ?? []));
        }

        return back()->with('success', "{$user->name} was saved.");
    }

    public function resetPassword(User $user): RedirectResponse
    {
        abort_if($user->isTeacher(), 403);

        return back()
            ->with('success', "A new password was set for {$user->name}.")
            ->with('credentials', [Accounts::resetPassword($user)]);
    }

    public function toggleActive(User $user): RedirectResponse
    {
        abort_if($user->isTeacher(), 403);

        $user->update(['is_active' => ! $user->is_active]);

        return back()->with('success', $user->name.($user->is_active ? ' can sign in again.' : ' was deactivated.'));
    }

    /**
     * @return array<string, mixed>
     */
    private function account(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'username' => $user->username,
            'mobile' => $user->mobile,
            'is_active' => $user->is_active,
        ];
    }

    /**
     * Keep only ids that belong to student accounts.
     *
     * @param  array<int, mixed>  $ids
     * @return list<int>
     */
    private function studentIds(array $ids): array
    {
        return User::query()
            ->where('role', Role::Student)
            ->whereIn('id', $ids)
            ->pluck('id')
            ->all();
    }
}
