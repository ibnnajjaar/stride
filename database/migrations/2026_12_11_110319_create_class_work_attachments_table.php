<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * A class work can carry several files and several links. The single
     * attachment and link columns are moved over, then dropped.
     */
    public function up(): void
    {
        Schema::create('class_work_attachments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('class_work_id')->constrained()->cascadeOnDelete();
            $table->string('path');
            $table->string('name');
            $table->unsignedBigInteger('size')->nullable();
            $table->timestamps();
        });

        Schema::table('class_works', function (Blueprint $table) {
            $table->json('links')->nullable()->after('due_on');
        });

        DB::table('class_works')->orderBy('id')->each(function (object $work) {
            if ($work->link) {
                DB::table('class_works')->where('id', $work->id)->update(['links' => json_encode([$work->link])]);
            }

            if ($work->attachment_path) {
                DB::table('class_work_attachments')->insert([
                    'class_work_id' => $work->id,
                    'path' => $work->attachment_path,
                    'name' => $work->attachment_name ?? basename($work->attachment_path),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        });

        Schema::table('class_works', function (Blueprint $table) {
            $table->dropColumn(['link', 'attachment_path', 'attachment_name']);
        });
    }

    /**
     * Keeps the first link and the first attachment of each class work.
     */
    public function down(): void
    {
        Schema::table('class_works', function (Blueprint $table) {
            $table->string('link', 2000)->nullable();
            $table->string('attachment_path')->nullable();
            $table->string('attachment_name')->nullable();
        });

        DB::table('class_works')->orderBy('id')->each(function (object $work) {
            $links = json_decode($work->links ?? '[]', true) ?: [];
            $attachment = DB::table('class_work_attachments')->where('class_work_id', $work->id)->orderBy('id')->first();

            DB::table('class_works')->where('id', $work->id)->update([
                'link' => $links[0] ?? null,
                'attachment_path' => $attachment?->path,
                'attachment_name' => $attachment?->name,
            ]);
        });

        Schema::table('class_works', function (Blueprint $table) {
            $table->dropColumn('links');
        });

        Schema::dropIfExists('class_work_attachments');
    }
};
