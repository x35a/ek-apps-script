// TODO errors and exception handling
// TODO return null on error, look at npFetchTTNData

function rzFindTTNNumber(description) {
  const ttnRegex = /\b(10\d{10})\b/;
  const match = description.match(ttnRegex);
  return match ? match[1] : null;
}

function rzTTNIsReceived(TTNStatusCode) {
  TTNStatusCode = String(TTNStatusCode);
  const receivedStatuses = ["60030"];
  return receivedStatuses.includes(TTNStatusCode);
}

function rzTTNIsShipped(rzTTNDepartureDate, rowNumber, TTNNumber) {
  Logger.log(
    `rzTTNDepartureDate ${rzTTNDepartureDate} Row: ${rowNumber} TTN: ${TTNNumber}`
  ); // TODO debug purpose, remove later
  return !!rzTTNDepartureDate;
}

function rzFetchTTNData(TTNNumber) {
  const apiUrl = "https://rz-delivery-octopus.rozetka.ua";
  const { access_token, refresh_token } = rzLogin(apiUrl);
  const { cost, last_status, last_status_name, delivery_date, departure_date } =
    rzTrackId(apiUrl, TTNNumber, access_token); // '101208868584'
  // Logger.log(`rz ${TTNNumber} ${cost} ${last_status} ${last_status_name}`);
  // console.log(`cost type ${typeof cost}`);
  // console.log(`last_status type ${typeof last_status}`);
  return {
    TTNAfterpaymentAmount: cost, // type Number // afterpayment
    TTNStatusCode: last_status, // type Number
    TTNStatusName: last_status_name, // type String
    TTNActualDeliveryDate: delivery_date, // type String
    rzTTNDepartureDate: departure_date, // type String
  };
}

function rzLogin(apiUrl) {
  const loginApiMethodUrl = `${apiUrl}/api/auth/login`;
  const scriptProperties = PropertiesService.getScriptProperties();
  const requestBody = {
    phone: scriptProperties.getProperty("RZ_DELIVERY_PHONE"),
    password: scriptProperties.getProperty("RZ_DELIVERY_PASS"),
  };

  const response = UrlFetchApp.fetch(loginApiMethodUrl, {
    method: "POST",
    contentType: "application/json",
    payload: JSON.stringify(requestBody),
    muteHttpExceptions: true,
  });

  const responseCode = response.getResponseCode();
  // console.log(`rzLogin responseCode ${responseCode}`);
  const resultText = response.getContentText();
  const resultObject = JSON.parse(resultText);
  const access_token = resultObject.access_token;
  const refresh_token = resultObject.refresh_token;

  return { access_token, refresh_token };
}

function rzTrackId(apiUrl, ttnNumber, access_token) {
  const trackIdMethodUrl = `${apiUrl}/api/track/${ttnNumber}`;
  const response = UrlFetchApp.fetch(trackIdMethodUrl, {
    method: "GET",
    contentType: "application/json",
    headers: {
      accept: "application/json",
      Authorization: `Bearer ${access_token}`,
    },
    muteHttpExceptions: true,
  });

  const responseCode = response.getResponseCode();
  // console.log(`rzTrackId responseCode ${responseCode}`);
  const resultText = response.getContentText();
  const resultObject = JSON.parse(resultText);
  const cost = resultObject.data.cost;
  const last_status = resultObject.data.last_status;
  const last_status_name = resultObject.data.last_status_name;
  const delivery_date = resultObject.data.delivery_date;
  const departure_date = resultObject.data.departure_date;

  return { cost, last_status, last_status_name, delivery_date, departure_date };
}
