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
  const npTTN = npFindTTNNumber12345(description);
  if (npTTN) {
    return {
      TTNNumber: npTTN,
      fetchTTNData: npFetchTTNData12345,
    };
  }

  const rzTTN = rzFindTTNNumber12345(description);
  if (rzTTN) {
    return {
      TTNNumber: rzTTN,
      fetchTTNData: rzFetchTTNData12345,
    };
  }

  return { TTNNumber: null, fetchTTNData: null };
}

function paymentAmountIsOk12345(
  rowNumber,
  ttnAmount,
  sheetPriceValue,
  cardValue
) {
  // on prepay
  if (
    !ttnAmount &&
    (cardValue.toLowerCase().includes("wfp") ||
      cardValue.toLowerCase().includes("prepay") ||
      cardValue.toLowerCase().includes("промоплата"))
  ) {
    return true;
  }

  // if afterpayment is set but it's prepay
  if (
    ttnAmount &&
    (cardValue.toLowerCase().includes("wfp") ||
      cardValue.toLowerCase().includes("prepay") ||
      cardValue.toLowerCase().includes("промоплата"))
  ) {
    Logger.log(
      `[WARNING] В таблиці пріпей, але в ттн стоїть післяплата. Якщо пріпей був - прибери післяплату в ттн. TTN Amount: ${ttnAmount} Sheet Price Value: ${sheetPriceValue} Row: ${rowNumber}`
    );
    return false;
  }

  // Зберігаємо оригінальні значення для логування
  const originalAmount = ttnAmount;
  const originalPriceValue = sheetPriceValue;

  // Прибираємо лише пробіли
  let str = (ttnAmount || "").toString().replace(/\s/g, "");
  let priceStr = (sheetPriceValue || "").toString().replace(/\s/g, "");

  // Перевірка на збіг значень (без пробілів)
  if (str !== priceStr) {
    Logger.log(
      `[WARNING] Можлива помилка в сумі оплати: значення не збігаються TTN Amount: ${originalAmount} Sheet Price Value: ${originalPriceValue} Row: ${rowNumber}`
    );
    return false;
  }

  // Для перевірки кількості цифр — витягуємо лише цифри з amount (без пробілів)
  let digits = str.replace(/\D/g, "");

  if (digits.length === 0) {
    Logger.log(
      `[WARNING] Можлива помилка в сумі оплати: сума порожня або не містить цифр TTN Amount: ${originalAmount} Sheet Price Value: ${originalPriceValue} Row: ${rowNumber}`
    );
    return false;
  }

  if (digits.length > 4) {
    return true;
  }

  if (digits.length < 4) {
    Logger.log(
      `[WARNING] Можлива помилка в сумі оплати TTN Amount: ${originalAmount} Sheet Price Value: ${originalPriceValue} Row: ${rowNumber}`
    );
    return false;
  }

  // digits.length === 4
  if (parseInt(digits[0], 10) < 3) {
    Logger.log(
      `[WARNING] Можлива помилка в сумі оплати TTN Amount: ${originalAmount} Sheet Price Value: ${originalPriceValue} Row: ${rowNumber}`
    );
    return false;
  }

  return true;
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

// TODO logOrderWrongShippedStatus
function logOrderWrongStatus(
  TTNStatusName,
  TTNStatusCode,
  TTNNumber,
  rowNumber
) {
  Logger.log(
    `[WARNING] Order status is 'shipped' (in table) but TTN status is different. ${TTNStatusName} TTN Status Code: ${TTNStatusCode} TTN: ${TTNNumber} Row: ${rowNumber}`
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

function card7423LastTransactionStatusIsOk12345(
  rowNumber,
  LastTransactionStatusGM,
  LastCreatedOnTheBasisDocumentType
) {
  if (
    LastTransactionStatusGM === "Видача" &&
    LastCreatedOnTheBasisDocumentType === "RedeliveryGM"
  )
    return true;
  else {
    Logger.log(
      `[WARNING] Перевір надходження грошового переказу. 
      LastTransactionStatusGM: ${LastTransactionStatusGM || "статус відсутній"} 
      LastCreatedOnTheBasisDocumentType: ${
        LastCreatedOnTheBasisDocumentType || "статус відсутній"
      } Row: ${rowNumber}`
    );
    return false;
  }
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

// BUG npTTNIsShipped12345 returns false if order is received
function orderIsShipped(TTNStatusCode, rzTTNDepartureDate) {
  return (
    npTTNIsShipped12345(TTNStatusCode) ||
    rzTTNIsShipped12345(rzTTNDepartureDate)
  );
}

function orderIsReceived(TTNStatusCode) {
  return (
    npTTNIsReceived12345(TTNStatusCode) || rzTTNIsReceived12345(TTNStatusCode)
  );
}

function orderHasDeliveryDate(TTNActualDeliveryDate) {
  return !!TTNActualDeliveryDate;
}

function orderIsNotShipped(
  TTNStatusCode,
  rzTTNDepartureDate,
  TTNStatusName,
  TTNNumber,
  rowNumber
) {
  const isShipped = orderIsShipped(TTNStatusCode, rzTTNDepartureDate); // TODO replace to? npTTNIsShipped12345(TTNStatusCode) || rzTTNIsShipped12345(rzTTNDepartureDate)

  if (isShipped) return false;

  logOrderWrongStatus(TTNStatusName, TTNStatusCode, TTNNumber, rowNumber);
  return true;
}

function probablyOrderIsNotShipped(
  TTNStatusCode,
  rzTTNDepartureDate,
  TTNStatusName,
  TTNNumber,
  rowNumber
) {
  if (
    npTTNStatusIsCreatedOrDeletedOrUndefined(TTNStatusCode) &&
    !rzTTNIsShipped12345(rzTTNDepartureDate)
  ) {
    Logger.log(
      `[WARNING] Order table status is 'shipped' but TTN status is different. ${TTNStatusName} TTN Status Code: ${TTNStatusCode} TTN: ${TTNNumber} Row: ${rowNumber}`
    );

    return true;
  }

  return false;
}
