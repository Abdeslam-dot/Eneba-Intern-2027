<?php

namespace Tests\Unit;

use App\Services\SearchService;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/** Pure unit tests: no database, no Laravel app needed. */
class SearchServiceTest extends TestCase
{
    #[DataProvider('distances')]
    public function test_edit_distance(string $a, string $b, int $expected): void
    {
        $this->assertSame($expected, (new SearchService)->editDistance($a, $b));
    }

    public static function distances(): array
    {
        return [
            'identical' => ['ring', 'ring', 0],
            'one missing letter' => ['minecrat', 'minecraft', 1],
            'swapped neighbours count as one' => ['rign', 'ring', 1],
            'substitution' => ['gate', 'game', 1],
            'missing middle letter' => ['eldn', 'elden', 1],
            'two edits' => ['cybrpnuk', 'cyberpunk', 2],
            'empty string' => ['', 'abc', 3],
        ];
    }

    public function test_normalize_removes_case_accents_and_punctuation(): void
    {
        $service = new SearchService;

        $this->assertSame('baldurs gate 3', $service->normalize("Baldur's Gate 3!"));
        $this->assertSame('pokemon', $service->normalize('Pokémon'));
        $this->assertSame('the witcher 3 wild hunt', $service->normalize('The Witcher 3: Wild  Hunt'));
    }

    public function test_match_reports_typo_matches_separately(): void
    {
        $service = new SearchService;

        $this->assertFalse($service->match('elden', 'elden ring')['typo']);
        $this->assertTrue($service->match('eldn', 'elden ring')['typo']);
        $this->assertSame(0.0, (float) $service->match('zzz', 'elden ring')['score']);
    }
}
