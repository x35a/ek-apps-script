function processOrders7423() {
  const scriptProperties = PropertiesService.getScriptProperties();
  const email = scriptProperties.getProperty("G6W_GMAIL");
  const scriptName = "Process Orders 7423";
  const targetStatus = "shipped";
  const orderCompleteStatus = "done";
  const targetCard = (card) => {
    return card.includes("7423");
  };
  const loopTimeout = 1000; // Delay between API calls in ms
  let updatesMadeInOrdersSheet = false;
  const rowsForBalanceSheet = [];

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

  const balanceSheet = {
    name: "balancetest",
    firstRowToConsider: 2,
    col: {
      total: 1, // Column A
      date: 2, // Column B
      description: 3, // Column C
    },
  };

  const { sheetRange: ordersSheetRange, sheetValues: ordersSheetValues } =
    getSheetData(
      ordersSheet.name,
      ordersSheet.firstRowToConsider,
      ordersSheet.col.description,
      ordersSheet.col.statusUpdatedDate
    );
  const { sheetRange: balanceSheetRange, sheetValues: balanceSheetValues } =
    getSheetData(
      balanceSheet.name,
      balanceSheet.firstRowToConsider,
      balanceSheet.col.total,
      balanceSheet.col.description
    );

  if (
    !ordersSheetRange ||
    !ordersSheetValues ||
    !balanceSheetRange ||
    !balanceSheetValues
  ) {
    getLogsAndSendEmailIfErrors(email, scriptName);
    return;
  }

  for (let i = 0; i < ordersSheetValues.length; i++) {
    const row = ordersSheetValues[i];
    const rowNumber = i + ordersSheet.firstRowToConsider; // Actual row number in Orders Sheet
    const currentOrderStatus = row[getIndex(ordersSheet.col.status)];
    const description = row[getIndex(ordersSheet.col.description)];
    const cardValue = row[getIndex(ordersSheet.col.card)];
    const priceValue = row[getIndex(ordersSheet.col.price)];

    if (!currentOrderStatus || currentOrderStatus !== targetStatus) continue;

    if (!targetCard(cardValue)) continue;

    logRowNumber(rowNumber);

    if (!descriptionIsOk(description, rowNumber)) continue;

    const { TTNNumber, fetchTTNData } = findTTNNumber12345(description);

    if (!TTNNumberIsOk(TTNNumber, description, rowNumber)) continue;

    if (!fetchTTNDataIsOk(fetchTTNData, rowNumber)) continue;

    const TTNData = tryFetchTTNData(
      TTNNumber,
      fetchTTNData,
      loopTimeout,
      rowNumber
    );

    if (!TTNData) continue;

    const {
      TTNStatusCode,
      TTNStatusName,
      TTNAfterpaymentAmount,
      npTTNLastTransactionStatusGM = null,
      npTTNLastCreatedOnTheBasisDocumentType = null,
      rzTTNDepartureDate = null,
    } = TTNData;

    logTTNInfo(TTNStatusName, TTNNumber, TTNStatusCode, cardValue, rowNumber);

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
      logOrderWrongStatus(TTNStatusName, TTNStatusCode, TTNNumber, rowNumber);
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

    if (
      !card7423LastTransactionStatusIsOk12345(
        rowNumber,
        npTTNLastTransactionStatusGM,
        npTTNLastCreatedOnTheBasisDocumentType
      )
    )
      continue;

    // Collect data for Balance Sheet
    rowsForBalanceSheet.push([
      priceValue, // Total (Column A in Balance)
      new Date(), // <-- Тут все ще записується об'єкт Date для Balance Sheet
      `auto_script ${TTNNumber}`, // Descriptions (Column C in Balance)
    ]);

    // Update "status" cell value (orders sheet)
    ordersSheetValues[i][getIndex(ordersSheet.col.status)] =
      orderCompleteStatus;

    // Update "status updated date" cell value (orders sheet)
    const todayFormattedString = getTodayFormattedString();
    ordersSheetValues[i][getIndex(ordersSheet.col.statusUpdatedDate)] =
      todayFormattedString;

    logOrderUpdates(orderCompleteStatus, todayFormattedString, rowNumber);

    updatesMadeInOrdersSheet = true; // Mark Orders Sheet for update
  }

  if (!updatesMadeInOrdersSheet) {
    Logger.log(noSheetUpdatesMessage(ordersSheet.name));
    getLogsAndSendEmailIfErrors(email, scriptName);
    return;
  }

  // --- Write status updates back to Orders Sheet ---
  ordersSheetRange.setValues(ordersSheetValues);

  // -- Update Balance sheet --

  if (!rowsForBalanceSheet.length) {
    Logger.log(
      `[WARNING] No updates in Balance sheet can be made. Reason: "rowsForBalanceSheet" array is empty.`
    );
    getLogsAndSendEmailIfErrors(email, scriptName);
    return;
  }

  // --- Write collected data to Balance Sheet ---
  const balanceSheetClass =
    SpreadsheetApp.getActiveSpreadsheet().getSheetByName(balanceSheet.name);
  const balanceSheetLastRow = balanceSheetClass.getLastRow();
  const balanceRangeToWrite = balanceSheetClass.getRange(
    balanceSheetLastRow + 1, // Start writing in the next empty row
    balanceSheet.col.total, // 1-based start column (A)
    rowsForBalanceSheet.length, // Number of rows to write
    rowsForBalanceSheet[0].length // Number of columns to write (Total, Date, Descriptions)
  );

  balanceRangeToWrite.setValues(rowsForBalanceSheet);

  rowsForBalanceSheet.forEach((row) =>
    Logger.log(`${row[0]} ${row[2]} ADDED TO '${balanceSheet.name}'`)
  );

  getLogsAndSendEmailIfErrors(email, scriptName);
}
