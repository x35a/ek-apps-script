function processOrders1048() {
  const scriptProperties = PropertiesService.getScriptProperties();
  const email = scriptProperties.getProperty("G6W_GMAIL");
  const scriptName = "Process Orders 1048";
  const targetStatus = "shipped";
  const orderCompleteStatus = "done";
  const targetCard = (card) => {
    return !card.includes("7423");
  };
  const loopTimeout = 1000; // Delay between API calls in ms
  let updatesMadeInOrdersSheet = false;

  const ordersSheet = {
    name: "orderstest",
    firstRowToConsider: 2,
    col: {
      description: 1, // Column A
      price: 2, // Column B
      card: 7, // Column G
      status: 8, // Column H
      statusUpdatedDate: 11, // Column K
    },
  };

  const getIndex = (numeber) => numeber - 1;
  const noSheetUpdatesMessage = (sheetName) =>
    `NO UPDATES REQUIRED IN '${sheetName}'`; // TODO conside to move somewhere
  const sheetUpdateErrorMessage = (error, sheetName) =>
    `[SHEET_UPDATE_ERROR] Error writing values to '${sheetName}': ${error}`; // TODO conside to move somewhere
  const emailSubjectOnSuccess = `✅ ${scriptName} виконано успішно`; // TODO conside to move somewhere
  const emailSubjectOnError = `❌ ${scriptName} не виконано`; // TODO conside to move somewhere

  const ordersSheetClass = getSheet12345(ordersSheet.name); // https://developers.google.com/apps-script/reference/spreadsheet/sheet#getLastRow()

  if (!ordersSheetClass) {
    getLogsAndSendEmailIfErrors(email, emailSubjectOnError);
    return;
  }

  const ordersSheetLastRow = getSheetLastRow(ordersSheetClass);

  if (!ordersSheetLastRow) {
    getLogsAndSendEmailIfErrors(email, emailSubjectOnError);
    return;
  }

  // TODO try catch
  const ordersSheetRange = ordersSheetClass.getRange(
    ordersSheet.firstRowToConsider,
    ordersSheet.col.description,
    ordersSheetLastRow - ordersSheet.firstRowToConsider + 1,
    11 // Read 11 columns (A through K)
  );

  // TODO try catch
  const ordersSheetValues = ordersSheetRange.getValues();

  for (let i = 0; i < ordersSheetValues.length; i++) {
    const row = ordersSheetValues[i];
    const rowNumber = i + ordersSheet.firstRowToConsider; // Actual row number in Orders Sheet
    const currentOrderStatus = row[getIndex(ordersSheet.col.status)];
    const description = row[getIndex(ordersSheet.col.description)];
    const cardValue = row[getIndex(ordersSheet.col.card)];
    const priceValue = row[getIndex(ordersSheet.col.price)];

    if (!currentOrderStatus || currentOrderStatus !== targetStatus) continue;

    if (!targetCard(cardValue)) continue;

    if (!description || typeof description !== "string") {
      Logger.log(
        `Cell description is empty or not a string: "${description}" [WARNING] Row: ${rowNumber}`
      );
      continue;
    }

    const { TTNNumber, fetchTTNData } = findTTNNumber(description);

    if (!TTNNumber) {
      Logger.log(
        `TTN number is not found. Cell description: "${description}" [WARNING] Row: ${rowNumber}`
      );
      continue;
    }

    if (!fetchTTNData) {
      Logger.log(
        `TTN FETCH function is null. Fetch function: ${fetchTTNData} [WARNING] Row: ${rowNumber}`
      );
      continue;
    }

    let TTNData;

    try {
      TTNData = fetchTTNData(TTNNumber);
      if (loopTimeout > 0) Utilities.sleep(loopTimeout);
    } catch (error) {
      Logger.log(
        `TTN fetch has faild. ${error} [ERROR] TTN: ${TTNNumber} Row: ${rowNumber}`
      );
      if (loopTimeout > 0) Utilities.sleep(loopTimeout);
      continue;
    }

    if (!TTNData) {
      Logger.log(
        `TTN data is null. Probably one of the Fetch functions have failed. [WARNING] TTN: ${TTNNumber} Row: ${rowNumber}`
      );
      continue;
    }

    const {
      TTNStatusCode,
      TTNStatusName,
      TTNAfterpaymentAmount,
      npTTNLastTransactionStatusGM = null,
      npTTNLastCreatedOnTheBasisDocumentType = null,
      rzTTNDepartureDate = null,
    } = TTNData;

    Logger.log(
      `${TTNStatusName} -- TTN: ${TTNNumber} -- TTN Status Code: ${TTNStatusCode} -- Card: ${cardValue} -- Row: ${rowNumber}`
    );

    // What if order status is 'shipped' but the order was not actually shipped or TTN status is diff to shipped or received.
    // keep it before paymentAmountIsOk function
    // reason: np privat person ttn has no payment amount data before it's shipped therefore it can't pass paymentAmountIsOk check
    // keep it before row log
    // reason: print only shipped orders with inprogress status
    if (
      !npTTNIsShipped(TTNStatusCode) &&
      !rzTTNIsShipped(rzTTNDepartureDate) &&
      !npTTNIsReceived(TTNStatusCode) &&
      !rzTTNIsReceived(TTNStatusCode)
    ) {
      Logger.log(
        `Order status is 'shipped' (in table) but TTN status is not 'shiiped'. [WARNING] ${TTNStatusName} TTN Status Code: ${TTNStatusCode} TTN: ${TTNNumber} Row: ${rowNumber}`
      );
      continue;
    }

    if (
      !paymentAmountIsOk(
        rowNumber,
        TTNAfterpaymentAmount || npTTNLastTransactionStatusGM,
        priceValue,
        cardValue
      )
    ) {
      continue;
    }

    if (!npTTNIsReceived(TTNStatusCode) && !rzTTNIsReceived(TTNStatusCode)) {
      continue;
    }

    // Update Status in Orders Sheet values array
    ordersSheetValues[i][getIndex(ordersSheet.col.status)] =
      orderCompleteStatus;

    // Formate Date
    const today = new Date();
    const spreadsheetTimeZone =
      SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(); // TODO try catch
    const todayFormattedString = Utilities.formatDate(
      today,
      spreadsheetTimeZone,
      "dd/MM/yyyy"
    );
    ordersSheetValues[i][getIndex(ordersSheet.col.statusUpdatedDate)] =
      todayFormattedString;

    Logger.log(
      `Update -- Col "status": ${orderCompleteStatus} -- Col "status updated date": ${todayFormattedString} -- Row ${rowNumber}`
    );

    updatesMadeInOrdersSheet = true; // Mark Orders Sheet for update
  }

  if (!updatesMadeInOrdersSheet) {
    Logger.log(noSheetUpdatesMessage(ordersSheet.name));
    getLogsAndSendEmailIfErrors(email, emailSubjectOnSuccess);
    return;
  }

  // --- Write status updates back to Orders Sheet ---
  try {
    ordersSheetRange.setValues(ordersSheetValues);
    // TODO catch doesn't work on data format errors. If format error - try block compliets but won't update the table.
    // Info SUCCESSFULLY UPDATED STATUSES AND DATES IN 'orderstest'.
    // Error The data you entered in cell H871 violates the data validation rules set on this cell. Please enter one of the following values: in progress, shipped, done, skip.
  } catch (error) {
    Logger.log(sheetUpdateErrorMessage(error, ordersSheet.name));
  }

  getLogsAndSendEmailIfErrors(email, emailSubjectOnSuccess);

  // TODO send emails on error or warning
}

// TODO change subject
function getLogsAndSendEmailIfErrors(email, subject) {
  let logMessage = Logger.getLog();

  // Перевіряємо чи є в логах "warning" або "error" (без врахування регістру)
  const hasErrorsOrWarnings = /warning|error/i.test(logMessage);

  if (hasErrorsOrWarnings) {
    logMessage = commonLib.cleanLogPrefix(logMessage); // Очищення та форматування логів
    commonLib.sendEmail(email, subject, logMessage);
  } else {
    Logger.log("No warnings or errors found in logs - email not sent");
  }
}
