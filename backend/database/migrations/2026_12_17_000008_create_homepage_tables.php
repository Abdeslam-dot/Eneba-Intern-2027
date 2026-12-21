<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Homepage configuration. homepage_sections decides WHICH blocks appear and in what order;
 * each block's content comes from its own service (banners table, order statistics, offers...).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('homepage_sections', function (Blueprint $table) {
            $table->id();
            $table->string('key')->unique();   // hero | best_sellers | deals | new_arrivals
            $table->string('title');           // heading shown above the block
            $table->unsignedSmallInteger('position');
            $table->boolean('is_active')->default(true);
            $table->unsignedSmallInteger('item_limit')->default(8);
            $table->timestamps();
        });

        Schema::create('banners', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('subtitle')->nullable();
            $table->string('image_url');
            $table->string('cta_label');       // button text, e.g. "Shop now"
            $table->string('cta_url');         // frontend route, e.g. "/product/elden-ring-steam-global"
            $table->unsignedSmallInteger('position')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('ends_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('banners');
        Schema::dropIfExists('homepage_sections');
    }
};
