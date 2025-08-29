function npFindTTNNumber12345(description) {
  const ttnRegex = /\b(20\d{12})\b/;
  const match = description.match(ttnRegex);
  return match ? match[1] : null;
}

// np statuses https://developers.novaposhta.ua/view/model/a99d2f28-8512-11ec-8ced-005056b2dbe1/method/a9ae7bc9-8512-11ec-8ced-005056b2dbe1

function npTTNIsReceived12345(TTNStatusCode) {
  TTNStatusCode = String(TTNStatusCode);
  const receivedStatuses = ["9", "10", "11"];
  return receivedStatuses.includes(TTNStatusCode);
}

function npTTNStatusIsCreatedOrDeletedOrUndefined(TTNStatusCode) {
  TTNStatusCode = String(TTNStatusCode);
  const statuses = [
    "1", // created
    "2", // deleted
    "3", // undefined
  ];
  return statuses.includes(TTNStatusCode);
}

function npTTNhasShippingStatus12345(TTNStatusCode) {
  TTNStatusCode = String(TTNStatusCode);
  const shippedStatuses = [
    "4",
    "41",
    "5",
    "6",
    "7",
    "8",
    "12",
    "101",
    "104",
    "112",
  ];
  return shippedStatuses.includes(TTNStatusCode);
}

function npFetchTTNData12345(TTNNumber) {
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
          DocumentNumber: TTNNumber,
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
          resultObject.errors ? resultObject.errors.join(", ") : "Unknown error"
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
    const ActualDeliveryDate = resultObject.data[0].ActualDeliveryDate;

    return {
      TTNStatusCode: statusCode, // type String
      TTNStatusName: status, // type String
      TTNAfterpaymentAmount: AfterpaymentOnGoodsCost || LastAmountTransferGM, // type Number
      npTTNLastTransactionStatusGM: LastTransactionStatusGM, // type String
      npTTNLastCreatedOnTheBasisDocumentType: LastCreatedOnTheBasisDocumentType, // type String
      TTNActualDeliveryDate: ActualDeliveryDate, // type String
    };
  } catch (error) {
    Logger.log(`Fetch Error: ${error.message}`);
    return null;
  }
}
