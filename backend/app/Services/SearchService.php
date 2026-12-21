<?php

namespace App\Services;

use App\Models\Product;
use Illuminate\Support\Str;

/**
 * Product search with partial matching and typo tolerance.
 *
 * How it works:
 *  1. Normalise text: lowercase, remove accents and punctuation ("Baldur's" -> "baldurs").
 *  2. Compare the query to every product title and give it a score:
 *       - exact title, title prefix or substring match      -> strongest scores
 *       - otherwise word by word: every query word must match a title word,
 *         exactly, as a prefix ("cyber" -> "cyberpunk"), or with a small typo
 *         ("minecrat" -> "minecraft") measured by edit distance.
 *  3. If at least one product matches without typos, typo-only matches are dropped
 *     ("gate" finds "Baldur's Gate", not also "Game Pass"). Typo tolerance is a fallback.
 *  4. Return the matching product ids, best score first.
 *
 * Limitation (documented in DECISIONS.md): titles are scored in PHP, which is fine for a
 * catalog of hundreds or a few thousand products. At Eneba's scale this would move to a
 * dedicated search engine (e.g. Meilisearch or OpenSearch) behind the same interface.
 */
class SearchService
{
    private const EXACT_SCORE = 100.0;

    private const PREFIX_SCORE = 80.0;

    /**
     * Product ids that match the query, ordered by relevance (best first).
     *
     * @return array<int, int>
     */
    public function matchingProductIds(string $query, ?int $limit = null): array
    {
        $normalizedQuery = $this->normalize($query);
        if ($normalizedQuery === '') {
            return [];
        }

        $exact = [];
        $fuzzy = [];
        foreach (Product::query()->select(['id', 'title'])->cursor() as $product) {
            $match = $this->match($normalizedQuery, $this->normalize($product->title));
            if ($match['score'] > 0) {
                $match['typo'] ? $fuzzy[$product->id] = $match['score'] : $exact[$product->id] = $match['score'];
            }
        }
        $scores = $exact !== [] ? $exact : $fuzzy;

        // Highest score first; equal scores keep a stable order by id.
        uksort($scores, fn (int $a, int $b) => [$scores[$b], $a] <=> [$scores[$a], $b]);

        $ids = array_keys($scores);

        return $limit === null ? $ids : array_slice($ids, 0, $limit);
    }

    /**
     * Score one title against the query. score 0 means "no match"; higher is more relevant.
     * typo = true when at least one word only matched thanks to typo tolerance.
     *
     * @return array{score: float, typo: bool}
     */
    public function match(string $query, string $title): array
    {
        if ($title === $query) {
            return ['score' => 1000, 'typo' => false];
        }
        if (str_starts_with($title, $query)) {
            return ['score' => 900, 'typo' => false];
        }
        if (str_contains($title, $query)) {
            return ['score' => 800, 'typo' => false];
        }

        $titleWords = explode(' ', $title);
        $total = 0.0;
        $typo = false;

        foreach (explode(' ', $query) as $queryWord) {
            $best = 0.0;
            foreach ($titleWords as $titleWord) {
                $best = max($best, $this->wordScore($queryWord, $titleWord));
            }
            if ($best === 0.0) {
                return ['score' => 0, 'typo' => false]; // every query word must match something
            }
            $typo = $typo || $best < self::PREFIX_SCORE;
            $total += $best;
        }

        return ['score' => $total, 'typo' => $typo];
    }

    /** How well one query word matches one title word. */
    private function wordScore(string $queryWord, string $titleWord): float
    {
        if ($queryWord === $titleWord) {
            return self::EXACT_SCORE;
        }
        if (str_starts_with($titleWord, $queryWord)) {
            return self::PREFIX_SCORE; // partial word: "hogw" -> "hogwarts"
        }

        $maxTypos = $this->allowedTypos($queryWord);
        if ($maxTypos === 0) {
            return 0.0;
        }

        // Compare against the whole word, and against its beginning (the user may still be typing).
        $distance = min(
            $this->editDistance($queryWord, $titleWord),
            $this->editDistance($queryWord, substr($titleWord, 0, strlen($queryWord)))
        );

        return $distance <= $maxTypos ? 60.0 - 10 * $distance : 0.0;
    }

    /** Short words must match exactly, otherwise "fc" would match half the catalog. */
    private function allowedTypos(string $word): int
    {
        $length = strlen($word);

        return match (true) {
            $length <= 3 => 0,
            $length <= 5 => 1,
            default => 2,
        };
    }

    /**
     * Optimal String Alignment distance (a Damerau-Levenshtein variant): the number of
     * single-character inserts, deletes, substitutions or swaps of two neighbours needed to
     * turn $a into $b. PHP's built-in levenshtein() counts a swap ("rign" -> "ring") as 2;
     * this counts it as 1, which matches how people actually mistype.
     */
    public function editDistance(string $a, string $b): int
    {
        $lenA = strlen($a);
        $lenB = strlen($b);
        if ($lenA === 0) {
            return $lenB;
        }
        if ($lenB === 0) {
            return $lenA;
        }

        $d = [];
        for ($i = 0; $i <= $lenA; $i++) {
            $d[$i][0] = $i;
        }
        for ($j = 0; $j <= $lenB; $j++) {
            $d[0][$j] = $j;
        }

        for ($i = 1; $i <= $lenA; $i++) {
            for ($j = 1; $j <= $lenB; $j++) {
                $cost = $a[$i - 1] === $b[$j - 1] ? 0 : 1;
                $d[$i][$j] = min(
                    $d[$i - 1][$j] + 1,        // delete
                    $d[$i][$j - 1] + 1,        // insert
                    $d[$i - 1][$j - 1] + $cost // substitute
                );
                if ($i > 1 && $j > 1 && $a[$i - 1] === $b[$j - 2] && $a[$i - 2] === $b[$j - 1]) {
                    $d[$i][$j] = min($d[$i][$j], $d[$i - 2][$j - 2] + 1); // swap neighbours
                }
            }
        }

        return $d[$lenA][$lenB];
    }

    /** "Baldur's Gate 3!" -> "baldurs gate 3", "Pokémon" -> "pokemon". */
    public function normalize(string $text): string
    {
        $text = Str::lower(Str::ascii($text));
        $text = str_replace(["'", '’'], '', $text);
        $text = preg_replace('/[^a-z0-9]+/', ' ', $text) ?? '';

        return trim($text);
    }
}
