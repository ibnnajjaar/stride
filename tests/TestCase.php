<?php

namespace Tests;

use App\Models\Classroom;
use App\Models\User;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Collection;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // Pages render without needing a compiled front end.
        $this->withoutVite();
    }

    protected function teacher(): User
    {
        return User::factory()->teacher()->create();
    }

    /**
     * A class with an open season and the given number of enrolled students.
     *
     * @return array{0: Classroom, 1: Collection<int, User>}
     */
    protected function classroomWithStudents(int $count = 3, string $name = 'Grade 9 Maths'): array
    {
        $classroom = Classroom::create(['name' => $name]);
        $classroom->currentSeason();

        $students = User::factory()->count($count)->create();
        $students->each(fn (User $student) => $classroom->enrol($student));

        return [$classroom, $students];
    }

    protected function parentOf(User ...$children): User
    {
        $parent = User::factory()->guardian()->create();
        $parent->children()->sync(array_map(fn (User $child) => $child->id, $children));

        return $parent;
    }
}
