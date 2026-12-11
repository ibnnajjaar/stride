<?php

namespace Tests\Feature;

use App\Models\Classroom;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\DemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class DemoSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_local_seed_builds_demo_classes_with_activity(): void
    {
        $this->app['env'] = 'local';

        $this->seed(DatabaseSeeder::class);

        $this->assertSame(4, Classroom::count());
        $this->assertSame(1, Classroom::query()->whereNotNull('archived_at')->count());
        $this->assertSame(26, User::query()->where('role', 'student')->count());
        $this->assertSame(8, User::query()->where('role', 'parent')->count());
        $this->assertSame(['student1', 'student2'], User::firstWhere('username', 'parent1')->children()->orderBy('username')->pluck('username')->all());
        $this->assertFalse(User::firstWhere('username', 'teacher')->must_change_password);
        $this->assertDatabaseHas('seasons', ['name' => 'Season 1']);
        $this->assertDatabaseCount('class_works', 9);
        $this->assertDatabaseCount('materials', 6);
        $this->assertDatabaseCount('sms_messages', 2);
        $this->assertGreaterThan(0, DB::table('coin_entries')->whereNotNull('cancelled_at')->count());
    }

    public function test_demo_seed_leaves_an_existing_database_alone(): void
    {
        Classroom::create(['name' => 'Real class']);

        $this->seed(DemoSeeder::class);

        $this->assertSame(1, Classroom::count());
        $this->assertDatabaseCount('users', 0);
    }
}
