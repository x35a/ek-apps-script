function getIndex(numeber) {
  return numeber - 1;
}

function noSheetUpdatesMessage(sheetName) {
  return `NO UPDATES REQUIRED IN '${sheetName}' TABLE`;
}

function getTodayFormattedString() {
  // Formate Date
  const today = new Date();
  const spreadsheetTimeZone =
    SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
  const todayFormattedString = Utilities.formatDate(
    today,
    spreadsheetTimeZone,
    "dd/MM/yyyy"
  );
  return todayFormattedString;
}

function getLogsAndSendEmailIfErrors(email, scriptName) {
  let logMessage = Logger.getLog();

  // Перевіряємо чи є в логах "warning" або "error" (без врахування регістру)
  const hasErrorsOrWarnings = /warning|error/i.test(logMessage);

  if (!hasErrorsOrWarnings) return;

  logMessage = commonLib.cleanLogPrefix(logMessage); // Очищення та форматування логів

  const subject = `⚠️ ${scriptName} has WARNING or ERROR`;

  commonLib.sendEmail(email, subject, logMessage);
}

function findTTNNumber12345(description) {
  const carrier = { np: false, rz: false };

  const npTTN = npFindTTNNumber12345(description);
  if (npTTN) {
    return {
      TTNNumber: npTTN,
      fetchTTNData: npFetchTTNData12345,
      carrierIs: { ...carrier, np: true },
    };
  }

  const rzTTN = rzFindTTNNumber12345(description);
  if (rzTTN) {
    return {
      TTNNumber: rzTTN,
      fetchTTNData: rzFetchTTNData12345,
      carrierIs: { ...carrier, rz: true },
    };
  }

  return { TTNNumber: null, fetchTTNData: null, carrierIs: null };
}

function logRowNumber(rowNumber) {
  Logger.log(`ROW ${rowNumber}`);
}

function logTTNInfo(
  TTNStatusName,
  TTNNumber,
  TTNStatusCode,
  cardValue,
  rowNumber
) {
  Logger.log(
    `${TTNStatusName} -- TTN: ${TTNNumber} -- TTN Status Code: ${TTNStatusCode} -- Card: ${cardValue} -- Row: ${rowNumber}`
  );
}

function logOrderUpdates(orderCompleteStatus, todayFormattedString, rowNumber) {
  Logger.log(
    `UPDATE TABLE -- Col "status": "${orderCompleteStatus}" -- Col "status updated date": "${todayFormattedString}" -- Row ${rowNumber}`
  );
}

function descriptionIsOk(description, rowNumber) {
  if (!description || typeof description !== "string") {
    Logger.log(
      `[WARNING] Cell description is empty or not a string. Cell description: "${description}" Row: ${rowNumber}`
    );
    return false;
  }
  return true;
}

function TTNNumberIsOk(TTNNumber, description, rowNumber) {
  if (!TTNNumber) {
    Logger.log(
      `[WARNING] TTN number is not found. Cell description: "${description}" Row: ${rowNumber}`
    );
    return false;
  }
  return true;
}

function fetchTTNDataIsOk(fetchTTNData, rowNumber) {
  if (!fetchTTNData) {
    Logger.log(
      `[WARNING] TTN FETCH function is null. Fetch function: ${fetchTTNData} Row: ${rowNumber}`
    );
    return false;
  }
  return true;
}

function tryFetchTTNData(TTNNumber, fetchTTNData, loopTimeout, rowNumber) {
  let TTNData;

  try {
    TTNData = fetchTTNData(TTNNumber);
    if (loopTimeout > 0) Utilities.sleep(loopTimeout);
  } catch (error) {
    Logger.log(
      `[ERROR] TTN fetch has faild. ${error} TTN: ${TTNNumber} Row: ${rowNumber}`
    );
    if (loopTimeout > 0) Utilities.sleep(loopTimeout);
    return false;
  }

  if (!TTNData) {
    Logger.log(
      `[WARNING] TTN data is null. Probably one of the Fetch functions have failed. TTN: ${TTNNumber} Row: ${rowNumber}`
    );
    return false;
  }

  return TTNData;
}

function countDaysSinceTTNDeliveryDate12345(deliveryDateStr) {
  // Видаляємо час з рядка, залишаємо тільки дату
  const datePart = deliveryDateStr.split(" ")[0];

  // Парсимо дату
  const deliveryDate = new Date(datePart);

  // Отримуємо поточну дату
  const currentDate = new Date();

  // diffTime must be set manualy if deliveryDate > currentDate. this is for rz cause rz delivery date is a future date when the order is in transit.
  let diffTime;
  if (deliveryDate > currentDate) diffTime = 0;
  else diffTime = Math.abs(currentDate - deliveryDate);

  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  return diffDays;
}

function orderIsReceived(TTNStatusCode) {
  return (
    npTTNIsReceived12345(TTNStatusCode) || rzTTNIsReceived12345(TTNStatusCode)
  );
}

function probablyOrderIsNotShipped(
  TTNStatusCode,
  rzTTNDepartureDate,
  TTNStatusName,
  TTNNumber,
  rowNumber,
  carrierIs
) {
  // Logger.log(
  //   `TTNStatusCode: ${TTNStatusCode} rzTTNDepartureDate ${rzTTNDepartureDate} TTN: ${TTNNumber} Row: ${rowNumber}`
  // );
  // console.log(carrierIs);

  const logText = `[WARNING] Order table status is 'shipped' but TTN status is different. ${TTNStatusName} TTN Status Code: ${TTNStatusCode} TTN: ${TTNNumber} Row: ${rowNumber}`;

  if (carrierIs.np && npTTNStatusIsCreatedOrDeletedOrUndefined(TTNStatusCode)) {
    Logger.log(logText);
    return true;
  }
  if (carrierIs.rz && !rzTTNIsShipped12345(rzTTNDepartureDate)) {
    Logger.log(logText);
    return true;
  }
  return false;
}
