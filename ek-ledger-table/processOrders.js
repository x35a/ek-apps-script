function processOrders(config) {
  
  const { getSheet, paymentAmountIsOk, findNpTtnNumber, getTTNData, getLogsAndSendEmail } = functions();
  const scriptName = config.scriptName;
  const email = config.email;
  const subjectOnSuccess = config.subjectOnSuccess(scriptName);
  const subjectOnError = config.subjectOnError(scriptName);
  const loopTimeout = config.loopTimeout;

  try {
    const ordersSheetName = config.ordersSheet.name;
    const balanceSheetName = config.balanceSheet.name;

    const { sheet: ordersSheet, firstRowToConsider: ordersSheetFirstRowToConsider, lastRow: ordersSheetLastRow } = getSheet(ordersSheetName, config);
    const { sheet: balanceSheet, firstRowToConsider: balanceSheetFirstRowToConsider, lastRow: balanceSheetLastRow } = getSheet(balanceSheetName, config);

    if (!ordersSheet || !balanceSheet) {
      getLogsAndSendEmail(email, subjectOnError);
      return;
    }

    // --- Orders Sheet Column Indices (0-based for array) ---

    const ordersSheetDescriptionColIndex = config.ordersSheet.col.description - 1; // Column A
    const ordersSheetPriceColIndex = config.ordersSheet.col.price - 1;       // Column B
    const ordersSheetCardColIndex = config.ordersSheet.col.card - 1;         // Column G
    const ordersSheetStatusColIndex = config.ordersSheet.col.status - 1;       // Column H
    const ordersSheetStatusUpdatedDateColIndex = config.ordersSheet.col.statusUpdatedDate - 1; // Column K (1-based 11 -> 0-based 10)
    // Reading up to Column K (11 columns starting from A) includes all needed cols.
    const ordersSheetRangeToRead = ordersSheet.getRange(
      ordersSheetFirstRowToConsider,
      ordersSheetDescriptionColIndex + 1, // 1-based start column (A)
      ordersSheetLastRow - ordersSheetFirstRowToConsider + 1,
      11 // Read 11 columns (A through K)
    );
    const ordersSheetValues = ordersSheetRangeToRead.getValues();

    const today = new Date(); // Отримуємо об'єкт дати один раз
    // === ДОДАНО: Отримуємо часовий пояс таблиці для форматування дати ===
    const spreadsheetTimeZone = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
    // ===================================================================

    const rowsForBalanceSheet = [];
    let updatesMadeInOrdersSheet = false;

    // Iterate over the rows read from Orders Sheet
    for (let i = 0; i < ordersSheetValues.length; i++) {
      const row = ordersSheetValues[i];
      const currentStatus = row[ordersSheetStatusColIndex];
      const description = row[ordersSheetDescriptionColIndex];
      const cardValue = row[ordersSheetCardColIndex];
      const priceValue = row[ordersSheetPriceColIndex];
      const rowNumber = i + ordersSheetFirstRowToConsider; // Actual row number in Orders Sheet
      // const cardString = String(cardValue);

      if (!currentStatus || typeof currentStatus !== 'string' || currentStatus.toLowerCase() !== 'shipped') continue;

      if (!config.cardValidator(cardValue)) continue;

      if (!description || typeof description !== 'string') {
        Logger.log(config.log.descriptionIsNotOk(rowNumber, description));
        continue;
      }

      const ttnNumber = findNpTtnNumber(description);

      if (!ttnNumber) {
        Logger.log(config.log.npTtnNumberNotFound(rowNumber, description));
        continue;
      }

      try {
        const ttnData = getTTNData(ttnNumber);

        if (loopTimeout > 0) Utilities.sleep(loopTimeout);
        
        if (!ttnData) {
          Logger.log(config.log.ttnDataIsNull(rowNumber, ttnNumber));
          continue;
        }

        const { statusCode: ttnStatusCode, status: ttnStatus, AfterpaymentOnGoodsCost, LastAmountTransferGM, LastTransactionStatusGM, LastCreatedOnTheBasisDocumentType } = ttnData;

        Logger.log(config.log.ttnParams(ttnNumber, ttnStatus, ttnStatusCode, rowNumber));

        if (typeof ttnStatusCode !== 'string' || ttnStatusCode === null || ttnStatusCode === undefined) {
          Logger.log(config.log.statusCodeIsNotOk(ttnStatusCode, ttnNumber, rowNumber));
          continue;
        }

        if (!paymentAmountIsOk(rowNumber, (AfterpaymentOnGoodsCost || LastAmountTransferGM), priceValue, cardValue)) continue;

        if (!config.card7423LastTransactionStatusIsOk(rowNumber, LastTransactionStatusGM, LastCreatedOnTheBasisDocumentType)) continue;

        if (ttnStatusCode !== '9' && ttnStatusCode !== '10' && ttnStatusCode !== '11') continue;

        if (config.needsBalanceSheet) {
          // Collect data for Balance Sheet
          rowsForBalanceSheet.push([
            priceValue, // Total (Column A in Balance)
            today, // <-- Тут все ще записується об'єкт Date для Balance Sheet
            `auto_script ${ttnNumber}` // Descriptions (Column C in Balance)
          ]);
        }

        // Update Status in Orders Sheet values array
        ordersSheetValues[i][ordersSheetStatusColIndex] = 'done';

        // === ЗАСТОСОВУЄМО ФОРМАТУВАННЯ ДАТИ В РЯДОК ДЛЯ Orders Sheet ===
        const todayFormattedString = Utilities.formatDate(today, spreadsheetTimeZone, "dd/MM/yyyy");   // Форматуємо дату
        ordersSheetValues[i][ordersSheetStatusUpdatedDateColIndex] = todayFormattedString; // Записуємо рядок
        // =============================================================

        updatesMadeInOrdersSheet = true; // Mark Orders Sheet for update

      } catch (error) {
        Logger.log(config.log.onGetTTNDataError(error, rowNumber, ttnNumber));
        if (loopTimeout > 0) Utilities.sleep(loopTimeout);
      }

    }

    if (!updatesMadeInOrdersSheet) {
      Logger.log(config.log.noOrdersToUpdateFound(ordersSheetName, email, subjectOnSuccess));
      getLogsAndSendEmail(email, subjectOnSuccess);
      return;
    }

    // --- Write status updates back to Orders Sheet ---
    try {
      ordersSheetRangeToRead.setValues(ordersSheetValues);
      Logger.log(config.log.onSheetUpdateSuccess(ordersSheetName));
    } catch (error) {
      Logger.log(config.log.onSheetUpdateError(error, ordersSheetName));
    }


    if (config.needsBalanceSheet) {
      
      if (!rowsForBalanceSheet.length) {
        Logger.log(config.log.noOrdersToUpdateFound(balanceSheetName, email, subjectOnSuccess));
        getLogsAndSendEmail(email, subjectOnSuccess);
        return;
      }

      // --- Write collected data to Balance Sheet ---
      try {
        const balanceRangeToWrite = balanceSheet.getRange(
          balanceSheetLastRow + 1, // Start writing in the next empty row
          config.balanceSheet.col.total, // 1-based start column (A)
          rowsForBalanceSheet.length, // Number of rows to write
          rowsForBalanceSheet[0].length // Number of columns to write (Total, Date, Descriptions)
        );

        balanceRangeToWrite.setValues(rowsForBalanceSheet);

        rowsForBalanceSheet.forEach(rowForBalanceSheet => Logger.log(`${rowForBalanceSheet[0]} ${rowForBalanceSheet[2]} added to '${balanceSheetName}'`));
      } catch (error) {
        Logger.log(config.log.onSheetUpdateError(error, balanceSheetName));
      }
    }

    getLogsAndSendEmail(email, subjectOnSuccess);

  } catch (error) {
    Logger.log(config.log.onScriptError(error, scriptName));
    getLogsAndSendEmail(email, subjectOnError);
  }
}