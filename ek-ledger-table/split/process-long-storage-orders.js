function processLongStorageOrders() {
  const scriptProperties = PropertiesService.getScriptProperties();
  const email = scriptProperties.getProperty("G6W_GMAIL");
  const scriptName = "Process Long Storage Orders";
  const targetStatus = "shipped";
  //   const orderCompleteStatus = "done";
  //   const targetCard = (card) => {
  //     return !card.includes("7423");
  //   };
  const loopTimeout = 1000; // Delay between API calls in ms
  //   let updatesMadeInOrdersSheet = false;

  // TODO move object to sheet funcs
  const ordersSheet = {
    name: "orders",
    firstRowToConsider: 2,
    col: {
      description: 1, // Column A
      price: 2, // Column B
      card: 7, // Column G
      status: 8, // Column H
      statusUpdatedDate: 11, // Column K
    },
  };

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

    //if (!targetCard(cardValue)) continue;

    logRowNumber(rowNumber); // TODO remove

    if (!descriptionIsOk(description, rowNumber)) continue;

    const { TTNNumber, fetchTTNData } = findTTNNumber12345(description);

    // TODO TTNNumberIsOk and fetchTTNDataIsOk may replace to if ( !TTNNumber || !fetchTTNData) continue;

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

    // logTTNInfo(TTNStatusName, TTNNumber, TTNStatusCode, cardValue, rowNumber);

    // What if order status is 'shipped' but the order was not actually shipped or TTN status is diff to shipped or received.
    // keep it before paymentAmountIsOk function
    // reason: np privat person ttn has no payment amount data before it's shipped therefore it can't pass paymentAmountIsOk check
    // keep it before row log
    // reason: print only shipped orders with inprogress status
    // TODO does it make sense to make a func isOrderShipped ?
    if (
      !npTTNIsShipped12345(TTNStatusCode) &&
      !rzTTNIsShipped12345(rzTTNDepartureDate)
    ) {
      logOrderWrongStatus(TTNStatusName, TTNStatusCode, TTNNumber, rowNumber);
      continue;
    }

    // Skip if order is received but still has 'shipped' table status for some reason.
    // TODO does it make sense to make a func isOrderReceived ?
    if (
      npTTNIsReceived12345(TTNStatusCode) ||
      rzTTNIsReceived12345(TTNStatusCode)
    )
      continue;

    // Skip in transit orders
    if (!TTNData.TTNActualDeliveryDate) continue;

    const daysSinceDelivery = countDaysSinceTTNDeliveryDate12345(
      TTNData.TTNActualDeliveryDate
    );

    if (
      daysSinceDelivery === 2 ||
      daysSinceDelivery === 4 ||
      daysSinceDelivery === 6 ||
      daysSinceDelivery === 7
    ) {
      Logger.log(
        `[WARNING] ${daysSinceDelivery} days since delivery. TTN: ${TTNNumber} Row: ${rowNumber}`
      );
    }

    continue;

    // if (
    //   !paymentAmountIsOk12345(
    //     rowNumber,
    //     TTNAfterpaymentAmount || npTTNLastTransactionStatusGM,
    //     priceValue,
    //     cardValue
    //   )
    // ) {
    //   continue;
    // }

    // if (
    //   !npTTNIsReceived12345(TTNStatusCode) &&
    //   !rzTTNIsReceived12345(TTNStatusCode)
    // ) {
    //   continue;
    // }

    // // Update "status" cell value
    // ordersSheetValues[i][getIndex(ordersSheet.col.status)] =
    //   orderCompleteStatus;

    // // Update "status updated date" cell value
    // const todayFormattedString = getTodayFormattedString();
    // ordersSheetValues[i][getIndex(ordersSheet.col.statusUpdatedDate)] =
    //   todayFormattedString;

    // logOrderUpdates(orderCompleteStatus, todayFormattedString, rowNumber);

    // updatesMadeInOrdersSheet = true; // Mark Orders Sheet for update
  }

  //   if (!updatesMadeInOrdersSheet) {
  //     Logger.log(noSheetUpdatesMessage(ordersSheet.name));
  //     getLogsAndSendEmailIfErrors(email, scriptName);
  //     return;
  //   }

  //   // --- Write status updates back to Orders Sheet ---
  //   ordersSheetRange.setValues(ordersSheetValues);

  getLogsAndSendEmailIfErrors(email, scriptName);
}
