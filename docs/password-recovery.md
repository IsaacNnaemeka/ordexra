# Password recovery

From **Log in**, choose **Forgot password?** and enter the email address used to register the business. The confirmation screen gives the same response whether or not a matching account exists. If one email belongs to several businesses, the message contains a separate link for each business with a password.

Links expire after 30 minutes and can be used once. Requesting another email after the three-minute cooldown replaces earlier links. A successful reset signs the owner out of existing sessions. Recovery covers owner accounts that already have passwords.

## Local verification

1. Apply the schema with `npm run db:migrate`.
2. Set `PASSWORD_RESET_ORIGIN` to the frontend origin. Include that exact origin in `FRONTEND_ORIGINS`.
3. Set `PASSWORD_RESET_OUTBOX` to an absolute file path in a private directory outside the repository. Restart the API.
4. Request a link for a synthetic owner account. Read the newest JSON line in the outbox and open the link it contains. Set and confirm a new password, then sign in.

The local outbox contains live links for the test database. Keep it private. The integration tests use a separate in-memory mail sink and PostgreSQL database. Run `npm test` to verify token expiry, one-time use, account isolation, and session revocation.

## Hosted email delivery

Set `PASSWORD_RESET_ORIGIN` to the canonical HTTPS frontend origin. Set `RESEND_API_KEY` on the server and `PASSWORD_RESET_FROM` to an approved address on a verified sending domain. Apply the migration and restart the API. Confirm delivery to an authorized test inbox before making recovery available to customers. [Resend email API](https://resend.com/features/email-api)

Keep the API key server-side. Production rejects `PASSWORD_RESET_OUTBOX`. If delivery has no configuration, requests show an availability error. The API accepts a recovery request before attempting email delivery, so a successful request does not confirm that the email reached the inbox. Monitor delivery failures in the API logs and mail provider dashboard.

The token is sent in the email URL fragment and removed from the address bar when the reset screen opens. PostgreSQL stores its hash. IP and email throttling help protect the form from abuse. [OWASP password recovery guidance](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html)
