import { assertCanStartAiWork } from './lib/assert-can-start-ai-work';
import { canPersistMetrics } from './lib/can-persist-metrics';
import { claimStorageOverageInvoice } from './lib/claim-storage-overage-invoice';
import { completeStorageOverageInvoice } from './lib/complete-storage-overage-invoice';
import { findOrganizationForStripeCustomer } from './lib/find-organization-for-stripe-customer';
import { fulfillTopup } from './lib/fulfill-topup';
import { getEntitledBillingPeriod } from './lib/get-entitled-billing-period';
import { getOrganizationBillingPlan } from './lib/get-organization-billing-plan';
import { getOrganizationUsage } from './lib/get-organization-usage';
import {
	incrementRecordingPeriodUsage,
	releaseRecordingPeriodUsage,
} from './lib/increment-recording-period-usage';
import { listUnbilledStorageOveragePeriods } from './lib/list-unbilled-storage-overage-periods';
import { loadMetricsRetentionBuckets } from './lib/load-metrics-retention-buckets';
import { loadStorageSamplePeriodEndingAt } from './lib/load-storage-sample-period-ending-at';
import { loadStorageSamplePeriodStartingAt } from './lib/load-storage-sample-period-starting-at';
import { recordSandboxWindow } from './lib/record-sandbox-window';
import { recordStorageOverageStripeInvoice } from './lib/record-storage-overage-stripe-invoice';
import { recordStorageOverageStripeInvoiceItem } from './lib/record-storage-overage-stripe-invoice-item';
import { recordingQuotaRemaining } from './lib/recording-quota-remaining';
import { recountOrganizationMetricsStorage } from './lib/recount-organization-metrics-storage';
import { sampleMetricsStorage } from './lib/sample-metrics-storage';
import { setMetricsStorageSpendLimit } from './lib/set-metrics-storage-spend-limit';
import { storageOverageInvoiceAmountCents } from './lib/storage-overage-invoice-amount-cents';
import { subtractMetricsStorageBytes } from './lib/subtract-metrics-storage-bytes';

export class OrganizationUsage {
	static assertCanStartAiWork = assertCanStartAiWork;
	static canPersistMetrics = canPersistMetrics;
	static claimStorageOverageInvoice = claimStorageOverageInvoice;
	static completeStorageOverageInvoice = completeStorageOverageInvoice;
	static findOrganizationForStripeCustomer = findOrganizationForStripeCustomer;
	static fulfillTopup = fulfillTopup;
	static getEntitledBillingPeriod = getEntitledBillingPeriod;
	static getOrganizationBillingPlan = getOrganizationBillingPlan;
	static getOrganizationUsage = getOrganizationUsage;
	static incrementRecordingPeriodUsage = incrementRecordingPeriodUsage;
	static listUnbilledStorageOveragePeriods = listUnbilledStorageOveragePeriods;
	static loadMetricsRetentionBuckets = loadMetricsRetentionBuckets;
	static loadStorageSamplePeriodEndingAt = loadStorageSamplePeriodEndingAt;
	static loadStorageSamplePeriodStartingAt = loadStorageSamplePeriodStartingAt;
	static recordSandboxWindow = recordSandboxWindow;
	static recordStorageOverageStripeInvoice = recordStorageOverageStripeInvoice;
	static recordStorageOverageStripeInvoiceItem = recordStorageOverageStripeInvoiceItem;
	static recountOrganizationMetricsStorage = recountOrganizationMetricsStorage;
	static recordingQuotaRemaining = recordingQuotaRemaining;
	static releaseRecordingPeriodUsage = releaseRecordingPeriodUsage;
	static sampleMetricsStorage = sampleMetricsStorage;
	static setMetricsStorageSpendLimit = setMetricsStorageSpendLimit;
	static storageOverageInvoiceAmountCents = storageOverageInvoiceAmountCents;
	static subtractMetricsStorageBytes = subtractMetricsStorageBytes;
}
