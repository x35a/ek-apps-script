function processOrders1048() {
  const email = "ros.g6w@gmail.com"; // TODO move to creds

  const config = {
    scriptName: "Process Orders 1048",
    targetStatus: "shipped",
    targetCard: (card) => {
      return !card.includes("7423");
    },
    loopTimeout: 1000, // Delay between API calls in ms

    ordersSheet: {
      name: "orderstest",
      firstRowToConsider: {
        number: 2,
        index: 1,
      },
      col: {
        description: {
          number: 1, // Column A
          index: 0,
        },
        price: {
          number: 2, // Column B
          index: 1,
        },
        card: {
          number: 7, // Column G
          index: 6,
        },
        status: {
          number: 8, // Column H
          index: 7,
        },
        statusUpdatedDate: {
          number: 11, // Column K
          index: 10,
        },
      },
    },
  };

  const noSheetUpdatesMessage = (sheetName) =>
    `NO UPDATES REQUIRED IN '${sheetName}'`; // TODO conside to move somewhere
  const sheetUpdateErrorMessage = (error, sheetName) =>
    `[SHEET_UPDATE_ERROR] Error writing values to '${sheetName}': ${error}`; // TODO conside to move somewhere
  const emailSubjectOnSuccess = `✅ ${config.scriptName} виконано успішно`; // TODO conside to move somewhere
  const emailSubjectOnError = `❌ ${config.scriptName} не виконано`; // TODO conside to move somewhere

  const ordersSheetClass = getSheet12345(config.ordersSheet.name); // https://developers.google.com/apps-script/reference/spreadsheet/sheet#getLastRow()

  if (!ordersSheetClass) {
    getLogsAndSendEmail(email, emailSubjectOnError);
    return;
  }

  const ordersSheetLastRow = getSheetLastRow(ordersSheetClass); // { number: 3, index: 2 }

  if (!ordersSheetLastRow) {
    getLogsAndSendEmail(email, emailSubjectOnError);
    return;
  }

  // TODO try catch
  const ordersSheetRange = ordersSheetClass.getRange(
    config.ordersSheet.firstRowToConsider.number,
    config.ordersSheet.col.description.number,
    ordersSheetLastRow.number -
      config.ordersSheet.firstRowToConsider.number +
      1,
    11 // Read 11 columns (A through K)
  );

  // TODO try catch
  const ordersSheetValues = ordersSheetRange.getValues();

  const today = new Date();
  const spreadsheetTimeZone =
    SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(); // TODO try catch

  let updatesMadeInOrdersSheet = false;

  for (let i = 0; i < ordersSheetValues.length; i++) {
    const row = ordersSheetValues[i];
    const rowNumber = i + config.ordersSheet.firstRowToConsider.number; // Actual row number in Orders Sheet
    const currentOrderStatus = row[config.ordersSheet.col.status.index];
    const description = row[config.ordersSheet.col.description.index];
    const cardValue = row[config.ordersSheet.col.card.index];
    const priceValue = row[config.ordersSheet.col.price.index];

    if (!currentOrderStatus || currentOrderStatus !== config.targetStatus)
      continue;

    if (!config.targetCard(cardValue)) continue;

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

    // TODO config.loopTimeout replace to loopTimeout
    // TODO all config.{smth} replace to variable
    try {
      TTNData = fetchTTNData(TTNNumber);
      if (config.loopTimeout > 0) Utilities.sleep(config.loopTimeout);
    } catch (error) {
      Logger.log(
        `TTN fetch has faild. ${error} [ERROR] TTN: ${TTNNumber} Row: ${rowNumber}`
      );
      if (config.loopTimeout > 0) Utilities.sleep(config.loopTimeout);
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
      console.log(11);
      Logger.log(
        `Order status is 'shipped' but TTN status is not 'shiiped'. [WARNING] ${TTNStatusName} TTN Status Code: ${TTNStatusCode} TTN: ${TTNNumber} Row: ${rowNumber}`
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
      console.log(22);
      continue;
    }

    if (!npTTNIsReceived(TTNStatusCode) && !rzTTNIsReceived(TTNStatusCode)) {
      console.log(33);
      continue;
    }

    console.log(1);

    // Update Status in Orders Sheet values array
    ordersSheetValues[i][config.ordersSheet.col.status.index] = "done";

    console.log(2);

    // === ЗАСТОСОВУЄМО ФОРМАТУВАННЯ ДАТИ В РЯДОК ДЛЯ Orders Sheet ===
    const todayFormattedString = Utilities.formatDate(
      today,
      spreadsheetTimeZone,
      "dd/MM/yyyy"
    ); // Форматуємо дату
    ordersSheetValues[i][config.ordersSheet.col.statusUpdatedDate.index] =
      todayFormattedString; // Записуємо рядок
    // =============================================================

    console.log(3);

    updatesMadeInOrdersSheet = true; // Mark Orders Sheet for update

    console.log(4);

    console.log(ordersSheetValues[i]);
  }

  if (!updatesMadeInOrdersSheet) {
    Logger.log(noSheetUpdatesMessage(config.ordersSheet.name));
    getLogsAndSendEmail(email, emailSubjectOnSuccess);
    console.log(5);
    return;
  }

  // --- Write status updates back to Orders Sheet ---
  try {
    ordersSheetRange.setValues(ordersSheetValues);
    // TODO catch doesn't work on data format errors. If format error - try block compliets but won't update the table.
    // Info SUCCESSFULLY UPDATED STATUSES AND DATES IN 'orderstest'.
    // Error The data you entered in cell H871 violates the data validation rules set on this cell. Please enter one of the following values: in progress, shipped, done, skip.

    Logger.log(
      `SUCCESSFULLY UPDATED STATUSES AND DATES IN '${config.ordersSheet.name}'.`
    );
    console.log(6);
  } catch (error) {
    Logger.log(sheetUpdateErrorMessage(error, config.ordersSheet.name));
  }

  // getLogsAndSendEmail(email, emailSubjectOnSuccess);
}
