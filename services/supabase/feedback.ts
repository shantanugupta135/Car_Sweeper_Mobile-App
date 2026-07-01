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
    const { data, error } = await supabase.from('complaints').insert({
      issue_id: input.issueId,
      description: input.description,
      vehicle_id: input.vehicleId
    }).select().single();

    if (error) return { error: { code: 'DB_ERROR', message: error.message } };
    return {
      data: {
        id: data.id,
        issueId: data.issue_id,
        description: data.description,
        vehicleId: data.vehicle_id,
        createdAtIso: data.created_at_iso,
        status: data.status as 'open' | 'resolved'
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
