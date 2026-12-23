import { apiMessage } from "../config/messages.js";

// Express 5 forwards rejected promises here, so controllers don't need try/catch.
export const notFound = (req, res) => {
  res.status(404).json(apiMessage("route_not_found"));
};

// Express recognizes an error handler by its 4 parameters, so `_next` stays.
export const errorHandler = (err, req, res, _next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json(apiMessage("invalid_json"));
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json(apiMessage("body_too_large"));
  }

  console.error(err);
  // Never leak internal error details (SQL, stack traces) to the client.
  // Errors meant for the learner (expose) carry their message code
  // (`apiCode`); other exposed errors keep their text, without a code.
  let body = apiMessage("server_error");
  if (err.expose) body = err.apiCode ? apiMessage(err.apiCode) : { message: err.message };
  res.status(err.status || 500).json(body);
};
