<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\InteractionSeverity;
use App\Models\Drug;
use App\Models\DrugInteraction;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;

class DrugService
{
    /**
     * Get paginated & cached list of drugs with search and filtering.
     */
    public function listDrugs(array $filters = []): LengthAwarePaginator
    {
        $search = $filters['search'] ?? null;
        $category = $filters['category'] ?? null;
        $isOtc = isset($filters['is_otc']) ? filter_var($filters['is_otc'], FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE) : null;
        $inStock = isset($filters['in_stock']) ? filter_var($filters['in_stock'], FILTER_VALIDATE_BOOLEAN) : false;
        $page = (int) ($filters['page'] ?? 1);
        $perPage = min((int) ($filters['per_page'] ?? 15), 50);

        $cacheKey = 'drugs_list_' . md5(serialize([
            'search' => $search,
            'category' => $category,
            'is_otc' => $isOtc,
            'in_stock' => $inStock,
            'page' => $page,
            'per_page' => $perPage,
        ]));

        return Cache::remember($cacheKey, 600, function () use ($search, $category, $isOtc, $inStock, $perPage) {
            $query = Drug::query();

            if ($search) {
                $query->search($search);
            }

            if ($category) {
                $query->where('category', $category);
            }

            if ($isOtc !== null) {
                $query->where('is_otc', $isOtc);
            }

            if ($inStock) {
                $query->inStock();
            }

            return $query->orderBy('name_fa', 'asc')->paginate($perPage);
        });
    }

    /**
     * Get unique categories for filtering.
     */
    public function getCategories(): array
    {
        return Cache::remember('drug_categories_list', 3600, function () {
            return Drug::distinct()->pluck('category')->filter()->values()->all();
        });
    }

    /**
     * Check pairwise medical drug interactions for a list of drug IDs.
     */
    public function checkInteractions(array $drugIds): array
    {
        $uniqueDrugIds = array_values(array_unique(array_filter(array_map('intval', $drugIds))));

        if (count($uniqueDrugIds) < 2) {
            return [
                'has_interactions' => false,
                'has_high_risk' => false,
                'total_warnings' => 0,
                'interactions' => [],
            ];
        }

        /** @var Collection<int, DrugInteraction> $interactions */
        $interactions = DrugInteraction::with(['drug', 'interactsWithDrug'])
            ->whereIn('drug_id', $uniqueDrugIds)
            ->whereIn('interacts_with_drug_id', $uniqueDrugIds)
            ->get();

        $formatted = [];
        $hasHighRisk = false;
        $seenPairs = [];

        foreach ($interactions as $interaction) {
            $pairKey = min($interaction->drug_id, $interaction->interacts_with_drug_id) . '_' .
                       max($interaction->drug_id, $interaction->interacts_with_drug_id);

            if (isset($seenPairs[$pairKey])) {
                continue;
            }
            $seenPairs[$pairKey] = true;

            $isHigh = $interaction->severity === InteractionSeverity::HIGH;
            if ($isHigh) {
                $hasHighRisk = true;
            }

            $formatted[] = [
                'id' => $interaction->id,
                'drug_a' => [
                    'id' => $interaction->drug->id,
                    'name_fa' => $interaction->drug->name_fa,
                    'name_en' => $interaction->drug->name_en,
                ],
                'drug_b' => [
                    'id' => $interaction->interactsWithDrug->id,
                    'name_fa' => $interaction->interactsWithDrug->name_fa,
                    'name_en' => $interaction->interactsWithDrug->name_en,
                ],
                'severity' => $interaction->severity->value,
                'severity_label' => $interaction->severity->label(),
                'warning_message' => $interaction->warning_message_fa,
                'warning_message_fa' => $interaction->warning_message_fa,
                'recommendation' => $isHigh
                    ? 'Co-administration is strongly contraindicated. Consult a cardiologist or clinical pharmacist immediately.'
                    : 'Use with caution and monitor clinical response or separate dosing intervals.',
            ];
        }

        return [
            'has_interactions' => count($formatted) > 0,
            'has_high_risk' => $hasHighRisk,
            'total_warnings' => count($formatted),
            'interactions' => $formatted,
        ];
    }
}
