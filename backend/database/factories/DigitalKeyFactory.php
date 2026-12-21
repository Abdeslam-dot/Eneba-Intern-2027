<?php

namespace Database\Factories;

use App\Enums\DigitalKeyStatus;
use App\Models\DigitalKey;
use App\Models\Offer;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<DigitalKey> */
class DigitalKeyFactory extends Factory
{
    public function definition(): array
    {
        return [
            'offer_id' => Offer::factory(),
            'code' => self::fakeCode(),
            'status' => DigitalKeyStatus::Available,
        ];
    }

    /** Clearly fictional key format, e.g. DEMO-7KQ2M-X9PLA-3RT8C-WB4ZN. */
    public static function fakeCode(): string
    {
        $groups = array_map(fn () => Str::upper(Str::random(5)), range(1, 4));

        return 'DEMO-'.implode('-', $groups);
    }

    public function sold(): static
    {
        return $this->state(['status' => DigitalKeyStatus::Sold, 'sold_at' => now()]);
    }
}
