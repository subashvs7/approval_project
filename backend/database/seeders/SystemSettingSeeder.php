<?php

namespace Database\Seeders;

use App\Models\SystemSetting;
use Illuminate\Database\Seeder;

class SystemSettingSeeder extends Seeder
{
    public function run(): void
    {
        $settings = [
            // General
            ['key' => 'app_name', 'value' => 'Approval System', 'type' => 'string', 'group' => 'general', 'label' => 'Application Name', 'sort_order' => 1],
            ['key' => 'company_name', 'value' => 'Acme Corporation', 'type' => 'string', 'group' => 'general', 'label' => 'Company Name', 'sort_order' => 2],
            ['key' => 'currency', 'value' => 'USD', 'type' => 'select', 'options' => 'USD,EUR,GBP,INR,AED', 'group' => 'general', 'label' => 'Currency', 'sort_order' => 3],
            ['key' => 'date_format', 'value' => 'Y-m-d', 'type' => 'select', 'options' => 'Y-m-d,d-m-Y,m/d/Y,d/m/Y', 'group' => 'general', 'label' => 'Date Format', 'sort_order' => 4],
            ['key' => 'items_per_page', 'value' => '15', 'type' => 'number', 'group' => 'general', 'label' => 'Default Items Per Page', 'sort_order' => 5],

            // Approval
            ['key' => 'allow_self_approval', 'value' => '0', 'type' => 'boolean', 'group' => 'approval', 'label' => 'Allow Self Approval', 'description' => 'Permit a user to approve their own request', 'sort_order' => 1],
            ['key' => 'default_priority', 'value' => 'medium', 'type' => 'select', 'options' => 'low,medium,high', 'group' => 'approval', 'label' => 'Default Request Priority', 'sort_order' => 2],
            ['key' => 'escalation_days', 'value' => '3', 'type' => 'number', 'group' => 'approval', 'label' => 'Escalation Reminder (days)', 'description' => 'Days before a pending approval is highlighted', 'sort_order' => 3],

            // Notifications
            ['key' => 'inapp_notifications_enabled', 'value' => '1', 'type' => 'boolean', 'group' => 'notifications', 'label' => 'In-App Notifications', 'sort_order' => 1],
            ['key' => 'email_notifications_enabled', 'value' => '1', 'type' => 'boolean', 'group' => 'notifications', 'label' => 'Email Notifications', 'sort_order' => 2],
        ];

        foreach ($settings as $s) {
            SystemSetting::withoutGlobalScopes()->updateOrCreate(
                ['key' => $s['key']],
                $s + ['status' => 1, 'is_deleted' => 0]
            );
        }
    }
}
