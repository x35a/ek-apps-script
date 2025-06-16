function processOrders(config) {
  const {
    scriptName,
    orderStatus,
    email,
    loopTimeout,
    ordersSheet: ordersSheetConfig,
    balanceSheet: balanceSheetConfig,
    needsBalanceSheet,
    cardValidator,
    card7423LastTransactionStatusIsOk,
    findLongStorageOrders,
    processShippedOrders,
    processInProgressOrders,
    targetOrderStatus,
  } = config;

  const noSheetUpdatesMessage = (sheetName) =>
    `NO UPDATES REQUIRED IN '${sheetName}'`;
  const sheetUpdateErrorMessage = (error, sheetName) =>
    `[SHEET_UPDATE_ERROR] Error writing values to '${sheetName}': ${error}`;

  try {
    const ordersSheetName = ordersSheetConfig.name;
    const balanceSheetName = balanceSheetConfig.name;
    const emailSubjectOnSuccess = `✅ ${scriptName} виконано успішно`;
    const emailSubjectOnError = `❌ Помилка у скрипті ${scriptName}`;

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
      getLogsAndSendEmail(email, emailSubjectOnError);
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
      const currentOrderStatus = row[ordersSheetStatusColIndex];
      const description = row[ordersSheetDescriptionColIndex];
      const cardValue = row[ordersSheetCardColIndex];
      const priceValue = row[ordersSheetPriceColIndex];
      const rowNumber = i + ordersSheetFirstRowToConsider; // Actual row number in Orders Sheet
      // const cardString = String(cardValue);

      if (
        !currentOrderStatus ||
        typeof currentOrderStatus !== "string" ||
        currentOrderStatus !== targetOrderStatus
      )
        continue;

      if (cardValidator && !cardValidator(cardValue)) continue;

      if (!description || typeof description !== "string") {
        Logger.log(
          `[DESCRIPTION_IS_NOT_OK] Row: ${rowNumber} Description is empty or not a string: "${description}"`
        );
        continue;
      }

      const { TTNNumber, fetchTTNData } = findTTNNumber(description);

      if (!TTNNumber) {
        Logger.log(
          `[TTN_NUMBER_IS_NOT_FOUND] Row: ${rowNumber} Description: "${description}"`
        );
        continue;
      }
      if (!fetchTTNData) {
        Logger.log(
          `[TTN_FETCH_FUNCTION_IS_NULL] Row: ${rowNumber} Fetch function: ${fetchTTNData}`
        );
        continue;
      }

      try {
        const TTNData = fetchTTNData(TTNNumber);

        if (loopTimeout > 0) Utilities.sleep(loopTimeout);

        if (!TTNData) {
          Logger.log(
            `[TTN_DATA_IS_NULL] Row: ${rowNumber} TTN: ${TTNNumber} Probably one of the Fetch functions have failed`
          );
          continue;
        }

        if (findLongStorageOrders) {
          if (!TTNData.TTNActualDeliveryDate) continue;

          const daysSinceDelivery = countDaysSinceTTNDeliveryDate(
            TTNData.TTNActualDeliveryDate
          );
          if (daysSinceDelivery > 3) {
            Logger.log(
              `${daysSinceDelivery} days since delivery Row: ${rowNumber} TTN: ${TTNNumber}`
            );
          }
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

        // keep it before paymentAmountIsOk function
        // reason: np privat person ttn has no payment amount data before it's shipped therefore it can't pass paymentAmountIsOk check
        // keep it before row log
        // reason: print only shipped orders with inprogress status
        if (
          processInProgressOrders &&
          !npTTNIsShipped(TTNStatusCode) &&
          !rzTTNIsShipped(rzTTNDepartureDate)
        ) {
          continue;
        }

        Logger.log(
          `${TTNStatusName} - Row: ${rowNumber} - TTN: ${TTNNumber} - TTN Status Code: ${TTNStatusCode} - Card: ${cardValue}`
        );

        if (!TTNStatusCode) {
          Logger.log(
            `[STATUS_CODE_IS_NOT_OK] TTNStatusCode: ${TTNStatusCode} Row: ${rowNumber} TTN: ${TTNNumber}`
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
        )
          continue;

        if (
          processShippedOrders &&
          !npTTNIsReceived(TTNStatusCode) &&
          !rzTTNIsReceived(TTNStatusCode)
        ) {
          continue;
        }

        if (
          card7423LastTransactionStatusIsOk &&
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
        if (processShippedOrders) {
          ordersSheetValues[i][ordersSheetStatusColIndex] = orderStatus.done;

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
        }

        if (processInProgressOrders) {
          ordersSheetValues[i][ordersSheetStatusColIndex] = orderStatus.shipped;
          Logger.log(
            `Status updated: "in progress" to "shipped" Row: ${rowNumber} TTN: ${TTNNumber}`
          );
          updatesMadeInOrdersSheet = true; // Mark Orders Sheet for update
        }
      } catch (error) {
        Logger.log(
          `[TTN_DATA_FETCH_ERROR]: ${error} Row: ${rowNumber} TTN: ${TTNNumber}`
        );
        if (loopTimeout > 0) Utilities.sleep(loopTimeout);
      }
    }

    if (!updatesMadeInOrdersSheet) {
      Logger.log(noSheetUpdatesMessage(ordersSheetName));
      getLogsAndSendEmail(email, emailSubjectOnSuccess);
      return;
    }

    // --- Write status updates back to Orders Sheet ---
    try {
      ordersSheetRangeToRead.setValues(ordersSheetValues);
      Logger.log(
        `SUCCESSFULLY UPDATED STATUSES AND DATES IN '${ordersSheetName}'.`
      );
    } catch (error) {
      Logger.log(sheetUpdateErrorMessage(error, ordersSheetName));
    }

    if (needsBalanceSheet) {
      if (!rowsForBalanceSheet.length) {
        Logger.log(noSheetUpdatesMessage(balanceSheetName));
        getLogsAndSendEmail(email, emailSubjectOnSuccess);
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
            `${rowForBalanceSheet[0]} ${rowForBalanceSheet[2]} ADDED TO '${balanceSheetName}'`
          )
        );
      } catch (error) {
        Logger.log(sheetUpdateErrorMessage(error, balanceSheetName));
      }
    }

    getLogsAndSendEmail(email, emailSubjectOnSuccess);
  } catch (error) {
    Logger.log(
      `❌ Загальна помилка: Скрипт ${scriptName} виконано з помилкою ${error}`
    );
    getLogsAndSendEmail(email, emailSubjectOnError);
  }
}
