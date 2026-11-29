import { z } from 'zod';

export const investigationTriggerSchema = z.enum(['new_fingerprint', 'regression']);

export const investigationConfidenceSchema = z.enum(['high', 'medium', 'low']);

export const investigationStatusSchema = z.enum(['pending', 'running', 'completed', 'failed']);

export const remediationTypeSchema = z.enum(['code_fix', 'operational', 'external', 'transient']);

export type InvestigationTrigger = z.infer<typeof investigationTriggerSchema>;
export type InvestigationConfidence = z.infer<typeof investigationConfidenceSchema>;
export type InvestigationStatus = z.infer<typeof investigationStatusSchema>;
export type RemediationType = z.infer<typeof remediationTypeSchema>;
