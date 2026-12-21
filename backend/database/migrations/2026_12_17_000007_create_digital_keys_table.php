<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * The inventory: each row is ONE activation key belonging to ONE offer.
 * A key can be sold only once: it has a single order_item_id slot, and checkout locks
 * the rows (SELECT ... FOR UPDATE) before assigning them.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('digital_keys', function (Blueprint $table) {
            $table->id();
            // restrictOnDelete: an offer that still has keys (sold or not) cannot be deleted,
            // otherwise customers would lose keys they already bought.
            $table->foreignId('offer_id')->constrained()->restrictOnDelete();
            // Encrypted with APP_KEY (Laravel "encrypted" cast), so it is stored as long ciphertext.
            $table->text('code');
            // Encryption is random (same key -> different ciphertext), so uniqueness is enforced
            // on a SHA-256 hash of the plain code instead.
            $table->char('code_hash', 64)->unique();
            $table->string('status')->default('available'); // available | sold (App\Enums\DigitalKeyStatus)
            $table->foreignId('order_item_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamp('sold_at')->nullable();
            $table->timestamps();

            // Stock = COUNT(*) WHERE offer_id = ? AND status = 'available'; this index makes it fast.
            $table->index(['offer_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('digital_keys');
    }
};
