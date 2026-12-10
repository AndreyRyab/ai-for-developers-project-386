import "@typespec/http";

using TypeSpec.Http;

/** Provides the HTTP endpoints used by the Call Calendar web app. */
@service(#{ title: "Call Calendar API" })
@server("/", "Current origin")
@route("/api")
namespace CallCalendar;

/** Result of the API startup health check. */
@example(#{ status: "ok" })
model Health {
  @example("ok")
  status: "ok";
}

/** Reports whether the API is ready to answer HTTP requests. */
@tag("Health")
@opExample(#{ returnType: #{ status: "ok" } })
@route("/health")
@get
op getHealth(): Health;

/** An IANA time zone identifier. */
@example("Europe/Belgrade")
scalar TimeZone extends string;

/** The time zone reported by the calendar owner's device on this visit. */
model CalendarInitialization {
  deviceTimeZone: TimeZone;
}

/** The calendar uses this zone for dates, meeting times, and Monday–Friday 09:00–18:00 working hours. */
model Calendar {
  baseTimeZone: TimeZone;
}

/** Explains why a calendar request failed. */
model CalendarError {
  @example("Unknown device time zone.")
  message: string;
}

/** On the first owner visit, store the device time zone unless the deployment configured one. Every visit returns the original base time zone. */
@tag("Calendar")
@route("/calendar")
@put
op initializeCalendar(
  /** The device time zone observed on this owner visit. */
  @body input: CalendarInitialization,
):
  Calendar | (BadRequestResponse & Body<CalendarError>);

/** The details the calendar owner supplies when creating a meeting type. */
model NewMeetingType {
  @pattern("\\S")
  @example("Portfolio review")
  title: string;

  @pattern("\\S")
  @example("Review a design portfolio")
  description: string;

  /** Length of the meeting in whole minutes. */
  @minValue(1)
  @example(20)
  durationMinutes: integer;
}

/** A meeting type offered by the calendar owner. */
model MeetingType {
  @example("portfolio-review")
  id: string;
  ...NewMeetingType;
}

/** A message for each invalid field in the submitted meeting type. */
model MeetingTypeValidationErrors {
  @example("Enter a title.")
  title?: string;

  @example("Enter a description.")
  description?: string;

  @example("Enter a positive whole number of minutes.")
  durationMinutes?: string;
}

/** Lists all meeting types, initially Short session (15 minutes) and Long session (30 minutes). */
@tag("Meeting types")
@route("/meeting-types")
@get
op listMeetingTypes(): MeetingType[];

/** Saves a meeting type and returns it for immediate display in the owner's list. */
@tag("Meeting types")
@route("/meeting-types")
@post
op createMeetingType(
  /** The title, description, and duration entered by the calendar owner. */
  @body input: NewMeetingType,
):
  (CreatedResponse & Body<MeetingType>) | (BadRequestResponse & Body<MeetingTypeValidationErrors>);

/** A scheduled meeting on the calendar owner's upcoming meetings list. */
model UpcomingMeeting {
  /** Title entered by the visitor when booking. */
  @example("Design review")
  title: string;

  @example(utcDateTime.fromISO("2026-12-07T09:00:00Z"))
  start: utcDateTime;

  @example(utcDateTime.fromISO("2026-12-07T09:15:00Z"))
  end: utcDateTime;
}

/** One date in the calendar's base time zone, including weekends and dates with no meetings. */
model ScheduleDay {
  @example(plainDate.fromISO("2026-12-07"))
  date: plainDate;

  /** Meetings starting on this date, soonest first. A meeting leaves the list at its start instant. */
  @example(#[])
  meetings: UpcomingMeeting[];
}

/** Fourteen consecutive local dates in chronological order. */
@minItems(14)
@maxItems(14)
model UpcomingSchedule is Array<ScheduleDay>;

/** Lists upcoming meetings for today and the following 13 dates in the base time zone. Returns 409 until the deployment or the owner's first visit establishes that zone. */
@tag("Calendar")
@route("/upcoming-meetings")
@get
op listUpcomingMeetings(): UpcomingSchedule | (ConflictResponse & Body<CalendarError>);

/** An interval in the calendar, including its start and excluding its end. */
model TimeInterval {
  @example(utcDateTime.fromISO("2026-12-07T09:00:00Z"))
  start: utcDateTime;

  @example(utcDateTime.fromISO("2026-12-07T09:15:00Z"))
  end: utcDateTime;
}

/** One local date with at least one slot or occupied interval. */
model AvailabilityDay {
  @example(plainDate.fromISO("2026-12-07"))
  date: plainDate;

  /** Current or future quarter-hour starts whose full meeting duration fits within working hours and is free. */
  @example(#[#{ start: utcDateTime.fromISO("2026-12-07T09:00:00Z"), end: utcDateTime.fromISO("2026-12-07T09:15:00Z") }])
  slots: TimeInterval[];

  /** Ongoing and upcoming bookings of any meeting type. Only their time ranges are public. */
  @example(#[])
  occupied: TimeInterval[];
}

/** Visitor availability for today and the following 13 dates in the calendar's base time zone. */
model VisitorAvailability {
  baseTimeZone: TimeZone;

  /** Qualifying dates in chronological order. An empty list means the window has no slots or occupied intervals. */
  @example(#[])
  @maxItems(14)
  days: AvailabilityDay[];
}

/** Lists slots for the selected meeting type and occupied intervals. Returns 409 until the deployment or the owner's first visit establishes the base time zone. Reading availability creates no hold. */
@tag("Bookings")
@route("/availability")
@get
op getAvailability(
  /** The identifier returned by listMeetingTypes for the selected meeting type. */
  @example("short-session")
  @query meetingTypeId: string,
):
  VisitorAvailability | (NotFoundResponse & Body<CalendarError>) | (ConflictResponse & Body<CalendarError>);

/** A visitor's request to reserve a slot. The meeting type determines its duration. */
model NewBooking {
  @example("short-session")
  meetingTypeId: string;

  @example(utcDateTime.fromISO("2026-12-07T09:00:00Z"))
  start: utcDateTime;

  @pattern("\\S")
  @example("Design review")
  title: string;

  @pattern("\\S")
  @example("Review the proposed layout.")
  description: string;
}

/** The reserved time range and the zone in which the visitor sees the confirmation. */
model BookingConfirmation {
  ...TimeInterval;
  baseTimeZone: TimeZone;
}

/** The calendar state that prevented confirmation. */
model BookingConflict {
  @example("overlapping-booking")
  code: "calendar-not-ready" | "start-in-past" | "overlapping-booking";
}

/** Confirms a booking atomically after rechecking the booking window, quarter-hour start, working hours, and full interval. The first confirmation wins an overlap. Adjacent intervals are allowed. */
@tag("Bookings")
@route("/bookings")
@post
op confirmBooking(
  /** The selected meeting type and start, with the visitor's private booking details. */
  @body input: NewBooking,
):
  (CreatedResponse & Body<BookingConfirmation>) | (BadRequestResponse & Body<CalendarError>)
  | (NotFoundResponse & Body<CalendarError>) | (ConflictResponse & Body<BookingConflict>);
