<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Test-only accounts. Their credentials are published in the README on purpose:
 * they exist only for evaluating the demo and never hold real data.
 */
class DemoUserSeeder extends Seeder
{
    public const PASSWORD = 'Demo12345!';

    public function run(): void
    {
        User::create(['name' => 'Demo Customer', 'email' => 'demo@eneba.test', 'password' => self::PASSWORD]);

        // Extra shoppers whose past orders make "Best sellers" meaningful.
        foreach (range(1, 4) as $n) {
            User::create(['name' => "Shopper {$n}", 'email' => "shopper{$n}@eneba.test", 'password' => self::PASSWORD]);
        }
    }
}
