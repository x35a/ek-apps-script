function process7423Orders() {
  const email = "ros.g6w@gmail.com";
  let subject = "✅ Скрипт process7423Orders виконано успішно";
  let logMessage = "";

  try {
    const ordersSheetName = 'orders';
    const balanceSheetName = 'balance';

    const ordersSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ordersSheetName);
    const balanceSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(balanceSheetName);

    if (!ordersSheet) {
      Logger.log(`Error: Sheet with name "${ordersSheetName}" not found.`);
      return;
    }
    if (!balanceSheet) {
      Logger.log(`Error: Sheet with name "${balanceSheetName}" not found.`);
      return;
    }

    // --- Orders Sheet Column Indices (0-based for array) ---
    const ordersSheetFirstDataRow = 2; // Skip header row
    const ordersSheetDescriptionColIndex = 0; // Column A
    const ordersSheetPriceColIndex = 1;       // Column B
    const ordersSheetCardColIndex = 6;         // Column G
    const ordersSheetStatusColIndex = 7;       // Column H
    const ordersSheetStatusUpdatedDateColIndex = 10; // Column K (1-based 11 -> 0-based 10)
    // Reading up to Column K (11 columns starting from A) includes all needed cols.
    const ordersSheetRangeToRead = ordersSheet.getRange(
      ordersSheetFirstDataRow,
      ordersSheetDescriptionColIndex + 1, // 1-based start column (A)
      ordersSheet.getLastRow() - ordersSheetFirstDataRow + 1,
      11 // Read 11 columns (A through K)
    );
    const ordersSheetValues = ordersSheetRangeToRead.getValues();

    // --- Balance Sheet Column Indices (0-based for array) ---
    // Based on screenshot: Total (A), Date (B), Description (C)
    const balanceTotalColIndex = 0;     // Column A
    const balanceDateColIndex = 1;      // Column B
    const balanceDescriptionColIndex = 2; // Column C
    const balanceHeaderRow = 1; // Assuming balance sheet has a header row


    const ttnRegex = /\b(20\d{12})\b/; // TTN regex
    const loopTimeout = 1000; // Delay between API calls (ms)

    const today = new Date(); // Отримуємо об'єкт дати один раз
     // === ДОДАНО: Отримуємо часовий пояс таблиці для форматування дати ===
     const spreadsheetTimeZone = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
     // ===================================================================


    const rowsForBalanceSheet = [];
    let updatesMadeInOrdersSheet = false;

    // Logger.log(`Processing ordersSheet rows from ${ordersSheetFirstDataRow} to ${ordersSheet.getLastRow()}`);

    // Iterate over the rows read from Orders Sheet
    for (let i = 0; i < ordersSheetValues.length; i++) {
      const row = ordersSheetValues[i];
      const currentStatus = row[ordersSheetStatusColIndex];
      const description = row[ordersSheetDescriptionColIndex];
      const cardValue = row[ordersSheetCardColIndex];
      const priceValue = row[ordersSheetPriceColIndex];
      const ordersSheetRowNumber = i + ordersSheetFirstDataRow; // Actual row number in Orders Sheet

      const cardString = String(cardValue);

      // 1. Filter based on Status AND Card containing '7423'
      if (currentStatus && typeof currentStatus === 'string' && currentStatus.toLowerCase() === 'shipped' &&
          cardString.includes('7423')) { // Condition is includes('7423')

          // Logger.log(`Orders Sheet Row ${ordersSheetRowNumber}: Status is 'shipped' and Card ('${cardString}') contains '7423'. Processing...`);

          // 2. Extract TTN
          if (description && typeof description === 'string') {
              const match = description.match(ttnRegex);

              if (match && match[1]) {
                const ttn = match[1];
                // Logger.log(`Orders Sheet Row ${ordersSheetRowNumber}: Extracted TTN: ${ttn}`);
                Logger.log(`TTN: ${ttn} Row: ${ordersSheetRowNumber}`);

                try {
                  // 3. Call API
                  const {statusCode: ttnStatusCode, status: ttnStatus} = getTTNStatus(ttn); // <-- Calls your function

                  // Add delay after API call regardless of status
                  if (loopTimeout > 0) {
                     // Logger.log(`Pausing for ${loopTimeout} ms...`); // Uncomment for detailed logs
                     Utilities.sleep(loopTimeout);
                  }

                  // 4. Check API Status
                  if (typeof ttnStatusCode === 'string' && (ttnStatusCode === '9' || ttnStatusCode === '10' || ttnStatusCode === '11')) {
                    // Logger.log(`Orders Sheet Row ${ordersSheetRowNumber}: TTN ${ttn} has finished status '${ttnStatus}'. Marking as processed.`);
                    Logger.log(ttnStatus);

                    // 5., 6., 7. Collect data for Balance Sheet
                    rowsForBalanceSheet.push([
                      priceValue, // Total (Column A in Balance)
                      today, // <-- Тут все ще записується об'єкт Date для Balance Sheet
                      `auto_script ${ttn}` // Descriptions (Column C in Balance)
                    ]);

                    // Update Status in Orders Sheet values array
                    ordersSheetValues[i][ordersSheetStatusColIndex] = 'done';
                    // === ЗАСТОСОВУЄМО ФОРМАТУВАННЯ ДАТИ В РЯДОК ДЛЯ Orders Sheet ===
                    const todayFormattedString = Utilities.formatDate(today, spreadsheetTimeZone, "dd/MM/yyyy"); // Форматуємо дату
                    ordersSheetValues[i][ordersSheetStatusUpdatedDateColIndex] = todayFormattedString; // Записуємо рядок
                    // =============================================================

                    updatesMadeInOrdersSheet = true; // Mark Orders Sheet for update

                  } else {
                     if (ttnStatusCode !== null && ttnStatusCode !== undefined) {
                        // Logger.log(`Orders Sheet Row ${ordersSheetRowNumber}: TTN ${ttn} has string status '${ttnStatus}'. Not a finished status. Skipping update.`);
                        Logger.log(ttnStatus);
                     } else {
                        // Logger.log(`Orders Sheet Row ${ordersSheetRowNumber}: getTTNStatus for TTN ${ttn} returned null/undefined (API error?). Skipping update.`);
                        Logger.log(`StatusCode null/undefined: ${ttnStatusCode}`);
                     }
                  }

                } catch (e) {
                  Logger.log(`Orders Sheet Row ${ordersSheetRowNumber}: Error calling getTTNStatus for TTN ${ttn}: ${e}`);
                  // Пауза навіть після помилки API
                   if (loopTimeout > 0) {
                     // Logger.log(`Pausing after API error for ${loopTimeout} ms...`); // Uncomment for detailed logs
                     Utilities.sleep(loopTimeout);
                   }
                }

              } else {
                 Logger.log(`Orders Sheet Row ${ordersSheetRowNumber}: Status 'shipped' and Card contains '7423', but no TTN (20...) found in description: "${description}"`);
              }
          } else {
             Logger.log(`Orders Sheet Row ${ordersSheetRowNumber}: Status 'shipped' and Card contains '7423', but description is empty or not a string.`);
          }
      } else {
          // Логування пропущених рядків (опціонально)
          // ...
      }
    }

    // --- Write collected data to Balance Sheet ---
     // У Balance Sheet все ще записуємо об'єкт Date (що спрацьовує без фільтра)
    if (rowsForBalanceSheet.length > 0) {
        // Logger.log(`Found ${rowsForBalanceSheet.length} orders to add to '${balanceSheetName}'.`);
        try {
            const balanceLastRow = balanceSheet.getLastRow();
            const balanceRangeToWrite = balanceSheet.getRange(
              balanceLastRow + 1, // Start writing in the next empty row
              balanceTotalColIndex + 1, // 1-based start column (A)
              rowsForBalanceSheet.length, // Number of rows to write
              rowsForBalanceSheet[0].length // Number of columns to write (Total, Date, Descriptions)
            );
            balanceRangeToWrite.setValues(rowsForBalanceSheet);
            // Logger.log(`Successfully added ${rowsForBalanceSheet.length} rows to '${balanceSheetName}'.`);
            rowsForBalanceSheet.forEach(rowForBalanceSheet => Logger.log(`${rowForBalanceSheet[0]} ${rowForBalanceSheet[2]} added to '${balanceSheetName}'`))
        } catch (e) {
            Logger.log(`Error writing data to '${balanceSheetName}': ${e}`);
        }
    } else {
        Logger.log(`No orders found that met all criteria to be added to '${balanceSheetName}'.`);
    }

    // --- Write status updates back to Orders Sheet ---
     // Тут записуємо змінений масив ordersSheetValues, який тепер містить форматовані рядки дат
    if (updatesMadeInOrdersSheet) {
        // Logger.log(`Found orders in '${ordersSheetName}' that need status and date update to 'done'.`);
        try {
            ordersSheetRangeToRead.setValues(ordersSheetValues);
            Logger.log(`Successfully updated statuses and dates in '${ordersSheetName}'.`);
             // Явне форматування колонки тут вже не потрібне, оскільки записуємо рядок

        } catch (e) {
            Logger.log(`Error writing status updates back to '${ordersSheetName}': ${e}`);
        }
    } else {
        Logger.log(`No orders in '${ordersSheetName}' needed status update to 'done'.`);
    }

  } catch (error) {
    subject = "❌ Помилка у скрипті process7423Orders";
    Logger.log("❌ Загальна помилка: " + error);
  }

  // Отримуємо всі логи та надсилаємо результат на пошту
  logMessage = Logger.getLog();
  logMessage = common.cleanLogPrefix(logMessage); // Очищення та форматування логів
  common.sendEmail(email, subject, logMessage);
}

// --- getTTNStatus Function ---
// (Переконайтеся, що ця функція доступна і читає ключ з PropertiesService)
// ... ваш код getTTNStatus ...

// --- setNovaPoshtaApiKey Helper Function (для одноразового запуску) ---
// ... ваш код setNovaPoshtaApiKey ...