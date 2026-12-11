<?php

namespace Database\Seeders;

use App\Enums\Role;
use App\Models\CoinReason;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     *
     * Creates the teacher account and a starter list of coin presets.
     * In the local environment it also adds a demo class to click through.
     */
    public function run(): void
    {
        User::firstOrCreate(
            ['username' => 'teacher'],
            [
                'name' => 'Teacher',
                'role' => Role::Teacher,
                'is_active' => true,
                // Change this password at first sign-in.
                'must_change_password' => true,
                'password' => 'password',
            ],
        );

        $presets = [
            ['label' => 'Finished homework', 'amount' => 2],
            ['label' => 'Answered a question', 'amount' => 1],
            ['label' => 'Helped a classmate', 'amount' => 2],
            ['label' => 'Top of the quiz', 'amount' => 5],
            ['label' => 'Late to class', 'amount' => -1],
            ['label' => 'Homework not done', 'amount' => -2],
        ];

        foreach ($presets as $preset) {
            CoinReason::firstOrCreate(['label' => $preset['label']], $preset);
        }

        if (app()->isLocal()) {
            $this->call(DemoSeeder::class);
        }
    }
}
