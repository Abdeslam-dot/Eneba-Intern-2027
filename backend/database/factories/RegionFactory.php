<?php

namespace Database\Factories;

use App\Models\Region;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<Region> */
class RegionFactory extends Factory
{
    public function definition(): array
    {
        $name = fake()->unique()->country();

        return ['name' => $name, 'code' => Str::upper(Str::slug($name, '_'))];
    }
}
