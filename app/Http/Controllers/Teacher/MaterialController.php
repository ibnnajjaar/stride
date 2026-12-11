<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\Classroom;
use App\Models\Material;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class MaterialController extends Controller
{
    public function index(Classroom $classroom): Response
    {
        $materials = $classroom->materials()
            ->with('classrooms:id')
            ->latest('materials.id')
            ->get();

        return Inertia::render('Teacher/Materials/Index', [
            'classroom' => $classroom->summary(),
            'materials' => $materials->map(fn (Material $material) => [
                ...$material->summary(),
                'classroom_ids' => $material->classrooms->pluck('id')->values(),
            ]),
            'classes' => Classroom::query()->whereNull('archived_at')->orderBy('name')->get(['id', 'name']),
            'types' => $this->types(),
            'topics' => Material::query()->whereNotNull('topic')->distinct()->orderBy('topic')->pluck('topic'),
        ]);
    }

    public function store(Request $request, Classroom $classroom): RedirectResponse
    {
        abort_if($classroom->isArchived(), 403, 'This class is archived.');

        $data = $request->validate([
            ...$this->rules(),
            'kind' => ['required', Rule::in(['file', 'link'])],
            'url' => ['nullable', 'required_if:kind,link', 'url', 'max:2000'],
            'file' => ['nullable', 'required_if:kind,file', 'file', 'max:51200'],
        ]);

        $attributes = [
            'title' => $data['title'],
            'description' => $data['description'] ?? null,
            'type' => $data['type'],
            'topic' => $data['topic'] ?? null,
            'kind' => $data['kind'],
        ];

        if ($data['kind'] === 'file') {
            $file = $request->file('file');
            $attributes += [
                'file_path' => $file->store('materials', 'local'),
                'file_name' => $file->getClientOriginalName(),
                'file_size' => $file->getSize(),
            ];
        } else {
            $attributes['url'] = $data['url'];
        }

        $material = Material::create($attributes);
        $material->classrooms()->sync($this->classroomIds($data['classroom_ids'] ?? [], $classroom));

        return back()->with('success', 'Material added.');
    }

    public function update(Request $request, Material $material): RedirectResponse
    {
        $this->abortIfLocked($material);

        $data = $request->validate([
            ...$this->rules(),
            'url' => [Rule::requiredIf(! $material->isFile()), 'nullable', 'url', 'max:2000'],
        ]);

        $material->update([
            'title' => $data['title'],
            'description' => $data['description'] ?? null,
            'type' => $data['type'],
            'topic' => $data['topic'] ?? null,
            'url' => $material->isFile() ? null : $data['url'],
        ]);

        if (! empty($data['classroom_ids'])) {
            $material->classrooms()->sync(
                Classroom::query()->whereIn('id', $data['classroom_ids'])->pluck('id')->all()
            );
        }

        return back()->with('success', 'Material saved.');
    }

    public function toggleHidden(Material $material): RedirectResponse
    {
        $this->abortIfLocked($material);

        $material->update(['is_hidden' => ! $material->is_hidden]);

        return back()->with('success', $material->is_hidden ? 'Material hidden from students.' : 'Material is visible again.');
    }

    public function destroy(Material $material): RedirectResponse
    {
        $this->abortIfLocked($material);

        if ($material->file_path) {
            Storage::disk('local')->delete($material->file_path);
        }

        $material->delete();

        return back()->with('success', 'Material deleted.');
    }

    /**
     * A material shared only with archived classes is read-only, like those classes.
     */
    private function abortIfLocked(Material $material): void
    {
        abort_if($material->isLocked(), 403, 'This material belongs to archived classes only.');
    }

    /**
     * @return array<string, list<mixed>>
     */
    private function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:2000'],
            'type' => ['required', 'string', 'max:50'],
            'topic' => ['nullable', 'string', 'max:100'],
            'classroom_ids' => ['nullable', 'array'],
            'classroom_ids.*' => ['integer'],
        ];
    }

    /**
     * The default types plus any the teacher has typed before.
     *
     * @return list<string>
     */
    private function types(): array
    {
        return collect(Material::DEFAULT_TYPES)
            ->merge(Material::query()->distinct()->pluck('type'))
            ->unique()
            ->values()
            ->all();
    }

    /**
     * The chosen classes, always including the class the material was added from.
     *
     * @param  array<int, mixed>  $ids
     * @return list<int>
     */
    private function classroomIds(array $ids, Classroom $classroom): array
    {
        return Classroom::query()
            ->whereIn('id', [...$ids, $classroom->id])
            ->pluck('id')
            ->all();
    }
}
