<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * A product is one sellable listing: one game/item on ONE platform in ONE region
 * (e.g. "Elden Ring – Steam – GLOBAL"), the same way Eneba lists keys.
 * See DECISIONS.md, "One product = one platform + one region".
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            // restrictOnDelete: a category/platform/region that still has products cannot be deleted.
            $table->foreignId('category_id')->constrained()->restrictOnDelete();
            $table->foreignId('platform_id')->constrained()->restrictOnDelete();
            $table->foreignId('region_id')->constrained()->restrictOnDelete();
            $table->string('title');
            $table->string('slug')->unique();
            $table->text('description');
            $table->string('image_url')->nullable();
            $table->timestamps();

            $table->index('title');       // speeds up prefix searches ("elden%")
            $table->index('created_at');  // "new arrivals" sorts by this
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('products');
    }
};
