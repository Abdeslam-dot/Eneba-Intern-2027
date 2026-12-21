<?php

namespace Tests\Feature\Api;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SearchTest extends TestCase
{
    use CatalogTestHelpers, RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        foreach (['Elden Ring', 'Minecraft', 'Cyberpunk 2077', "Baldur's Gate 3", 'Xbox Game Pass Ultimate', 'Hogwarts Legacy'] as $title) {
            $this->productWithOffer($title, '20.00');
        }
    }

    /** @return string[] titles returned by /api/search */
    private function search(string $q): array
    {
        return collect($this->getJson('/api/search?q='.urlencode($q))->assertOk()->json('data'))->pluck('title')->all();
    }

    public function test_search_is_case_insensitive(): void
    {
        $this->assertSame(['Elden Ring'], $this->search('ELDEN RING'));
    }

    public function test_search_matches_partial_names(): void
    {
        $this->assertSame(['Hogwarts Legacy'], $this->search('hogw'));
        $this->assertSame(['Cyberpunk 2077'], $this->search('punk'));
    }

    public function test_search_tolerates_typos(): void
    {
        $this->assertSame(['Minecraft'], $this->search('minecrat'));    // missing letter
        $this->assertSame(['Elden Ring'], $this->search('eldn rign'));  // missing letter + swapped letters
        $this->assertSame(['Cyberpunk 2077'], $this->search('cyberpnuk'));
    }

    public function test_punctuation_is_ignored(): void
    {
        $this->assertSame(["Baldur's Gate 3"], $this->search('baldurs gate'));
    }

    public function test_exact_matches_beat_typo_matches(): void
    {
        // "gate" is one typo away from "game", but an exact word match exists, so only it is returned.
        $this->assertSame(["Baldur's Gate 3"], $this->search('gate'));
    }

    public function test_short_words_are_not_fuzzy_matched(): void
    {
        $this->assertSame([], $this->search('ab'));
    }

    public function test_no_match_returns_an_empty_list(): void
    {
        $this->getJson('/api/search?q=zzzzzz')
            ->assertOk()
            ->assertJsonCount(0, 'data')
            ->assertJsonPath('meta.count', 0);
    }

    public function test_query_is_required(): void
    {
        $this->getJson('/api/search?q=')->assertUnprocessable()->assertJsonValidationErrors('q');
        $this->getJson('/api/search')->assertUnprocessable();
    }

    public function test_limit_caps_the_number_of_results(): void
    {
        // "a" appears in several titles; limit=2 must cap the results.
        $this->getJson('/api/search?q=a&limit=2')->assertJsonCount(2, 'data')->assertJsonPath('meta.count', 2);
    }
}
