<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Orders are financial records, so they keep a snapshot of what was bought and for how much.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            // restrictOnDelete: a user with orders cannot be hard-deleted by accident.
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->string('status')->default('pending'); // pending | paid | failed (App\Enums\OrderStatus)
            $table->decimal('total', 10, 2);
            $table->char('currency', 3)->default('EUR');
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'created_at']); // order history, newest first
        });

        Schema::create('order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            // Links back to the offer/product, but nullable so history survives catalog changes.
            $table->foreignId('offer_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('product_id')->nullable()->constrained()->nullOnDelete();
            // Snapshot columns: what the customer saw at purchase time.
            $table->string('product_title');
            $table->string('platform_name');
            $table->string('region_name');
            $table->string('seller_name');
            $table->decimal('unit_price', 10, 2);
            $table->unsignedSmallInteger('quantity');
            $table->timestamps();

            $table->index('product_id'); // "best sellers" groups by product
        });

        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('provider')->default('demo'); // simulated payments only, no real money
            $table->string('status');                    // succeeded | failed (App\Enums\PaymentStatus)
            $table->decimal('amount', 10, 2);
            $table->char('currency', 3)->default('EUR');
            $table->string('reference')->unique();       // e.g. "DEMO-PAY-8F3K2..."
            $table->string('failure_reason')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payments');
        Schema::dropIfExists('order_items');
        Schema::dropIfExists('orders');
    }
};
