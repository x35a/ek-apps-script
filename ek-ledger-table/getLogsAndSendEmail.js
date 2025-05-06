function getLogsAndSendEmail(email, subject) {
  let logMessage = Logger.getLog();
  logMessage = commonLib.cleanLogPrefix(logMessage); // Очищення та форматування логів
  commonLib.sendEmail(email, subject, logMessage);
}