<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\ConsultationSlotStatus;
use App\Enums\InsuranceType;
use App\Enums\InteractionSeverity;
use App\Enums\OrderStatus;
use App\Enums\PrescriptionStatus;
use App\Enums\UserRole;
use App\Models\Consultation;
use App\Models\ConsultationSlot;
use App\Models\Drug;
use App\Models\DrugInteraction;
use App\Models\Order;
use App\Models\Prescription;
use App\Models\PrescriptionItem;
use App\Models\Transaction;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // --------------------------------------------------------------------
        // 1. Seed Core Demo Users (Verified for out-of-the-box evaluation)
        // --------------------------------------------------------------------
        $patient = User::updateOrCreate(
            ['email' => 'patient@shafaplus.ir'],
            [
                'name' => 'Alex Morgan (Demo Patient)',
                'role' => UserRole::PATIENT,
                'national_id' => '0012345678',
                'phone_number' => '+14155550192',
                'insurance_type' => InsuranceType::PPO->value,
                'is_verified' => true,
                'verified_at' => now(),
                'password' => Hash::make('password123'),
            ]
        );

        $pharmacist = User::updateOrCreate(
            ['email' => 'pharmacist@shafaplus.ir'],
            [
                'name' => 'Dr. Sarah Mitchell, PharmD',
                'role' => UserRole::PHARMACIST,
                'national_id' => '0087654321',
                'phone_number' => '+14155550144',
                'medical_council_code' => 'RPh-29481',
                'medical_center_name' => 'ShafaPlus Clinical Pharmacy',
                'is_verified' => true,
                'verified_at' => now(),
                'password' => Hash::make('password123'),
            ]
        );

        $admin = User::updateOrCreate(
            ['email' => 'admin@shafaplus.ir'],
            [
                'name' => 'ShafaPlus System Administrator',
                'role' => UserRole::ADMIN,
                'national_id' => '0055555555',
                'phone_number' => '+14155550100',
                'is_verified' => true,
                'verified_at' => now(),
                'password' => Hash::make('password123'),
            ]
        );

        // --------------------------------------------------------------------
        // 2. Seed Realistic OTC & Prescription Drugs (Prices in USD Cents)
        // --------------------------------------------------------------------
        $drugsData = [
            [
                'name_fa' => 'Warfarin Sodium 5mg',
                'name_en' => 'Warfarin Sodium 5mg',
                'generic_name' => 'Warfarin',
                'category' => 'Cardiovascular',
                'description_fa' => 'Oral vitamin K antagonist anticoagulant for venous thromboembolism and stroke prophylaxis.',
                'price' => 2450,
                'stock' => 50,
                'is_otc' => false,
                'dosage_form' => 'Tablet',
            ],
            [
                'name_fa' => 'Aspirin 81mg (Low-Dose Enteric)',
                'name_en' => 'Aspirin 81mg (Low-Dose Enteric)',
                'generic_name' => 'Acetylsalicylic Acid',
                'category' => 'Cardiovascular',
                'description_fa' => 'Antiplatelet agent for secondary prevention of myocardial infarction and ischemic stroke.',
                'price' => 950,
                'stock' => 120,
                'is_otc' => true,
                'dosage_form' => 'Enteric-Coated Tablet',
            ],
            [
                'name_fa' => 'Amoxicillin 500mg',
                'name_en' => 'Amoxicillin 500mg',
                'generic_name' => 'Amoxicillin Trihydrate',
                'category' => 'Antibiotics',
                'description_fa' => 'Broad-spectrum aminopenicillin antibiotic for bacterial upper respiratory and ENT infections.',
                'price' => 1800,
                'stock' => 80,
                'is_otc' => false,
                'dosage_form' => 'Capsule',
            ],
            [
                'name_fa' => 'Cefixime 400mg',
                'name_en' => 'Cefixime 400mg',
                'generic_name' => 'Cefixime',
                'category' => 'Antibiotics',
                'description_fa' => 'Third-generation oral cephalosporin antibiotic for urinary tract and respiratory infections.',
                'price' => 3400,
                'stock' => 45,
                'is_otc' => false,
                'dosage_form' => 'Capsule',
            ],
            [
                'name_fa' => 'Omeprazole 20mg Delayed-Release',
                'name_en' => 'Omeprazole 20mg',
                'generic_name' => 'Omeprazole',
                'category' => 'Gastrointestinal',
                'description_fa' => 'Proton pump inhibitor (PPI) for GERD, heartburn, and duodenal ulcer healing.',
                'price' => 1800,
                'stock' => 150,
                'is_otc' => true,
                'dosage_form' => 'Enteric-Coated Capsule',
            ],
            [
                'name_fa' => 'Pantoprazole 40mg',
                'name_en' => 'Pantoprazole 40mg',
                'generic_name' => 'Pantoprazole Sodium',
                'category' => 'Gastrointestinal',
                'description_fa' => 'Prescription proton pump inhibitor for erosive esophagitis and gastric acid management.',
                'price' => 1950,
                'stock' => 65,
                'is_otc' => false,
                'dosage_form' => 'Delayed-Release Tablet',
            ],
            [
                'name_fa' => 'Vitamin C 1000mg Effervescent',
                'name_en' => 'Vitamin C 1000mg Effervescent',
                'generic_name' => 'Ascorbic Acid',
                'category' => 'Vitamins & Supplements',
                'description_fa' => 'High-potency antioxidant supporting cellular immunity and non-heme iron absorption.',
                'price' => 1425,
                'stock' => 200,
                'is_otc' => true,
                'dosage_form' => 'Effervescent Tablet',
            ],
            [
                'name_fa' => 'Zinc Plus 15mg + B-Complex',
                'name_en' => 'Zinc Plus 15mg + B-Complex',
                'generic_name' => 'Zinc Picolinate + B-Vitamins',
                'category' => 'Vitamins & Supplements',
                'description_fa' => 'Supports skin, hair, nail synthesis, energy metabolism, and immune health.',
                'price' => 2650,
                'stock' => 90,
                'is_otc' => true,
                'dosage_form' => 'Capsule',
            ],
            [
                'name_fa' => 'Metformin HCl 500mg',
                'name_en' => 'Metformin 500mg',
                'generic_name' => 'Metformin Hydrochloride',
                'category' => 'Endocrinology & Diabetes',
                'description_fa' => 'First-line biguanide pharmacotherapy for Type 2 diabetes mellitus glycemic control.',
                'price' => 1500,
                'stock' => 110,
                'is_otc' => false,
                'dosage_form' => 'Tablet',
            ],
            [
                'name_fa' => 'Clopidogrel 75mg (Plavix Generic)',
                'name_en' => 'Clopidogrel 75mg (Plavix)',
                'generic_name' => 'Clopidogrel Bisulfate',
                'category' => 'Cardiovascular',
                'description_fa' => 'P2Y12 platelet inhibitor reducing atherothrombotic events after stent placement.',
                'price' => 2900,
                'stock' => 35,
                'is_otc' => false,
                'dosage_form' => 'Film-Coated Tablet',
            ],
            [
                'name_fa' => 'Ibuprofen 400mg Liqui-Gels',
                'name_en' => 'Ibuprofen 400mg Softgels',
                'generic_name' => 'Ibuprofen',
                'category' => 'Pain & Inflammation',
                'description_fa' => 'Fast-absorbing NSAID analgesic for headaches, inflammatory pain, and fever relief.',
                'price' => 1275,
                'stock' => 180,
                'is_otc' => true,
                'dosage_form' => 'Softgel Capsule',
            ],
            [
                'name_fa' => 'Digoxin 0.25mg',
                'name_en' => 'Digoxin 0.25mg',
                'generic_name' => 'Digoxin',
                'category' => 'Cardiovascular',
                'description_fa' => 'Cardiac glycoside indicated for mild-to-moderate heart failure and atrial fibrillation.',
                'price' => 2100,
                'stock' => 40,
                'is_otc' => false,
                'dosage_form' => 'Tablet',
            ],
            [
                'name_fa' => 'Clarithromycin 500mg',
                'name_en' => 'Clarithromycin 500mg',
                'generic_name' => 'Clarithromycin',
                'category' => 'Antibiotics',
                'description_fa' => 'Macrolide antibiotic indicated for community-acquired pneumonia and H. pylori regimens.',
                'price' => 3800,
                'stock' => 30,
                'is_otc' => false,
                'dosage_form' => 'Film-Coated Tablet',
            ],
            [
                'name_fa' => 'Losartan Potassium 25mg',
                'name_en' => 'Losartan Potassium 25mg',
                'generic_name' => 'Losartan Potassium',
                'category' => 'Cardiovascular',
                'description_fa' => 'Angiotensin II receptor blocker (ARB) for hypertension and diabetic nephropathy.',
                'price' => 1650,
                'stock' => 95,
                'is_otc' => false,
                'dosage_form' => 'Tablet',
            ],
            [
                'name_fa' => 'Atorvastatin Calcium 20mg',
                'name_en' => 'Atorvastatin 20mg',
                'generic_name' => 'Atorvastatin Calcium',
                'category' => 'Lipids & Cholesterol',
                'description_fa' => 'HMG-CoA reductase inhibitor reducing LDL cholesterol and cardiovascular mortality risk.',
                'price' => 2700,
                'stock' => 115,
                'is_otc' => false,
                'dosage_form' => 'Film-Coated Tablet',
            ],
            [
                'name_fa' => 'Ginkgo Biloba Extract 120mg',
                'name_en' => 'Ginkgo Biloba 120mg',
                'generic_name' => 'Ginkgo Biloba Standardized Extract',
                'category' => 'Cognitive & Herbal',
                'description_fa' => 'Standardized botanical extract supporting microcirculation, cognitive clarity, and memory.',
                'price' => 2499,
                'stock' => 60,
                'is_otc' => true,
                'dosage_form' => 'Vegetarian Capsule',
            ],
        ];

        $seededDrugs = [];
        foreach ($drugsData as $index => $item) {
            $seededDrugs[$index + 1] = Drug::updateOrCreate(
                ['name_en' => $item['name_en']],
                $item
            );
        }

        // --------------------------------------------------------------------
        // 3. Seed Medically Accurate Pairwise Drug Interactions
        // --------------------------------------------------------------------
        $warfarin = $seededDrugs[1];
        $aspirin = $seededDrugs[2];
        $clopidogrel = $seededDrugs[10];
        $ibuprofen = $seededDrugs[11];
        $digoxin = $seededDrugs[12];
        $clarithromycin = $seededDrugs[13];
        $omeprazole = $seededDrugs[5];
        $ginkgo = $seededDrugs[16];

        $interactions = [
            [
                'drug_id' => $warfarin->id,
                'interacts_with_drug_id' => $aspirin->id,
                'severity' => InteractionSeverity::HIGH,
                'warning_message_fa' => 'HIGH RISK: Concurrent Warfarin and Aspirin elevates gastrointestinal and intracranial bleeding risk up to 3.5x. Avoid co-administration unless directed with strict INR monitoring.',
            ],
            [
                'drug_id' => $aspirin->id,
                'interacts_with_drug_id' => $warfarin->id,
                'severity' => InteractionSeverity::HIGH,
                'warning_message_fa' => 'HIGH RISK: Aspirin combined with Warfarin markedly increases severe hemorrhage risk.',
            ],
            [
                'drug_id' => $warfarin->id,
                'interacts_with_drug_id' => $clopidogrel->id,
                'severity' => InteractionSeverity::HIGH,
                'warning_message_fa' => 'HIGH RISK: Combined anticoagulant and antiplatelet therapy significantly raises major bleeding complications.',
            ],
            [
                'drug_id' => $clarithromycin->id,
                'interacts_with_drug_id' => $digoxin->id,
                'severity' => InteractionSeverity::HIGH,
                'warning_message_fa' => 'HIGH RISK (TOXICITY): Clarithromycin inhibits P-glycoprotein renal clearance of Digoxin, elevating serum Digoxin into cardiac toxicity range.',
            ],
            [
                'drug_id' => $ibuprofen->id,
                'interacts_with_drug_id' => $aspirin->id,
                'severity' => InteractionSeverity::MODERATE,
                'warning_message_fa' => 'MODERATE RISK: Ibuprofen competitively blocks platelet COX-1 binding, diminishing Aspirin cardioprotection and increasing gastric ulceration risk.',
            ],
            [
                'drug_id' => $clopidogrel->id,
                'interacts_with_drug_id' => $omeprazole->id,
                'severity' => InteractionSeverity::MODERATE,
                'warning_message_fa' => 'MODERATE RISK: Omeprazole inhibits CYP2C19 bioactivation of Clopidogrel, potentially reducing antiplatelet efficacy.',
            ],
            [
                'drug_id' => $warfarin->id,
                'interacts_with_drug_id' => $ibuprofen->id,
                'severity' => InteractionSeverity::HIGH,
                'warning_message_fa' => 'HIGH RISK: NSAIDs like Ibuprofen combined with Warfarin markedly elevate risk of severe gastrointestinal bleeding and elevated INR. Use acetaminophen instead unless cleared by the prescribing physician.',
            ],
            [
                'drug_id' => $warfarin->id,
                'interacts_with_drug_id' => $ginkgo->id,
                'severity' => InteractionSeverity::MODERATE,
                'warning_message_fa' => 'MODERATE RISK: Ginkgo Biloba inhibits platelet-activating factor (PAF) and may unpredictably elevate INR with Warfarin.',
            ],
        ];

        foreach ($interactions as $inter) {
            DrugInteraction::updateOrCreate(
                [
                    'drug_id' => $inter['drug_id'],
                    'interacts_with_drug_id' => $inter['interacts_with_drug_id'],
                ],
                $inter
            );
        }

        // --------------------------------------------------------------------
        // 4. Seed Sample Prescriptions Across All State Machine Stages
        // --------------------------------------------------------------------
        $rxPending = Prescription::updateOrCreate(
            ['tracking_code' => 'RX-2026-PENDING'],
            [
                'patient_id' => $patient->id,
                'national_id' => '0012345678',
                'insurance_type' => InsuranceType::PPO,
                'status' => PrescriptionStatus::PENDING_REVIEW,
                'notes' => 'Please verify PPO formulary coverage prior to fulfillment.',
            ]
        );
        PrescriptionItem::updateOrCreate(
            ['prescription_id' => $rxPending->id, 'drug_id' => $seededDrugs[3]->id],
            ['quantity' => 2, 'instructions' => 'Take 1 capsule every 8 hours with food']
        );
        PrescriptionItem::updateOrCreate(
            ['prescription_id' => $rxPending->id, 'drug_id' => $seededDrugs[5]->id],
            ['quantity' => 1, 'instructions' => 'Take 1 capsule 30 minutes before breakfast']
        );

        $rxAwaiting = Prescription::updateOrCreate(
            ['tracking_code' => 'RX-2026-AWAITING'],
            [
                'patient_id' => $patient->id,
                'national_id' => '0012345678',
                'insurance_type' => InsuranceType::MEDICARE,
                'status' => PrescriptionStatus::AWAITING_PATIENT_APPROVAL,
                'reviewed_by_pharmacist_id' => $pharmacist->id,
                'reviewed_at' => Carbon::now()->subHours(2),
                'notes' => 'Infectious disease outpatient prescription.',
            ]
        );
        PrescriptionItem::updateOrCreate(
            ['prescription_id' => $rxAwaiting->id, 'drug_id' => $seededDrugs[4]->id],
            [
                'quantity' => 1,
                'instructions' => 'Take 1 capsule once daily',
                'is_available' => false,
                'suggested_alternative_drug_id' => $seededDrugs[13]->id,
                'pharmacist_note' => 'Cefixime 400mg is temporarily out of stock; Clarithromycin 500mg is suggested as an equivalent alternative.',
                'patient_accepted_alternative' => null,
            ]
        );
        PrescriptionItem::updateOrCreate(
            ['prescription_id' => $rxAwaiting->id, 'drug_id' => $seededDrugs[7]->id],
            [
                'quantity' => 1,
                'instructions' => 'Dissolve 1 effervescent tablet daily in water',
                'is_available' => true,
                'pharmacist_note' => 'Verified in stock.',
            ]
        );

        $rxApproved = Prescription::updateOrCreate(
            ['tracking_code' => 'RX-2026-APPROVED'],
            [
                'patient_id' => $patient->id,
                'national_id' => '0012345678',
                'insurance_type' => InsuranceType::NONE,
                'status' => PrescriptionStatus::APPROVED_FOR_PAYMENT,
                'reviewed_by_pharmacist_id' => $pharmacist->id,
                'reviewed_at' => Carbon::now()->subHours(1),
            ]
        );
        PrescriptionItem::updateOrCreate(
            ['prescription_id' => $rxApproved->id, 'drug_id' => $seededDrugs[7]->id],
            [
                'quantity' => 2,
                'instructions' => '1 tablet daily',
                'is_available' => true,
                'pharmacist_note' => 'Approved & ready for checkout.',
            ]
        );
        PrescriptionItem::updateOrCreate(
            ['prescription_id' => $rxApproved->id, 'drug_id' => $seededDrugs[8]->id],
            [
                'quantity' => 1,
                'instructions' => '1 capsule daily with meal',
                'is_available' => true,
                'pharmacist_note' => 'Approved & ready for checkout.',
            ]
        );

        $rxPaid = Prescription::updateOrCreate(
            ['tracking_code' => 'RX-2026-PAID'],
            [
                'patient_id' => $patient->id,
                'national_id' => '0012345678',
                'insurance_type' => InsuranceType::AETNA,
                'status' => PrescriptionStatus::PAID_AND_PROCESSING,
                'reviewed_by_pharmacist_id' => $pharmacist->id,
                'reviewed_at' => Carbon::now()->subDays(1),
            ]
        );
        PrescriptionItem::updateOrCreate(
            ['prescription_id' => $rxPaid->id, 'drug_id' => $seededDrugs[5]->id],
            [
                'quantity' => 2,
                'instructions' => '1 capsule every morning before food',
                'is_available' => true,
            ]
        );

        $orderPaid = Order::updateOrCreate(
            ['prescription_id' => $rxPaid->id],
            [
                'order_number' => 'ORD-2026-PAID-001',
                'user_id' => $patient->id,
                'total_amount' => 3600,
                'status' => OrderStatus::PROCESSING,
                'shipping_address' => '742 Market Street, Suite 400, San Francisco, CA 94102',
                'paid_at' => Carbon::now()->subHours(18),
            ]
        );

        Transaction::updateOrCreate(
            ['order_id' => $orderPaid->id],
            [
                'user_id' => $patient->id,
                'amount' => 3600,
                'gateway' => 'Stripe Health Sandbox Gateway',
                'tracking_code' => 'TRX-SAMPLE-998234',
                'status' => 'success',
                'card_pan' => '4242-42**-****-4242',
            ]
        );

        // --------------------------------------------------------------------
        // 5. Seed Conflict-Free Consultation Slots
        // --------------------------------------------------------------------
        $tomorrow = Carbon::tomorrow();

        ConsultationSlot::updateOrCreate(
            ['pharmacist_id' => $pharmacist->id, 'start_time' => $tomorrow->copy()->setTime(10, 0)],
            [
                'end_time' => $tomorrow->copy()->setTime(10, 30),
                'status' => ConsultationSlotStatus::AVAILABLE,
                'locked_by_user_id' => null,
                'locked_until' => null,
            ]
        );

        ConsultationSlot::updateOrCreate(
            ['pharmacist_id' => $pharmacist->id, 'start_time' => $tomorrow->copy()->setTime(11, 0)],
            [
                'end_time' => $tomorrow->copy()->setTime(11, 30),
                'status' => ConsultationSlotStatus::AVAILABLE,
                'locked_by_user_id' => null,
                'locked_until' => null,
            ]
        );

        // Expired Lock (Dynamically resolves as AVAILABLE)
        ConsultationSlot::updateOrCreate(
            ['pharmacist_id' => $pharmacist->id, 'start_time' => $tomorrow->copy()->setTime(14, 0)],
            [
                'end_time' => $tomorrow->copy()->setTime(14, 30),
                'status' => ConsultationSlotStatus::LOCKED,
                'locked_by_user_id' => $admin->id,
                'locked_until' => Carbon::now()->subMinutes(15),
            ]
        );

        // Active Lock (Triggers 409 Conflict if another user tries to hold)
        ConsultationSlot::updateOrCreate(
            ['pharmacist_id' => $pharmacist->id, 'start_time' => $tomorrow->copy()->setTime(15, 0)],
            [
                'end_time' => $tomorrow->copy()->setTime(15, 30),
                'status' => ConsultationSlotStatus::LOCKED,
                'locked_by_user_id' => $admin->id,
                'locked_until' => Carbon::now()->addMinutes(4),
            ]
        );

        $bookedSlot = ConsultationSlot::updateOrCreate(
            ['pharmacist_id' => $pharmacist->id, 'start_time' => $tomorrow->copy()->setTime(16, 0)],
            [
                'end_time' => $tomorrow->copy()->setTime(16, 30),
                'status' => ConsultationSlotStatus::BOOKED,
                'locked_by_user_id' => null,
                'locked_until' => null,
            ]
        );

        Consultation::updateOrCreate(
            ['consultation_slot_id' => $bookedSlot->id],
            [
                'patient_id' => $patient->id,
                'pharmacist_id' => $pharmacist->id,
                'topic' => 'Anticoagulant & Cardiovascular Regimen Review',
                'notes' => 'Patient monitors weekly INR while taking Warfarin and Metformin.',
                'status' => 'scheduled',
            ]
        );
    }
}
