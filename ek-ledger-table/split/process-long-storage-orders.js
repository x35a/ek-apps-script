function processLongStorageOrders() {
  const scriptProperties = PropertiesService.getScriptProperties();
  const email = scriptProperties.getProperty("G6W_GMAIL");
  const scriptName = "Process Long Storage Orders";
  const targetStatus = "shipped";
  const loopTimeout = 1000; // Delay between API calls in ms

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

    // TODO copy to process files
    if (
      probablyOrderIsNotShipped(
        TTNStatusCode,
        rzTTNDepartureDate,
        TTNStatusName,
        TTNNumber,
        rowNumber
      )
    )
      continue;

    // Skip in transit orders
    if (!TTNData.TTNActualDeliveryDate) continue;

    // TODO
    // TTNActualDeliveryDate 2025-08-27 08:50:05 дает 2 days since delivery
    // rz считает на перед - TTNActualDeliveryDate 2025-08-30 11:45:00 в результате 2 days since delivery
    const daysSinceDelivery = countDaysSinceTTNDeliveryDate12345(
      TTNData.TTNActualDeliveryDate
    );

    // Logger.log(`${rowNumber}`);
    // Logger.log(`${TTNData.TTNActualDeliveryDate}`);
    // Logger.log(`${daysSinceDelivery}`);

    if (
      daysSinceDelivery === 3 ||
      daysSinceDelivery === 5 ||
      daysSinceDelivery === 7
    ) {
      Logger.log(
        `[WARNING] ${daysSinceDelivery} days since delivery. TTN: ${TTNNumber} Row: ${rowNumber}`
      );
    }

    continue;
  }

  getLogsAndSendEmailIfErrors(email, scriptName);
}
