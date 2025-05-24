function functions() {
  return {
    getSheet(sheetName, config) {
      try {
        const sheet =
          SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);

        if (!sheet) {
          Logger.log(config.log.sheetNotFound(sheetName));
          return;
        }

        const firstRowToConsider = config.firstDataRow;
        const lastRow = sheet.getLastRow();

        if (lastRow < firstRowToConsider) {
          Logger.log(config.log.isEmptySheet(sheetName));
          return;
        }

        return { sheet, firstRowToConsider, lastRow };
      } catch (error) {
        Logger.log(`Error: in getSheet() function ${error}`);
        return;
      }
    },

    // TODO remove findNpTtnNumber later
    findNpTtnNumber(description) {
      const ttnRegex = /\b(20\d{12})\b/;
      const match = description.match(ttnRegex);
      return match ? match[1] : null;
    },

    findTTNNumber (description) {
      const npTTNRegex = /\b(20\d{12})\b/;
      const rzTTNRegex = /\b(10\d{10})\b/;
      const npTTNMatch = description.match(npTTNRegex);
      const rzTTNMatch = description.match(rzTTNRegex);
      const TTNNumber = npTTNMatch ? npTTNMatch[1] : rzTTNMatch ? rzTTNMatch[1] : null;
      const fetchTTNData = npTTNMatch ? npFetchTTNData : rzTTNMatch ? rzFetchTTNData : null;
      return {TTNNumber, fetchTTNData};
    },

    getLogsAndSendEmail(email, subject) {
      let logMessage = Logger.getLog();
      logMessage = commonLib.cleanLogPrefix(logMessage); // Очищення та форматування логів
      commonLib.sendEmail(email, subject, logMessage);
    },

    // TODO remove getTTNData later
    getTTNData(ttn) {
      // api can return ttn data which is not belong to this np account.

      const API_URL = "https://api.novaposhta.ua/v2.0/json/";
      const scriptProperties = PropertiesService.getScriptProperties();
      const apiKey = scriptProperties.getProperty("NOVA_POSHTA_API_KEY");
      const data = {
        apiKey: apiKey,
        modelName: "TrackingDocumentGeneral",
        calledMethod: "getStatusDocuments",
        methodProperties: {
          Documents: [
            {
              DocumentNumber: ttn,
              Phone: "380968945141",
            },
          ],
        },
      };

      try {
        const response = UrlFetchApp.fetch(API_URL, {
          method: "POST",
          contentType: "application/json",
          payload: JSON.stringify(data),
          muteHttpExceptions: true,
        });

        const resultText = response.getContentText();
        const resultObject = JSON.parse(resultText);

        if (!resultObject.success) {
          Logger.log(`Nova Poshta API returned {success: false}`);
          Logger.log(
            `API Error: ${
              resultObject.errors
                ? resultObject.errors.join(", ")
                : "Unknown error"
            }`
          );
          return null;
        }

        if (!resultObject.data || resultObject.data.length === 0) {
          Logger.log("Nova Poshta API returned no data");
          return null;
        }

        if (resultObject.warnings.length || resultObject.warningCodes.length) {
          Logger.log(`warnings: ${resultObject.warnings.join(", ")}`);
          Logger.log(`warningCodes: ${resultObject.warningCodes.join(", ")}`);
        }

        if (resultObject.info.length || resultObject.infoCodes.length) {
          Logger.log(`info: ${resultObject.info.join(", ")}`);
          Logger.log(`infoCodes: ${resultObject.infoCodes.join(", ")}`);
        }

        const statusCode = resultObject.data[0].StatusCode;
        const status = resultObject.data[0].Status;
        const AfterpaymentOnGoodsCost =
          resultObject.data[0].AfterpaymentOnGoodsCost; // fop afterpayment
        const LastAmountTransferGM = resultObject.data[0].LastAmountTransferGM; // privat person afterpayment
        const LastTransactionStatusGM =
          resultObject.data[0].LastTransactionStatusGM;
        const LastCreatedOnTheBasisDocumentType =
          resultObject.data[0].LastCreatedOnTheBasisDocumentType;

        return {
          statusCode,
          status,
          AfterpaymentOnGoodsCost,
          LastAmountTransferGM,
          LastTransactionStatusGM,
          LastCreatedOnTheBasisDocumentType,
        };
      } catch (error) {
        Logger.log(`Fetch Error: ${error.message}`);
        return null;
      }
    },

    paymentAmountIsOk(rowNumber, ttnAmount, sheetPriceValue, cardValue) {
      // Special cases for empty ttnAmount
      if (
        !ttnAmount &&
        (cardValue.toLowerCase().includes("wfp") ||
          cardValue.toLowerCase().includes("prepay") ||
          cardValue.toLowerCase().includes("промоплата"))
      ) {
        return true;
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
          `Row: ${rowNumber} Можлива помилка в сумі оплати: значення не збігаються (ttnAmount: "${originalAmount}", sheetPriceValue: "${originalPriceValue}")`
        );
        return false;
      }

      // Для перевірки кількості цифр — витягуємо лише цифри з amount (без пробілів)
      let digits = str.replace(/\D/g, "");

      if (digits.length === 0) {
        Logger.log(
          `Row: ${rowNumber} Можлива помилка в сумі оплати: сума порожня або не містить цифр (ttnAmount: "${originalAmount}")`
        );
        return false;
      }

      if (digits.length > 4) {
        return true;
      }

      if (digits.length < 4) {
        Logger.log(
          `Row: ${rowNumber} Можлива помилка в сумі оплати ttnAmount: ${originalAmount}`
        );
        return false;
      }

      // digits.length === 4
      if (parseInt(digits[0], 10) < 3) {
        Logger.log(
          `Row: ${rowNumber} Можлива помилка в сумі оплати ttnAmount: ${originalAmount}`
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
