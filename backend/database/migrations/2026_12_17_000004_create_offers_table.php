<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * An offer is one seller's price for one product. Customers compare offers on the product page.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('offers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained()->restrictOnDelete();
            $table->foreignId('seller_id')->constrained()->restrictOnDelete();
            // DECIMAL(10,2), never FLOAT: 0.1 + 0.2 must equal exactly 0.30 when money is involved.
            $table->decimal('price', 10, 2);
            // Optional "was" price. When it is higher than price, the offer counts as a deal.
            $table->decimal('original_price', 10, 2)->nullable();
            $table->char('currency', 3)->default('EUR');
            // Sellers can pause an offer without deleting it (deleting would break order history).
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            // A seller has at most one offer per product.
            $table->unique(['product_id', 'seller_id']);
            // Speeds up "cheapest active offer for this product" queries.
            $table->index(['product_id', 'is_active', 'price']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('offers');
    }
};
