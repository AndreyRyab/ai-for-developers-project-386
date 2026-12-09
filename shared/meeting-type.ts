import type { MeetingTypeValidationErrors, NewMeetingType } from '../web/src/sdk/types.gen.ts';

export function validateMeetingType(input: NewMeetingType | null | undefined) {
  const { title, description, durationMinutes } = input ?? {};
  const errors: MeetingTypeValidationErrors = {};
  if (typeof title !== 'string' || !title.trim()) errors.title = 'Enter a title.';
  if (typeof description !== 'string' || !description.trim()) errors.description = 'Enter a description.';
  if (typeof durationMinutes !== 'number' || !Number.isInteger(durationMinutes) || durationMinutes <= 0) {
    errors.durationMinutes = 'Enter a positive whole number of minutes.';
  }
  return errors;
}
