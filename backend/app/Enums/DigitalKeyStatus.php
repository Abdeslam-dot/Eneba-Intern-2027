<?php

namespace App\Enums;

/** Lifecycle of one activation key in the inventory. */
enum DigitalKeyStatus: string
{
    case Available = 'available';
    case Sold = 'sold';
}
