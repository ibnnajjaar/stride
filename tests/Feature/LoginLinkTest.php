<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class LoginLinkTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // CSRF is only skipped in the testing environment, and these tests switch it.
        $this->withoutMiddleware(PreventRequestForgery::class);
    }

    public function test_local_sign_in_page_offers_a_teacher_a_student_in_a_class_and_a_linked_parent(): void
    {
        $this->app['env'] = 'local';
        User::factory()->teacher()->inactive()->create();
        $teacher = User::factory()->teacher()->create(['name' => 'Ms Shiuna']);
        User::factory()->create(['name' => 'Not in a class']);
        [, $students] = $this->classroomWithStudents(1);
        $parent = $this->parentOf($students[0]);

        $response = $this->get('/login');

        $response->assertOk()->assertInertia(fn (AssertableInertia $page) => $page
            ->where('devLogin.accounts', [
                ['role' => 'Teacher', 'name' => 'Ms Shiuna', 'key' => $teacher->id],
                ['role' => 'Student', 'name' => $students[0]->name, 'key' => $students[0]->id],
                ['role' => 'Parent', 'name' => $parent->name, 'key' => $parent->id],
            ]));
    }

    public function test_production_sign_in_page_offers_no_one_click_sign_in(): void
    {
        $this->app['env'] = 'production';
        $this->teacher();

        $response = $this->get('/login');

        $response->assertOk()->assertInertia(fn (AssertableInertia $page) => $page->where('devLogin', null));
    }

    public function test_local_login_link_signs_the_user_in_and_redirects_home(): void
    {
        $this->app['env'] = 'local';
        $teacher = $this->teacher();

        $response = $this->post('/laravel-login-link-login', ['key' => $teacher->id]);

        $response->assertRedirect('/');
        $this->assertAuthenticatedAs($teacher);
    }

    public function test_login_link_does_not_create_an_account_for_an_unknown_key(): void
    {
        $this->app['env'] = 'local';

        $response = $this->post('/laravel-login-link-login', ['key' => 999]);

        $response->assertServerError();
        $this->assertGuest();
        $this->assertDatabaseCount('users', 0);
    }

    public function test_production_login_link_is_refused(): void
    {
        $this->app['env'] = 'production';
        $teacher = $this->teacher();

        $response = $this->post('/laravel-login-link-login', ['key' => $teacher->id]);

        $response->assertServerError();
        $this->assertGuest();
    }
}
