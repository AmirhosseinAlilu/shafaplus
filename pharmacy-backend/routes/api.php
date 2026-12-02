<?php

declare(strict_types=1);

use App\Http\Controllers\Api\v1\AdminController;
use App\Http\Controllers\Api\v1\AuthController;
use App\Http\Controllers\Api\v1\CartController;
use App\Http\Controllers\Api\v1\ConsultationController;
use App\Http\Controllers\Api\v1\DrugController;
use App\Http\Controllers\Api\v1\PatientPortalController;
use App\Http\Controllers\Api\v1\PharmacistPortalController;
use App\Http\Controllers\Api\v1\PharmacistPrescriptionController;
use App\Http\Controllers\Api\v1\PrescriptionController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->middleware('throttle:api')->group(function () {

    // ------------------------------------------------------------------------
    // Public & Hardened Auth Endpoints
    // ------------------------------------------------------------------------
    Route::prefix('auth')->group(function () {
        Route::get('/demo-switch/{role}', [AuthController::class, 'demoSwitch'])
            ->middleware('throttle:demo-switch')
            ->name('auth.demo-switch');

        Route::post('/login', [AuthController::class, 'login'])
            ->middleware('throttle:auth-login')
            ->name('auth.login');

        Route::post('/register', [AuthController::class, 'register'])
            ->middleware('throttle:auth-login')
            ->name('auth.register');

        Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])
            ->middleware('throttle:auth-login')
            ->name('auth.forgot-password');

        Route::post('/reset-password', [AuthController::class, 'resetPassword'])
            ->middleware('throttle:auth-login')
            ->name('auth.reset-password');

        Route::middleware('auth:sanctum')->group(function () {
            Route::get('/me', [AuthController::class, 'me'])->name('auth.me');
            Route::post('/logout', [AuthController::class, 'logout'])->name('auth.logout');
            Route::post('/logout-all', [AuthController::class, 'logoutAll'])->name('auth.logout-all');
        });
    });

    // ------------------------------------------------------------------------
    // Module C: Smart OTC Store & Drug Interactions
    // ------------------------------------------------------------------------
    Route::get('/drugs', [DrugController::class, 'index'])->name('drugs.index');
    Route::get('/drugs/categories', [DrugController::class, 'categories'])->name('drugs.categories');
    Route::get('/drugs/{drug}', [DrugController::class, 'show'])->name('drugs.show');
    Route::post('/cart/check-interactions', [CartController::class, 'checkInteractions'])
        ->middleware('throttle:interactions')
        ->name('cart.check-interactions');

    // ------------------------------------------------------------------------
    // Module B: Consultation Slots (Public list)
    // ------------------------------------------------------------------------
    Route::get('/consultations/slots', [ConsultationController::class, 'slots'])->name('consultations.slots');

    // ------------------------------------------------------------------------
    // Protected Routes (auth:sanctum)
    // ------------------------------------------------------------------------
    Route::middleware('auth:sanctum')->group(function () {

        // Module A: Multi-Step Prescription Workflow (Patient) & Private File Access
        Route::get('/prescriptions', [PrescriptionController::class, 'index'])->name('prescriptions.index');
        Route::post('/prescriptions', [PrescriptionController::class, 'store'])->name('prescriptions.store');
        Route::post('/prescriptions/upload-image', [PrescriptionController::class, 'uploadImage'])
            ->middleware('throttle:10,1')
            ->name('prescriptions.upload-image');
        Route::get('/prescriptions/files/{ownerId}/{filename}', [PrescriptionController::class, 'downloadFile'])
            ->whereNumber('ownerId')
            ->name('prescriptions.files.show');
        Route::get('/prescriptions/{prescription}', [PrescriptionController::class, 'show'])->name('prescriptions.show');
        Route::post('/prescriptions/{prescription}/resolve-alternatives', [PrescriptionController::class, 'resolveAlternatives'])->name('prescriptions.resolve-alternatives');
        Route::post('/prescriptions/{prescription}/checkout', [PrescriptionController::class, 'checkout'])
            ->middleware('throttle:checkout')
            ->name('prescriptions.checkout');

        // Dedicated Patient Portal
        Route::middleware('role:patient,admin')->prefix('patient')->group(function () {
            Route::get('/dashboard', [PatientPortalController::class, 'dashboard'])->name('patient.dashboard');
        });

        // Dedicated Pharmacist / Doctor Portal (Role + Verification Protected)
        Route::middleware('role:pharmacist,admin')->prefix('pharmacist')->group(function () {
            Route::get('/dashboard', [PharmacistPortalController::class, 'dashboard'])->name('pharmacist.dashboard');
            Route::get('/prescriptions', [PharmacistPrescriptionController::class, 'index'])->name('pharmacist.prescriptions.index');
            Route::post('/prescriptions/{prescription}/review', [PharmacistPrescriptionController::class, 'review'])->name('pharmacist.prescriptions.review');
        });

        // Dedicated Admin Management Portal (Pharmacist Verification & Backups)
        Route::middleware('role:admin')->prefix('admin')->group(function () {
            Route::get('/pharmacists/pending', [AdminController::class, 'pendingPharmacists'])->name('admin.pharmacists.pending');
            Route::post('/pharmacists/{pharmacist}/verify', [AdminController::class, 'verifyPharmacist'])->name('admin.pharmacists.verify');
            Route::post('/pharmacists/{pharmacist}/reject', [AdminController::class, 'rejectPharmacist'])->name('admin.pharmacists.reject');
            Route::get('/backups', [AdminController::class, 'listBackups'])->name('admin.backups.index');
            Route::post('/backups/run', [AdminController::class, 'createBackup'])->name('admin.backups.run');
        });

        // Module B: Conflict-Free Consultation Hold & Confirm
        Route::post('/consultations/slots/{id}/hold', [ConsultationController::class, 'hold'])
            ->middleware('throttle:slot-hold')
            ->name('consultations.hold');
        Route::post('/consultations/slots/{id}/confirm', [ConsultationController::class, 'confirm'])->name('consultations.confirm');
        Route::get('/consultations/my', [ConsultationController::class, 'myConsultations'])->name('consultations.my');
    });
});
