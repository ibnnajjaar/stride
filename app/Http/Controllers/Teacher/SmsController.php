<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\Classroom;
use App\Models\ClassWork;
use App\Models\Material;
use App\Models\SmsMessage;
use App\Models\SmsRecipient;
use App\Models\User;
use App\Sms\SmsGateway;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class SmsController extends Controller
{
    public function index(Request $request, Classroom $classroom): Response
    {
        $students = $classroom->students()
            ->with('guardians:id,name,mobile,is_active')
            ->orderBy('name')
            ->get();

        $log = $classroom->smsMessages()
            ->with(['recipients' => fn ($query) => $query
                ->whereIn('status', [SmsRecipient::FAILED, SmsRecipient::SKIPPED])
                ->orderBy('name'),
            ])
            ->withCount([
                'recipients as sent_count' => fn ($query) => $query->where('status', SmsRecipient::SENT),
                'recipients as failed_count' => fn ($query) => $query->where('status', SmsRecipient::FAILED),
                'recipients as skipped_count' => fn ($query) => $query->where('status', SmsRecipient::SKIPPED),
            ])
            ->latest('id')
            ->limit(30)
            ->get();

        return Inertia::render('Teacher/Sms/Index', [
            'classroom' => $classroom->summary(),
            'students' => $students->map(fn (User $student) => [
                'id' => $student->id,
                'name' => $student->name,
                'is_active' => $student->is_active,
                'has_mobile' => filled($student->mobile),
                'parents' => $student->guardians
                    ->where('is_active', true)
                    ->map(fn (User $parent) => [
                        'id' => $parent->id,
                        'name' => $parent->name,
                        'has_mobile' => filled($parent->mobile),
                    ])
                    ->values(),
            ]),
            'draft' => $this->draft($request, $classroom),
            'log' => $log->map(fn (SmsMessage $message) => [
                'id' => $message->id,
                'body' => $message->body,
                'audience' => $message->audience,
                'sent_at' => $message->created_at->toIso8601String(),
                'sent_count' => $message->sent_count,
                'failed_count' => $message->failed_count,
                'skipped_count' => $message->skipped_count,
                'skipped' => $message->recipients->where('status', SmsRecipient::SKIPPED)->pluck('name')->values(),
                'failed' => $message->recipients->where('status', SmsRecipient::FAILED)
                    ->map(fn (SmsRecipient $recipient) => ['name' => $recipient->name, 'error' => $recipient->error])
                    ->values(),
            ]),
        ]);
    }

    public function store(Request $request, Classroom $classroom, SmsGateway $gateway): RedirectResponse
    {
        $data = $request->validate([
            'body' => ['required', 'string', 'max:612'],
            'audience' => ['required', Rule::in(['students', 'parents', 'both'])],
            'student_ids' => ['nullable', 'array'],
            'student_ids.*' => ['integer'],
            'related_type' => ['nullable', Rule::in(['material', 'work'])],
            'related_id' => ['nullable', 'integer'],
        ]);

        $students = $classroom->students()
            ->with('guardians')
            ->when(! empty($data['student_ids']), fn ($query) => $query->whereIn('users.id', $data['student_ids']))
            ->get();

        $recipients = $this->recipients($students, $data['audience']);

        if ($recipients->isEmpty()) {
            return back()->with('error', 'There is nobody to send this message to.');
        }

        $message = SmsMessage::create([
            'classroom_id' => $classroom->id,
            'related_type' => $data['related_type'] ?? null,
            'related_id' => $data['related_id'] ?? null,
            'body' => $data['body'],
            'audience' => $data['audience'],
            'sent_by' => $request->user()->id,
        ]);

        $counts = [SmsRecipient::SENT => 0, SmsRecipient::FAILED => 0, SmsRecipient::SKIPPED => 0];

        foreach ($recipients as $recipient) {
            $status = SmsRecipient::SKIPPED;
            $error = null;

            if (filled($recipient->mobile)) {
                try {
                    $gateway->send($recipient->mobile, $data['body']);
                    $status = SmsRecipient::SENT;
                } catch (Throwable $exception) {
                    report($exception);
                    $status = SmsRecipient::FAILED;
                    $error = mb_substr($exception->getMessage(), 0, 500);
                }
            }

            $message->recipients()->create([
                'user_id' => $recipient->id,
                'name' => $recipient->name,
                'mobile' => $recipient->mobile,
                'status' => $status,
                'error' => $error,
            ]);

            $counts[$status]++;
        }

        $summary = "Sent to {$counts[SmsRecipient::SENT]}.";

        if ($counts[SmsRecipient::FAILED] > 0) {
            $summary .= " Failed for {$counts[SmsRecipient::FAILED]}.";
        }

        if ($counts[SmsRecipient::SKIPPED] > 0) {
            $summary .= " Skipped {$counts[SmsRecipient::SKIPPED]} with no mobile number.";
        }

        return redirect()->route('teacher.sms.index', $classroom)->with('success', $summary);
    }

    /**
     * Everyone who should get the message, each person once.
     *
     * @param  Collection<int, User>  $students
     * @return Collection<int, User>
     */
    private function recipients(Collection $students, string $audience): Collection
    {
        $recipients = collect();

        if ($audience !== 'parents') {
            $recipients = $recipients->merge($students->where('is_active', true));
        }

        if ($audience !== 'students') {
            $recipients = $recipients->merge(
                $students->flatMap(fn (User $student) => $student->guardians)->where('is_active', true)
            );
        }

        return $recipients->unique('id')->values();
    }

    /**
     * A suggested message when the teacher arrives from a material or class work.
     *
     * A class work limited to some students suggests just those students.
     *
     * @return array{body: string, related_type: string|null, related_id: int|null, student_ids: list<int>|null}
     */
    private function draft(Request $request, Classroom $classroom): array
    {
        if ($request->filled('material')) {
            $material = $classroom->materials()->find($request->integer('material'));

            if ($material instanceof Material) {
                return [
                    'body' => "New material in {$classroom->name}: {$material->title}",
                    'related_type' => 'material',
                    'related_id' => $material->id,
                    'student_ids' => null,
                ];
            }
        }

        if ($request->filled('work')) {
            $work = $classroom->classWorks()->find($request->integer('work'));

            if ($work instanceof ClassWork) {
                $assigned = $work->statuses()->pluck('student_id');
                $enrolled = $classroom->students()->pluck('users.id');

                return [
                    'body' => "New class work in {$classroom->name}: {$work->title}. Due ".$work->due_on->format('j M Y').'.',
                    'related_type' => 'work',
                    'related_id' => $work->id,
                    'student_ids' => $enrolled->diff($assigned)->isEmpty() ? null : $assigned->intersect($enrolled)->values()->all(),
                ];
            }
        }

        return ['body' => '', 'related_type' => null, 'related_id' => null, 'student_ids' => null];
    }
}
