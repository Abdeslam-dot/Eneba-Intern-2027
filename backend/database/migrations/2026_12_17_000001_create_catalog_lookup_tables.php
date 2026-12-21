<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Lookup tables used to classify products: categories, platforms and regions.
 * They are small, rarely change, and are what the store filters are built from.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('categories', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->timestamps();
        });

        Schema::create('platforms', function (Blueprint $table) {
            $table->id();
            $table->string('name');            // e.g. "Steam", "PlayStation Network"
            $table->string('slug')->unique();  // e.g. "steam", used in URLs and filters
            $table->timestamps();
        });

        Schema::create('regions', function (Blueprint $table) {
            $table->id();
            $table->string('name');            // e.g. "Europe"
            $table->string('code')->unique();  // e.g. "EUROPE", shown on product cards
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('regions');
        Schema::dropIfExists('platforms');
        Schema::dropIfExists('categories');
    }
};
