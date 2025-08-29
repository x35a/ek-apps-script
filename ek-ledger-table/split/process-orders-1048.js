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

  const ordersSheet = ordersSheetInfo();

  const { sheetRange: ordersSheetRange, sheetValues: ordersSheetValues } =
    getSheetData(
      ordersSheet.name,
      ordersSheet.firstRowToConsider,
      ordersSheet.col.description,
      ordersSheet.col.statusUpdatedDate
    );

  if (!ordersSheetRange || !ordersSheetValues) {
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

    const { TTNNumber, fetchTTNData, carrierIs } =
      findTTNNumber12345(description);

    if (
      !TTNNumberIsOk(TTNNumber, description, rowNumber) ||
      !fetchTTNDataIsOk(fetchTTNData, rowNumber) ||
      !carrierIs
    )
      continue;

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

    if (
      probablyOrderIsNotShipped(
        TTNStatusCode,
        rzTTNDepartureDate,
        TTNStatusName,
        TTNNumber,
        rowNumber,
        carrierIs
      )
    )
      continue;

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

    if (!orderIsReceived(TTNStatusCode)) continue;

    // Update "status" cell value
    ordersSheetValues[i][getIndex(ordersSheet.col.status)] =
      orderCompleteStatus;

    // Update "status updated date" cell value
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

  getLogsAndSendEmailIfErrors(email, scriptName);
}
