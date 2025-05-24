function processOrders(config) {
  const {
    getSheet,
    paymentAmountIsOk,
    findNpTtnNumber, // TODO remove
    findTTNNumber,
    getTTNData, // TODO remove
    getLogsAndSendEmail,
  } = functions();
  
  const {
    scriptName,
    email,
    getSubjectOnSuccess,
    getSubjectOnError,
    loopTimeout,
    ordersSheet: ordersSheetConfig,
    balanceSheet: balanceSheetConfig,
    log,
    needsBalanceSheet,
    cardValidator,
    card7423LastTransactionStatusIsOk,
  } = config;

  try {
    const ordersSheetName = ordersSheetConfig.name;
    const balanceSheetName = balanceSheetConfig.name;
    const subjectOnSuccess = getSubjectOnSuccess(scriptName);
    const subjectOnError = getSubjectOnError(scriptName);

    const {
      sheet: ordersSheet,
      firstRowToConsider: ordersSheetFirstRowToConsider,
      lastRow: ordersSheetLastRow,
    } = getSheet(ordersSheetName, config);
    const {
      sheet: balanceSheet,
      firstRowToConsider: balanceSheetFirstRowToConsider,
      lastRow: balanceSheetLastRow,
    } = getSheet(balanceSheetName, config);

    if (!ordersSheet || !balanceSheet) {
      getLogsAndSendEmail(email, subjectOnError);
      return;
    }

    // --- Orders Sheet Column Indices (0-based for array) ---

    const ordersSheetDescriptionColIndex =
      ordersSheetConfig.col.description - 1; // Column A
    const ordersSheetPriceColIndex = ordersSheetConfig.col.price - 1; // Column B
    const ordersSheetCardColIndex = ordersSheetConfig.col.card - 1; // Column G
    const ordersSheetStatusColIndex = ordersSheetConfig.col.status - 1; // Column H
    const ordersSheetStatusUpdatedDateColIndex =
      ordersSheetConfig.col.statusUpdatedDate - 1; // Column K (1-based 11 -> 0-based 10)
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
    const spreadsheetTimeZone =
      SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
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

      if (
        !currentStatus ||
        typeof currentStatus !== "string" ||
        currentStatus.toLowerCase() !== "shipped"
      )
        continue;

      if (!cardValidator(cardValue)) continue;

      if (!description || typeof description !== "string") {
        Logger.log(log.descriptionIsNotOk(rowNumber, description));
        continue;
      }

      // const ttnNumber = findNpTtnNumber(description); // TODO must search for np and rz ttn numbers
      const {TTNNumber, fetchTTNData} = findTTNNumber(description);
      // console.log(ttnNumber);
      // console.log(fetchTTNData);
      // continue;


      if (!TTNNumber) {
        Logger.log(log.npTtnNumberNotFound(rowNumber, description));
        continue;
      }
      if (!fetchTTNData) {
        Logger.log(`fetchTTNData function is null`);
        continue;
      }

      try {
        // const ttnData = getTTNData(ttnNumber); // TODO must return np and rz ttn data.
        const TTNData = fetchTTNData(TTNNumber);

        if (loopTimeout > 0) Utilities.sleep(loopTimeout);

        if (!TTNData) {
          Logger.log(log.ttnDataIsNull(rowNumber, TTNNumber));
          continue;
        }

        // console.log(TTNData)
        // continue;

        // TODO common TTNData props -
        // statusCode
        // statusName
        // afterpaymentAmount

        // const {
        //   statusCode: ttnStatusCode,
        //   status: ttnStatus,
        //   AfterpaymentOnGoodsCost,
        //   LastAmountTransferGM,
        //   LastTransactionStatusGM,
        //   LastCreatedOnTheBasisDocumentType,
        // } = TTNData;
        
        const {
          TTNStatusCode,
          TTNStatusName,
          TTNAfterpaymentAmount,
          npTTNLastTransactionStatusGM = null,
          npTTNLastCreatedOnTheBasisDocumentType = null,
        } = TTNData;

        // console.log(TTNData)
        // continue;
        
        Logger.log(
          log.ttnParams(TTNNumber, TTNStatusName, TTNStatusCode, rowNumber)
        );

        if (!TTNStatusCode) {
          Logger.log(
            log.statusCodeIsNotOk(TTNStatusCode, TTNNumber, rowNumber)
          );
          continue;
        }

        // continue;

        if (
          !paymentAmountIsOk(
            rowNumber,
            TTNAfterpaymentAmount || npTTNLastTransactionStatusGM,
            priceValue,
            cardValue
          )
        )
          continue;

        // "9", "10", "11" np codes
        // "60030" rz code
        // TODO should i make a check as sep functions?
        if (!["9", "10", "11", "60030"].includes(String(TTNStatusCode))) {
          continue;
        }

        if (
          !card7423LastTransactionStatusIsOk(
            rowNumber,
            npTTNLastTransactionStatusGM,
            npTTNLastCreatedOnTheBasisDocumentType
          )
        )
          continue;

        if (needsBalanceSheet) {
          // Collect data for Balance Sheet
          rowsForBalanceSheet.push([
            priceValue, // Total (Column A in Balance)
            today, // <-- Тут все ще записується об'єкт Date для Balance Sheet
            `auto_script ${TTNNumber}`, // Descriptions (Column C in Balance)
          ]);
        }

        // Update Status in Orders Sheet values array
        ordersSheetValues[i][ordersSheetStatusColIndex] = "done";

        // === ЗАСТОСОВУЄМО ФОРМАТУВАННЯ ДАТИ В РЯДОК ДЛЯ Orders Sheet ===
        const todayFormattedString = Utilities.formatDate(
          today,
          spreadsheetTimeZone,
          "dd/MM/yyyy"
        ); // Форматуємо дату
        ordersSheetValues[i][ordersSheetStatusUpdatedDateColIndex] =
          todayFormattedString; // Записуємо рядок
        // =============================================================

        updatesMadeInOrdersSheet = true; // Mark Orders Sheet for update
      } catch (error) {
        Logger.log(log.onGetTTNDataError(error, rowNumber, TTNNumber));
        if (loopTimeout > 0) Utilities.sleep(loopTimeout);
      }
    }

    if (!updatesMadeInOrdersSheet) {
      Logger.log(
        log.noOrdersToUpdateFound(ordersSheetName, email, subjectOnSuccess)
      );
      getLogsAndSendEmail(email, subjectOnSuccess);
      return;
    }

    // --- Write status updates back to Orders Sheet ---
    try {
      ordersSheetRangeToRead.setValues(ordersSheetValues);
      Logger.log(log.onSheetUpdateSuccess(ordersSheetName));
    } catch (error) {
      Logger.log(log.onSheetUpdateError(error, ordersSheetName));
    }

    if (needsBalanceSheet) {
      if (!rowsForBalanceSheet.length) {
        Logger.log(
          log.noOrdersToUpdateFound(balanceSheetName, email, subjectOnSuccess)
        );
        getLogsAndSendEmail(email, subjectOnSuccess);
        return;
      }

      // --- Write collected data to Balance Sheet ---
      try {
        const balanceRangeToWrite = balanceSheet.getRange(
          balanceSheetLastRow + 1, // Start writing in the next empty row
          balanceSheetConfig.col.total, // 1-based start column (A)
          rowsForBalanceSheet.length, // Number of rows to write
          rowsForBalanceSheet[0].length // Number of columns to write (Total, Date, Descriptions)
        );

        balanceRangeToWrite.setValues(rowsForBalanceSheet);

        rowsForBalanceSheet.forEach((rowForBalanceSheet) =>
          Logger.log(
            `${rowForBalanceSheet[0]} ${rowForBalanceSheet[2]} added to '${balanceSheetName}'`
          )
        );
      } catch (error) {
        Logger.log(log.onSheetUpdateError(error, balanceSheetName));
      }
    }

    getLogsAndSendEmail(email, subjectOnSuccess);
  } catch (error) {
    Logger.log(log.onScriptError(error, scriptName));
    getLogsAndSendEmail(email, subjectOnError);
  }
}
