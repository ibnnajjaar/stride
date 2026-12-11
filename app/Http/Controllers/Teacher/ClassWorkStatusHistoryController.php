<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\ClassWork;
use App\Models\User;
use Illuminate\Http\JsonResponse;

class ClassWorkStatusHistoryController extends Controller
{
    /**
     * Every recorded change to one student's status on a class work, oldest first.
     */
    public function __invoke(ClassWork $work, User $student): JsonResponse
    {
        $status = $work->statuses()->where('student_id', $student->id)->firstOrFail();

        return response()->json([
            'audits' => $status->audits()
                ->with('user:id,name')
                ->oldest('id')
                ->get()
                ->map(fn (AuditLog $audit) => $audit->present()),
        ]);
    }
}
