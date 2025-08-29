function sendEmail(to, subject, body) {
  MailApp.sendEmail({
    to: to,
    subject: subject,
    body: body
  });
}