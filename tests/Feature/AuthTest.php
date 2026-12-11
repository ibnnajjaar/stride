<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_sent_to_the_sign_in_page(): void
    {
        $this->get('/')->assertRedirect('/login');
    }

    public function test_the_sign_in_page_loads(): void
    {
        $this->get('/login')->assertOk();
    }

    public function test_a_user_signs_in_with_username_and_password(): void
    {
        $user = User::factory()->create(['username' => 'leena']);

        $this->post('/login', ['username' => 'Leena', 'password' => 'password'])
            ->assertRedirect('/');

        $this->assertAuthenticatedAs($user);
    }

    public function test_a_wrong_password_is_rejected(): void
    {
        User::factory()->create(['username' => 'leena']);

        $this->post('/login', ['username' => 'leena', 'password' => 'wrong'])
            ->assertSessionHasErrors('username');

        $this->assertGuest();
    }

    public function test_a_deactivated_account_cannot_sign_in(): void
    {
        User::factory()->inactive()->create(['username' => 'leena']);

        $this->post('/login', ['username' => 'leena', 'password' => 'password'])
            ->assertSessionHasErrors('username');

        $this->assertGuest();
    }

    public function test_sign_in_is_throttled_after_five_failures(): void
    {
        User::factory()->create(['username' => 'leena']);

        foreach (range(1, 5) as $attempt) {
            $this->post('/login', ['username' => 'leena', 'password' => 'wrong']);
        }

        $this->post('/login', ['username' => 'leena', 'password' => 'password'])
            ->assertSessionHasErrors('username');

        $this->assertGuest();
    }

    public function test_a_new_account_must_change_its_password_first(): void
    {
        $user = User::factory()->create(['must_change_password' => true]);

        $this->actingAs($user)->get('/home')->assertRedirect('/password');
        $this->actingAs($user)->get('/password')->assertOk();
    }

    public function test_changing_the_password_unlocks_the_portal(): void
    {
        $user = User::factory()->create(['must_change_password' => true]);

        $this->actingAs($user)->put('/password', [
            'current_password' => 'password',
            'password' => 'a-new-secret',
            'password_confirmation' => 'a-new-secret',
        ])->assertRedirect('/');

        $user->refresh();

        $this->assertFalse($user->must_change_password);
        $this->assertTrue(Hash::check('a-new-secret', $user->password));
    }

    public function test_each_role_lands_on_its_own_home(): void
    {
        $this->actingAs($this->teacher())->get('/')->assertRedirect('/teacher');
        $this->actingAs(User::factory()->create())->get('/')->assertRedirect('/home');
        $this->actingAs(User::factory()->guardian()->create())->get('/')->assertRedirect('/home');
    }

    public function test_students_and_parents_cannot_open_teacher_screens(): void
    {
        $this->actingAs(User::factory()->create())->get('/teacher')->assertForbidden();
        $this->actingAs(User::factory()->guardian()->create())->get('/teacher/people')->assertForbidden();
    }
}
