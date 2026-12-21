<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/** A slide in the homepage hero carousel. */
#[Fillable(['title', 'subtitle', 'image_url', 'cta_label', 'cta_url', 'position', 'is_active', 'starts_at', 'ends_at'])]
class Banner extends Model
{
    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'position' => 'integer',
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
        ];
    }
}
