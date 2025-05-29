function functions() {
  return {
    getSheet(sheetName, config) {
      try {
        const sheet =
          SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);

        if (!sheet) {
          Logger.log(
            `[SHEET_IS_NOT_FOUND] Sheet with name "${sheetName}" not found.`
          );
          return;
        }

        const firstRowToConsider = config.firstDataRow;
        const lastRow = sheet.getLastRow();

        if (lastRow < firstRowToConsider) {
          Logger.log(
            `[SHEET_IS_EMPTY] Sheet: ${sheetName} No data rows to process.`
          );
          return;
        }

        return { sheet, firstRowToConsider, lastRow };
      } catch (error) {
        Logger.log(`Error: in getSheet() function ${error}`);
        return;
      }
    },

    findTTNNumber(description) {
      const npTTN = npFindTTNNumber(description);
      if (npTTN) {
        return {
          TTNNumber: npTTN,
          fetchTTNData: npFetchTTNData,
        };
      }

      const rzTTN = rzFindTTNNumber(description);
      if (rzTTN) {
        return {
          TTNNumber: rzTTN,
          fetchTTNData: rzFetchTTNData,
        };
      }

      return { TTNNumber: null, fetchTTNData: null };
    },

    getLogsAndSendEmail(email, subject) {
      let logMessage = Logger.getLog();
      logMessage = commonLib.cleanLogPrefix(logMessage); // Очищення та форматування логів
      commonLib.sendEmail(email, subject, logMessage);
    },

    paymentAmountIsOk(rowNumber, ttnAmount, sheetPriceValue, cardValue) {
      // on prepay
      if (
        !ttnAmount &&
        (cardValue.toLowerCase().includes("wfp") ||
          cardValue.toLowerCase().includes("prepay") ||
          cardValue.toLowerCase().includes("промоплата"))
      ) {
        return true;
      }

      // if afterpayment is set but it's prepay
      if (
        ttnAmount &&
        (cardValue.toLowerCase().includes("wfp") ||
          cardValue.toLowerCase().includes("prepay") ||
          cardValue.toLowerCase().includes("промоплата"))
      ) {
        Logger.log(
          `Row: ${rowNumber} В таблиці пріпей, але в ттн стоїть післяплата. Якщо пріпей був - прибери післяплату в ттн. TTN Amount: ${ttnAmount} Sheet Price Value: ${sheetPriceValue}`
        );
        return false;
      }

      // Зберігаємо оригінальні значення для логування
      const originalAmount = ttnAmount;
      const originalPriceValue = sheetPriceValue;

      // Прибираємо лише пробіли
      let str = (ttnAmount || "").toString().replace(/\s/g, "");
      let priceStr = (sheetPriceValue || "").toString().replace(/\s/g, "");

      // Перевірка на збіг значень (без пробілів)
      if (str !== priceStr) {
        Logger.log(
          `Row: ${rowNumber} Можлива помилка в сумі оплати: значення не збігаються TTN Amount: ${originalAmount} Sheet Price Value: ${originalPriceValue}`
        );
        return false;
      }

      // Для перевірки кількості цифр — витягуємо лише цифри з amount (без пробілів)
      let digits = str.replace(/\D/g, "");

      if (digits.length === 0) {
        Logger.log(
          `Row: ${rowNumber} Можлива помилка в сумі оплати: сума порожня або не містить цифр TTN Amount: ${originalAmount} Sheet Price Value: ${originalPriceValue}`
        );
        return false;
      }

      if (digits.length > 4) {
        return true;
      }

      if (digits.length < 4) {
        Logger.log(
          `Row: ${rowNumber} Можлива помилка в сумі оплати TTN Amount: ${originalAmount} Sheet Price Value: ${originalPriceValue}`
        );
        return false;
      }

      // digits.length === 4
      if (parseInt(digits[0], 10) < 3) {
        Logger.log(
          `Row: ${rowNumber} Можлива помилка в сумі оплати TTN Amount: ${originalAmount} Sheet Price Value: ${originalPriceValue}`
        );
        return false;
      }

      return true;
    },

    card7423LastTransactionStatusIsOk: (
      rowNumber,
      LastTransactionStatusGM,
      LastCreatedOnTheBasisDocumentType
    ) => {
      if (
        LastTransactionStatusGM === "Видача" &&
        LastCreatedOnTheBasisDocumentType === "RedeliveryGM"
      )
        return true;
      else {
        Logger.log(
          `Row: ${rowNumber} Перевір надходження грошового переказу. 
          LastTransactionStatusGM: ${
            LastTransactionStatusGM || "статус відсутній"
          } 
          LastCreatedOnTheBasisDocumentType: ${
            LastCreatedOnTheBasisDocumentType || "статус відсутній"
          }`
        );
        return false;
      }
    },
  };
}
