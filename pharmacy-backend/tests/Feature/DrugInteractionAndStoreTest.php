<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\InteractionSeverity;
use App\Models\Drug;
use App\Models\DrugInteraction;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DrugInteractionAndStoreTest extends TestCase
{
    use RefreshDatabase;

    private Drug $warfarin;
    private Drug $aspirin;
    private Drug $vitC;

    protected function setUp(): void
    {
        parent::setUp();

        $this->warfarin = Drug::create([
            'name_fa' => 'Warfarin 5mg',
            'name_en' => 'Warfarin 5mg',
            'generic_name' => 'Warfarin',
            'category' => 'Cardiovascular',
            'price' => 2450,
            'stock' => 50,
            'is_otc' => false,
        ]);

        $this->aspirin = Drug::create([
            'name_fa' => 'Aspirin 81mg',
            'name_en' => 'Aspirin 81mg',
            'generic_name' => 'Aspirin',
            'category' => 'Cardiovascular',
            'price' => 950,
            'stock' => 100,
            'is_otc' => true,
        ]);

        $this->vitC = Drug::create([
            'name_fa' => 'Vitamin C 1000mg',
            'name_en' => 'Vitamin C 1000mg',
            'generic_name' => 'Ascorbic Acid',
            'category' => 'Supplements',
            'price' => 1425,
            'stock' => 100,
            'is_otc' => true,
        ]);

        DrugInteraction::create([
            'drug_id' => $this->warfarin->id,
            'interacts_with_drug_id' => $this->aspirin->id,
            'severity' => InteractionSeverity::HIGH,
            'warning_message_fa' => 'High risk of severe bleeding when combining Warfarin and Aspirin.',
        ]);
    }

    public function test_can_list_and_filter_drugs(): void
    {
        $response = $this->getJson('/api/v1/drugs?category=Cardiovascular');

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonCount(2, 'data');
    }

    public function test_check_interactions_detects_high_risk_pairs(): void
    {
        $response = $this->postJson('/api/v1/cart/check-interactions', [
            'drug_ids' => [$this->warfarin->id, $this->aspirin->id],
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.has_interactions', true)
            ->assertJsonPath('data.has_high_risk', true)
            ->assertJsonPath('data.interactions.0.severity', 'high');

        $this->assertStringContainsString('HIGH-RISK DRUG INTERACTION WARNING', $response->json('message'));
    }

    public function test_check_interactions_returns_clean_when_no_interactions(): void
    {
        $response = $this->postJson('/api/v1/cart/check-interactions', [
            'drug_ids' => [$this->aspirin->id, $this->vitC->id],
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.has_interactions', false)
            ->assertJsonPath('data.has_high_risk', false)
            ->assertJsonCount(0, 'data.interactions');
    }
}
