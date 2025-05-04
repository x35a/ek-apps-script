function getLogsAndSendEmail(email, subject) {
  let logMessage = Logger.getLog();
  logMessage = common.cleanLogPrefix(logMessage); // Очищення та форматування логів
  common.sendEmail(email, subject, logMessage);
}