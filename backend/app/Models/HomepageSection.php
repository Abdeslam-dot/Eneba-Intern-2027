<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/** Which homepage blocks are shown, in what order, with what heading. */
#[Fillable(['key', 'title', 'position', 'is_active', 'item_limit'])]
class HomepageSection extends Model
{
    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'position' => 'integer',
            'item_limit' => 'integer',
        ];
    }
}
