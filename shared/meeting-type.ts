import type { MeetingTypeValidationErrors, NewMeetingType } from '../web/src/sdk/types.gen.ts';

export function validateMeetingDetails(input: { title?: unknown; description?: unknown } | null | undefined) {
  const errors: { title?: string; description?: string } = {};
  if (typeof input?.title !== 'string' || !input.title.trim()) errors.title = 'Enter a title.';
  if (typeof input?.description !== 'string' || !input.description.trim()) errors.description = 'Enter a description.';
  return errors;
}

export function validateMeetingType(input: NewMeetingType | null | undefined) {
  const durationMinutes = input?.durationMinutes;
  const errors: MeetingTypeValidationErrors = validateMeetingDetails(input);
  if (typeof durationMinutes !== 'number' || !Number.isInteger(durationMinutes) || durationMinutes <= 0) {
    errors.durationMinutes = 'Enter a positive whole number of minutes.';
  }
  return errors;
}
