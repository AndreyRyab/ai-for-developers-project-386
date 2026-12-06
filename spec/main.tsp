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
