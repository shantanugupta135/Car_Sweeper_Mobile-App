import { supabase } from './client';
import type { FeedbackService } from '../contracts';
import type { ComplaintIssue, ComplaintInput, Complaint, RatingSubmission, ApiResult } from '@/types/api';

export const supabaseFeedbackService: FeedbackService = {
  async getComplaintIssues(): Promise<ApiResult<ComplaintIssue[]>> {
    const { data, error } = await supabase.from('complaint_issues').select('*');
    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    return { data: data as ComplaintIssue[] };
  },

  async submitComplaint(input: ComplaintInput): Promise<ApiResult<Complaint>> {
    // Attach the most recent job for this vehicle so the admin portal can show
    // the cleaner and the before/after photos alongside the complaint.
    const { data: recentJob } = await supabase
      .from('cleaning_jobs')
      .select('id')
      .eq('vehicle_id', input.vehicleId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    const { data, error } = await supabase.from('complaints').insert({
      issue_id: input.issueId,
      description: input.description,
      vehicle_id: input.vehicleId,
      job_id: recentJob?.id ?? null
    }).select().single();

    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    return {
      data: {
        id: data.id,
        issueId: data.issue_id,
        description: data.description,
        vehicleId: data.vehicle_id,
        createdAtIso: data.created_at_iso,
        status: data.status
      }
    };
  },

  async submitRating(input: RatingSubmission): Promise<ApiResult<true>> {
    const { error } = await supabase.from('service_records')
      .update({ rating: input.stars })
      .eq('id', input.serviceId);

    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    return { data: true };
  }
};
