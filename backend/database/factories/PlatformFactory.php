<?php

namespace Database\Factories;

use App\Models\Platform;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<Platform> */
class PlatformFactory extends Factory
{
    public function definition(): array
    {
        $name = Str::title(fake()->unique()->word()).' Store';

        return ['name' => $name, 'slug' => Str::slug($name)];
    }
}
