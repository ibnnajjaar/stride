<?php

namespace App\Http\Controllers;

use App\Models\ClassWork;
use App\Models\ClassWorkAttachment;
use App\Models\Material;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DownloadController extends Controller
{
    /**
     * Download a material's file. Students and parents may only fetch
     * visible materials shared with a class they belong to.
     */
    public function material(Request $request, Material $material): StreamedResponse
    {
        $user = $request->user();

        if (! $user->isTeacher()) {
            abort_if($material->is_hidden, 404);

            $allowed = $material->classrooms()
                ->whereHas('students', fn ($query) => $query->whereIn('users.id', $user->accessibleStudentIds()))
                ->exists();

            abort_unless($allowed, 403);
        }

        abort_unless($material->isFile() && $material->file_path, 404);
        abort_unless(Storage::disk('local')->exists($material->file_path), 404);

        return Storage::disk('local')->download($material->file_path, $material->file_name);
    }

    /**
     * Download one of a class work's attachments. Students and parents may only
     * fetch it when the work was assigned to them or their child.
     */
    public function classWork(Request $request, ClassWork $work, ClassWorkAttachment $attachment): StreamedResponse
    {
        $user = $request->user();

        if (! $user->isTeacher()) {
            $allowed = $work->statuses()
                ->whereIn('student_id', $user->accessibleStudentIds())
                ->exists();

            abort_unless($allowed, 403);
        }

        abort_unless(Storage::disk('local')->exists($attachment->path), 404);

        return Storage::disk('local')->download($attachment->path, $attachment->name);
    }
}
