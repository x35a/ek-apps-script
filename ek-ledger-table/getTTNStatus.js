function getTTNStatus(ttn) {
  // api can return ttn data which is not belong to this np account.

  const API_URL = "https://api.novaposhta.ua/v2.0/json/";
  const scriptProperties = PropertiesService.getScriptProperties();
  const apiKey = scriptProperties.getProperty('NOVA_POSHTA_API_KEY');
  const data = {
    "apiKey": apiKey,
    "modelName": "TrackingDocumentGeneral",
    "calledMethod": "getStatusDocuments",
    "methodProperties": {
      "Documents": [
        {
          "DocumentNumber": ttn, 
          "Phone": "380968945141"
        }
      ]
    }
  }

  try {
    const response = UrlFetchApp.fetch(API_URL, {
      method: "POST",
      contentType: "application/json",
      payload: JSON.stringify(data),
      muteHttpExceptions: true
    });

    const resultText = response.getContentText();
    const resultObject = JSON.parse(resultText);

    if (!resultObject.success) {
      console.error(`Nova Poshta API returned {success: false}`);
      console.error(`API Error: ${resultObject.errors ? resultObject.errors.join(', ') : 'Unknown error'}`);
      return null;
    }

    if (!resultObject.data || resultObject.data.length === 0) {
      console.error("Nova Poshta API returned no data");
      return null;
    }

    if (resultObject.warnings.length || resultObject.warningCodes.length) {
      console.warn(`warnings: ${resultObject.warnings.join(', ')}`);
      console.warn(`warningCodes: ${resultObject.warningCodes.join(', ')}`);
    }
    
    if (resultObject.info.length || resultObject.infoCodes.length) {
      console.info(`info: ${resultObject.info.join(', ')}`);
      console.info(`infoCodes: ${resultObject.infoCodes.join(', ')}`);
    }

    const statusCode = resultObject.data[0].StatusCode;
    const status = resultObject.data[0].Status;
    // console.info('statusCode', statusCode);
    // console.info('status', status);
    return { statusCode, status };

  } catch (error) {
    console.error(`Fetch Error: ${error.message}`);
    return null;
  }
}