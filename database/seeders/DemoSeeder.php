<?php

namespace Database\Seeders;

use App\Enums\Role;
use App\Enums\WorkStatus;
use App\Models\Classroom;
use App\Models\CoinEntry;
use App\Models\CoinReason;
use App\Models\Material;
use App\Models\User;
use Illuminate\Database\Seeder;

class DemoSeeder extends Seeder
{
    /**
     * A small demo class for local use. Every demo account signs in
     * with the password "password".
     */
    public function run(): void
    {
        if (Classroom::query()->exists()) {
            return;
        }

        $teacher = User::query()->where('role', Role::Teacher)->first();
        $classroom = Classroom::create(['name' => 'Grade 9 Maths']);
        $season = $classroom->currentSeason();

        $names = ['Aishath Leena', 'Ahmed Zayan', 'Mariyam Shaina', 'Ibrahim Naail', 'Fathimath Eema', 'Hassan Rayyan'];
        $students = collect();

        foreach ($names as $index => $name) {
            $student = User::create([
                'name' => $name,
                'username' => 'student'.($index + 1),
                'mobile' => '79000'.str_pad((string) ($index + 1), 2, '0', STR_PAD_LEFT),
                'role' => Role::Student,
                'password' => 'password',
            ]);

            $classroom->enrol($student);
            $students->push($student);
        }

        $parent = User::create([
            'name' => 'Leena and Zayan\'s parent',
            'username' => 'parent1',
            'mobile' => '7910001',
            'role' => Role::Guardian,
            'password' => 'password',
        ]);
        $parent->children()->sync([$students[0]->id, $students[1]->id]);

        $reasons = CoinReason::all();

        foreach ($students as $index => $student) {
            foreach ($reasons->random(3) as $offset => $reason) {
                CoinEntry::create([
                    'classroom_id' => $classroom->id,
                    'season_id' => $season->id,
                    'student_id' => $student->id,
                    'coin_reason_id' => $reason->id,
                    'amount' => $reason->amount,
                    'reason' => $reason->label,
                    'entry_date' => now()->subDays($index + $offset)->toDateString(),
                    'created_by' => $teacher?->id,
                ]);
            }
        }

        $work = $classroom->classWorks()->create([
            'title' => 'Algebra worksheet 3',
            'description' => 'Questions 1 to 12. Show your working for each answer.',
            'assigned_on' => now()->subDays(3)->toDateString(),
            'due_on' => now()->addDays(2)->toDateString(),
        ]);

        foreach ($students as $index => $student) {
            $work->statuses()->create([
                'student_id' => $student->id,
                'status' => $index < 2 ? WorkStatus::Complete : WorkStatus::Pending,
            ]);
        }

        $material = Material::create([
            'title' => 'Introduction to algebra',
            'description' => 'Watch before Thursday\'s lesson.',
            'type' => 'Video',
            'topic' => 'Algebra',
            'kind' => 'link',
            'url' => 'https://www.youtube.com/results?search_query=introduction+to+algebra',
        ]);
        $material->classrooms()->attach($classroom->id);
    }
}
