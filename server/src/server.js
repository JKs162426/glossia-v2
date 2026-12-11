import config from "./config/env.js";
import app from "./app.js";
import { verifyMailer } from "./services/mailer.js";

app.listen(config.port, () => {
  console.log(`Server running on port ${config.port}`);
  // Logs and reports "Email is not working" if SMTP fails; never stops the server.
  verifyMailer();
});
