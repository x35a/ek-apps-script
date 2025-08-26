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

  // TODO all sheet code move to single function then return all values then check if values difined
  const ordersSheetClass = getSheet12345(ordersSheet.name); // https://developers.google.com/apps-script/reference/spreadsheet/sheet#getLastRow()

  if (!ordersSheetClass) {
    getLogsAndSendEmailIfErrors(
      email,
      getEmailSubjectOnErrorOrWarning(scriptName)
    );
    return;
  }

  const ordersSheetLastRow = getSheetLastRow(ordersSheetClass);

  if (!ordersSheetLastRow) {
    getLogsAndSendEmailIfErrors(
      email,
      getEmailSubjectOnErrorOrWarning(scriptName)
    );
    return;
  }

  const ordersSheetRange = ordersSheetClass.getRange(
    ordersSheet.firstRowToConsider,
    ordersSheet.col.description,
    ordersSheetLastRow - ordersSheet.firstRowToConsider + 1,
    11 // Read 11 columns (A through K)
  );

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

    Logger.log(`ROW ${rowNumber}`);

    if (!description || typeof description !== "string") {
      Logger.log(
        `[WARNING] Cell description is empty or not a string. Cell description: "${description}" Row: ${rowNumber}`
      );
      continue;
    }

    const { TTNNumber, fetchTTNData } = findTTNNumber12345(description);

    if (!TTNNumber) {
      Logger.log(
        `[WARNING] TTN number is not found. Cell description: "${description}" Row: ${rowNumber}`
      );
      continue;
    }

    if (!fetchTTNData) {
      Logger.log(
        `[WARNING] TTN FETCH function is null. Fetch function: ${fetchTTNData} Row: ${rowNumber}`
      );
      continue;
    }

    let TTNData;

    try {
      TTNData = fetchTTNData12345(TTNNumber);
      if (loopTimeout > 0) Utilities.sleep(loopTimeout);
    } catch (error) {
      Logger.log(
        `[ERROR] TTN fetch has faild. ${error} TTN: ${TTNNumber} Row: ${rowNumber}`
      );
      if (loopTimeout > 0) Utilities.sleep(loopTimeout);
      continue;
    }

    if (!TTNData) {
      Logger.log(
        `[WARNING] TTN data is null. Probably one of the Fetch functions have failed. TTN: ${TTNNumber} Row: ${rowNumber}`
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
      !npTTNIsShipped12345(TTNStatusCode) &&
      !rzTTNIsShipped12345(rzTTNDepartureDate) &&
      !npTTNIsReceived12345(TTNStatusCode) &&
      !rzTTNIsReceived12345(TTNStatusCode)
    ) {
      Logger.log(
        `[WARNING] Order status is 'shipped' (in table) but TTN status is not 'shipped'. ${TTNStatusName} TTN Status Code: ${TTNStatusCode} TTN: ${TTNNumber} Row: ${rowNumber}`
      );
      continue;
    }

    if (
      !paymentAmountIsOk12345(
        rowNumber,
        TTNAfterpaymentAmount || npTTNLastTransactionStatusGM,
        priceValue,
        cardValue
      )
    ) {
      continue;
    }

    if (
      !npTTNIsReceived12345(TTNStatusCode) &&
      !rzTTNIsReceived12345(TTNStatusCode)
    ) {
      continue;
    }

    // Update "status" cell value
    ordersSheetValues[i][getIndex(ordersSheet.col.status)] =
      orderCompleteStatus;

    // Update "status updated date" cell value
    const todayFormattedString = getTodayFormattedString();
    ordersSheetValues[i][getIndex(ordersSheet.col.statusUpdatedDate)] =
      todayFormattedString;

    Logger.log(
      `Update -- Col "status": ${orderCompleteStatus} -- Col "status updated date": ${todayFormattedString} -- Row ${rowNumber}`
    );

    updatesMadeInOrdersSheet = true; // Mark Orders Sheet for update
  }

  if (!updatesMadeInOrdersSheet) {
    Logger.log(noSheetUpdatesMessage(ordersSheet.name));
    return;
  }

  // --- Write status updates back to Orders Sheet ---
  ordersSheetRange.setValues(ordersSheetValues);

  getLogsAndSendEmailIfErrors(
    email,
    getEmailSubjectOnErrorOrWarning(scriptName)
  );
}
