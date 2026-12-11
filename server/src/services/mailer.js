import fs from "node:fs/promises";
import nodemailer from "nodemailer";
import config from "../config/env.js";
import { redact, reportError } from "./errorReporter.js";

// Without an SMTP provider (development and tests), emails land here instead:
// the integration tests read this array, the e2e tests read outboxFile.
export const outbox = [];

// `transport`: nodemailer's, or null for the outbox. `report` and `log` are
// errorReporter's and console.error, unless a test passes its own.
export const createMailer = ({
  transport,
  outboxFile,
  from,
  report,
  log = (...args) => console.error(...args),
  quiet,
}) => {
  const deliver = async (message) => {
    if (transport) return transport.sendMail(message);
    outbox.push(message);
    if (outboxFile) await fs.appendFile(outboxFile, `${JSON.stringify(message)}\n`);
    // In development the link is right there in the terminal.
    if (!quiet) console.log(`[mail] to ${message.to}: ${message.subject}\n${message.text}`);
  };

  // `type` says which email it is (emails.js), for the report: a failure is
  // logged and reported once, with the type and the error, never the
  // address or the link. It still throws, for the caller to handle.
  const sendMail = async ({ type = "other", to, subject, text, html }) => {
    try {
      await deliver({ from, to, subject, text, html });
    } catch (err) {
      log(`Email failed to send (${type}): ${redact(err.message)}`);
      await report("Email failed to send", {
        error: err,
        tags: { email_type: type },
        fingerprint: ["email-failed", type],
      });
      err.reported = true;
      throw err;
    }
  };

  // At startup: checks the SMTP login and connection, so a broken setup
  // shows up the moment the server starts instead of at the first email.
  // The server keeps running either way.
  const verifyMailer = async () => {
    if (!transport) return true;
    try {
      await transport.verify();
      return true;
    } catch (err) {
      log(`Email is not working: ${redact(err.message)}`);
      await report("Email is not working", {
        error: err,
        tags: { email_type: "startup_check" },
        fingerprint: ["email-startup-check"],
      });
      return false;
    }
  };

  return { sendMail, verifyMailer };
};

export const { sendMail, verifyMailer } = createMailer({
  transport: config.mail.smtp ? nodemailer.createTransport(config.mail.smtp) : null,
  outboxFile: config.mail.outboxFile,
  from: config.mail.from,
  report: reportError,
  quiet: config.isTest,
});
