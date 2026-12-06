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

/** The title and description supplied by the person scheduling a meeting. */
alias MeetingDetails = {
  /** Display title. */
  @minLength(1)
  @pattern("\\S")
  @example("Design review")
  title: string;

  /** Description of the meeting. */
  @minLength(1)
  @pattern("\\S")
  @example("Review the next release.")
  description: string;
};

/** The details needed to offer a meeting type. */
model NewMeetingType {
  ...MeetingDetails;

  /** Length of the meeting in whole minutes. */
  @minValue(1) @example(20) durationMinutes: safeint;
}

/** A meeting type offered by the calendar owner. */
model MeetingType {
  ...NewMeetingType;

  /** Unique identifier of the meeting type. */
  @example("short") id: string;
}

/** A candidate start for the selected meeting type. */
model StartTime {
  /** UTC start of the meeting. */
  @example(utcDateTime.fromISO("2026-12-07T09:00:00Z")) start: utcDateTime;

  /** Whether a scheduled meeting occupies any part of this time. */
  @example(false) occupied: boolean;
}

/** Start times within a single UTC working day. */
model WorkingDay {
  /** Calendar date in UTC. */
  @example(plainDate.fromISO("2026-12-07")) date: plainDate;

  /** Start times in chronological order. */
  times: StartTime[];
}

/** A request to schedule a meeting at an offered start time. */
model BookingRequest {
  ...MeetingDetails;

  /** The selected meeting type. */
  @example("short") meetingTypeId: string;

  /** The selected start time in UTC. */
  @example(utcDateTime.fromISO("2026-12-07T09:00:00Z")) start: utcDateTime;
}

/** Explanation of an unsuccessful request. */
model Problem {
  @example("Meeting type not found.") message: string;
}

/** Lists meeting types in the order they were added. */
@tag("Booking")
@route("/meeting-types")
@get
op listMeetingTypes(): MeetingType[];

/** Creates a meeting type and makes it available for booking. */
@tag("Booking")
@route("/meeting-types")
@post
op createMeetingType(
  /** Title, description, and duration of the new meeting type. */
  @body input: NewMeetingType,
): (CreatedResponse & Body<MeetingType>) | (BadRequestResponse & Body<Problem>);

/** Lists working dates and start times for the next fourteen calendar days. */
@opExample(#{
  parameters: #{ id: "short" },
  returnType: #[
    #{
      date: plainDate.fromISO("2026-12-07"),
      times: #[
        #{ start: utcDateTime.fromISO("2026-12-07T09:00:00Z"), occupied: false }
      ],
    }
  ],
})
@tag("Booking")
@route("/meeting-types/{id}/availability")
@get
op getAvailability(
  /** Identifier of the selected meeting type. */
  @path id: string,
): WorkingDay[] | (NotFoundResponse & Body<Problem>);

/** Confirms a booking if the selected start is still available. */
@tag("Booking")
@route("/bookings")
@post
op bookMeeting(
  /** Details of the meeting and its chosen start time. */
  @body input: BookingRequest,
):
  | NoContentResponse
  | (BadRequestResponse & Body<Problem>)
  | (NotFoundResponse & Body<Problem>)
  | (ConflictResponse & Body<Problem>);
