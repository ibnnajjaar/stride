<?php

namespace Database\Seeders;

use App\Enums\Role;
use App\Enums\WorkStatus;
use App\Models\Classroom;
use App\Models\ClassWork;
use App\Models\CoinEntry;
use App\Models\CoinReason;
use App\Models\Material;
use App\Models\Season;
use App\Models\SmsMessage;
use App\Models\SmsRecipient;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Collection;

class DemoSeeder extends Seeder
{
    /**
     * Demo classes, students, parents and class activity for local use.
     * Every demo account signs in with the password "password".
     */
    public function run(): void
    {
        if (Classroom::query()->exists()) {
            return;
        }

        $teacher = User::query()->where('role', Role::Teacher)->first();

        // Local sign-in, including the one-click login link, should not stop at the change-password screen.
        $teacher?->update(['must_change_password' => false]);

        $students = $this->students();
        $this->parents($students);

        $gradeNineMaths = Classroom::create(['name' => 'Grade 9 Maths']);
        $gradeNineScience = Classroom::create(['name' => 'Grade 9 Science']);
        $gradeTenMaths = Classroom::create(['name' => 'Grade 10 Maths']);
        $gradeEightMaths = Classroom::create(['name' => 'Grade 8 Maths']);

        $this->enrol($gradeNineMaths, $students->slice(0, 12));
        $this->enrol($gradeNineScience, $students->slice(0, 10));
        $this->enrol($gradeTenMaths, $students->slice(12, 10));
        $this->enrol($gradeEightMaths, $students->slice(22, 4));

        // A student who left the class keeps their past records.
        $gradeNineMaths->enrol($students[22]);

        $this->endedSeason($gradeNineMaths, $teacher);

        foreach ([$gradeNineMaths, $gradeNineScience, $gradeTenMaths, $gradeEightMaths] as $classroom) {
            $this->coins($classroom, $classroom->currentSeason(), $teacher, days: 21);
        }

        $gradeNineMaths->unenrol($students[22]);

        $this->classWorks($gradeNineMaths, $teacher, [
            ['Algebra worksheet 1', 'Questions 1 to 10 on simplifying expressions.', -24, -18],
            ['Algebra worksheet 2', 'Questions 1 to 15 on expanding brackets.', -14, -7],
            ['Algebra worksheet 3', 'Questions 1 to 12. Show your working for each answer.', -3, 2],
            ['Linear equations project', 'Make a poster that explains how to solve a linear equation.', -1, 9],
        ]);
        $this->classWorks($gradeNineScience, $teacher, [
            ['Cells diagram', 'Label the parts of a plant cell and an animal cell.', -12, -5],
            ['Lab report: osmosis', 'Write up the potato osmosis practical using the template.', -4, 3],
        ]);
        $this->classWorks($gradeTenMaths, $teacher, [
            ['Trigonometry practice', 'Exercise 7B, all questions.', -10, -3],
            ['Past paper 2023 paper 1', 'Complete under timed conditions, 1 hour 30 minutes.', -2, 5],
        ]);
        $this->classWorks($gradeEightMaths, $teacher, [
            ['Fractions revision', 'Exercise 4A and 4B.', -60, -53],
        ]);

        $this->materials($gradeNineMaths, $gradeNineScience, $gradeTenMaths);
        $this->smsHistory($gradeNineMaths, $teacher);

        $gradeEightMaths->update(['archived_at' => now()->subDays(40)]);
    }

    /**
     * Twenty-six students. A few have no mobile, one is deactivated and one
     * has not signed in yet, so those states show up in the teacher's lists.
     *
     * @return Collection<int, User>
     */
    private function students(): Collection
    {
        $names = [
            'Aishath Leena', 'Ahmed Zayan', 'Mariyam Shaina', 'Ibrahim Naail', 'Fathimath Eema', 'Hassan Rayyan',
            'Aminath Shifa', 'Mohamed Ilham', 'Hawwa Nuha', 'Ali Shaaz', 'Khadheeja Rifa', 'Yoosuf Azaan',
            'Mariyam Hana', 'Abdulla Faiz', 'Aishath Zoya', 'Hussain Nazeef', 'Fathimath Raya', 'Ismail Aiman',
            'Aminath Lamha', 'Ahmed Rishan', 'Hawwa Zahra', 'Mohamed Shamil', 'Aishath Malak', 'Ali Ziyan',
            'Mariyam Inaya', 'Ibrahim Yamin',
        ];

        return collect($names)->map(fn (string $name, int $index) => User::create([
            'name' => $name,
            'username' => 'student'.($index + 1),
            'mobile' => in_array($index, [9, 19], true) ? null : '7900'.str_pad((string) ($index + 1), 3, '0', STR_PAD_LEFT),
            'role' => Role::Student,
            'is_active' => $index !== 21,
            'must_change_password' => $index === 5,
            'password' => 'password',
        ]));
    }

    /**
     * Parents linked to one or two children each. parent1 has two children
     * in the same classes, which is the main case to click through.
     *
     * @param  Collection<int, User>  $students
     */
    private function parents(Collection $students): void
    {
        $parents = [
            ['Leena and Zayan\'s parent', [0, 1]],
            ['Shaina\'s parent', [2]],
            ['Naail and Faiz\'s parent', [3, 13]],
            ['Eema\'s parent', [4]],
            ['Shifa\'s parent', [6]],
            ['Ilham and Raya\'s parent', [7, 16]],
            ['Hana\'s parent', [12]],
            ['Zoya\'s parent', [14]],
        ];

        foreach ($parents as $index => [$name, $children]) {
            $parent = User::create([
                'name' => $name,
                'username' => 'parent'.($index + 1),
                'mobile' => $index === 3 ? null : '7910'.str_pad((string) ($index + 1), 3, '0', STR_PAD_LEFT),
                'role' => Role::Guardian,
                'password' => 'password',
            ]);

            $parent->children()->sync(array_map(fn (int $child) => $students[$child]->id, $children));
        }
    }

    /**
     * @param  Collection<int, User>  $students
     */
    private function enrol(Classroom $classroom, Collection $students): void
    {
        $students->each(fn (User $student) => $classroom->enrol($student));
    }

    /**
     * A finished season with its own coin history, before the open one.
     */
    private function endedSeason(Classroom $classroom, ?User $teacher): void
    {
        $season = $classroom->seasons()->create([
            'name' => 'Season 1',
            'started_at' => now()->subDays(70),
            'ended_at' => now()->subDays(22),
        ]);

        $this->coins($classroom, $season, $teacher, days: 45, fromDaysAgo: 23);
    }

    /**
     * Coin entries spread over a run of days, with a note on some and one
     * cancelled entry.
     */
    private function coins(Classroom $classroom, Season $season, ?User $teacher, int $days, int $fromDaysAgo = 0): void
    {
        $reasons = CoinReason::all();

        foreach ($classroom->students()->get() as $student) {
            foreach (range(1, random_int(3, 7)) as $ignored) {
                $reason = $reasons->random();

                CoinEntry::create([
                    'classroom_id' => $classroom->id,
                    'season_id' => $season->id,
                    'student_id' => $student->id,
                    'coin_reason_id' => $reason->id,
                    'amount' => $reason->amount,
                    'reason' => $reason->label,
                    'note' => random_int(1, 5) === 1 ? 'Well done in class today.' : null,
                    'entry_date' => now()->subDays($fromDaysAgo + random_int(0, $days))->toDateString(),
                    'created_by' => $teacher?->id,
                ]);
            }
        }

        CoinEntry::query()->where('season_id', $season->id)->latest('id')->first()
            ?->update(['cancelled_at' => now(), 'updated_by' => $teacher?->id]);
    }

    /**
     * Class works with statuses that fit their due dates: past works are
     * marked, current ones are partly marked and future ones are pending.
     *
     * @param  list<array{0: string, 1: string, 2: int, 3: int}>  $works
     */
    private function classWorks(Classroom $classroom, ?User $teacher, array $works): void
    {
        $students = $classroom->students()->get();

        foreach ($works as [$title, $description, $assignedOffset, $dueOffset]) {
            $work = ClassWork::create([
                'classroom_id' => $classroom->id,
                'title' => $title,
                'description' => $description,
                'assigned_on' => now()->addDays($assignedOffset)->toDateString(),
                'due_on' => now()->addDays($dueOffset)->toDateString(),
                'links' => str_contains($title, 'Past paper') ? ['https://www.cambridgeinternational.org/'] : null,
            ]);

            foreach ($students as $index => $student) {
                $status = $this->workStatus($dueOffset, $index);

                $work->statuses()->create([
                    'student_id' => $student->id,
                    'status' => $status,
                    'remark' => $status === WorkStatus::Incomplete ? 'Missing the last few questions.' : null,
                    'marked_at' => $status === WorkStatus::Pending ? null : now()->addDays(min($dueOffset, 0)),
                    'marked_by' => $status === WorkStatus::Pending ? null : $teacher?->id,
                ]);
            }
        }
    }

    private function workStatus(int $dueOffset, int $studentIndex): WorkStatus
    {
        if ($dueOffset > 5) {
            return WorkStatus::Pending;
        }

        if ($dueOffset >= 0) {
            return $studentIndex % 3 === 0 ? WorkStatus::Complete : WorkStatus::Pending;
        }

        return match ($studentIndex % 5) {
            0, 1, 2 => WorkStatus::Complete,
            3 => WorkStatus::CompleteLate,
            default => WorkStatus::Incomplete,
        };
    }

    private function materials(Classroom $gradeNineMaths, Classroom $gradeNineScience, Classroom $gradeTenMaths): void
    {
        $materials = [
            ['Introduction to algebra', 'Watch before Thursday\'s lesson.', 'Video', 'Algebra', 'https://www.youtube.com/results?search_query=introduction+to+algebra', [$gradeNineMaths], false],
            ['Solving linear equations', 'Worked examples, step by step.', 'Notes', 'Algebra', 'https://www.bbc.co.uk/bitesize/subjects/z38pycw', [$gradeNineMaths], false],
            ['Trigonometry basics', 'SOH CAH TOA with practice questions.', 'Video', 'Trigonometry', 'https://www.youtube.com/results?search_query=trigonometry+basics', [$gradeTenMaths], false],
            ['Past papers archive', 'Past papers with mark schemes.', 'Past paper', 'Exam practice', 'https://www.cambridgeinternational.org/', [$gradeNineMaths, $gradeTenMaths], false],
            ['Cell structure', 'Read before the cells diagram task.', 'Notes', 'Biology', 'https://www.bbc.co.uk/bitesize/subjects/z9ddmp3', [$gradeNineScience], false],
            ['Osmosis practical video', 'Not ready yet, hidden from students.', 'Video', 'Biology', 'https://www.youtube.com/results?search_query=potato+osmosis+practical', [$gradeNineScience], true],
        ];

        foreach ($materials as [$title, $description, $type, $topic, $url, $classrooms, $isHidden]) {
            $material = Material::create([
                'title' => $title,
                'description' => $description,
                'type' => $type,
                'topic' => $topic,
                'kind' => 'link',
                'url' => $url,
                'is_hidden' => $isHidden,
            ]);

            $material->classrooms()->attach(array_map(fn (Classroom $classroom) => $classroom->id, $classrooms));
        }
    }

    /**
     * Past messages, so the SMS page has a history with skipped recipients.
     */
    private function smsHistory(Classroom $classroom, ?User $teacher): void
    {
        $messages = [
            ['students', 'Reminder: Algebra worksheet 3 is due on '.now()->addDays(2)->format('j M').'.'],
            ['parents', 'Grade 9 Maths has a class test next week. Please make sure your child revises chapters 3 and 4.'],
        ];

        $students = $classroom->students()->with('guardians')->get();

        foreach ($messages as $index => [$audience, $body]) {
            $message = SmsMessage::create([
                'classroom_id' => $classroom->id,
                'body' => $body,
                'audience' => $audience,
                'sent_by' => $teacher?->id,
            ]);
            $message->forceFill(['created_at' => now()->subDays(5 - $index * 3)])->save();

            $recipients = $audience === 'students'
                ? $students
                : $students->flatMap(fn (User $student) => $student->guardians)->unique('id');

            foreach ($recipients as $recipient) {
                $message->recipients()->create([
                    'user_id' => $recipient->id,
                    'name' => $recipient->name,
                    'mobile' => $recipient->mobile,
                    'status' => filled($recipient->mobile) ? SmsRecipient::SENT : SmsRecipient::SKIPPED,
                ]);
            }
        }
    }
}
