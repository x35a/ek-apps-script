function findTTNNumber12345(description) {
  const carrier = { np: false, rz: false };

  const npTTN = npFindTTNNumber12345(description);
  if (npTTN) {
    return {
      TTNNumber: npTTN,
      fetchTTNData: npFetchTTNData12345,
      carrierIs: { ...carrier, np: true },
    };
  }

  const rzTTN = rzFindTTNNumber12345(description);
  if (rzTTN) {
    return {
      TTNNumber: rzTTN,
      fetchTTNData: rzFetchTTNData12345,
      carrierIs: { ...carrier, rz: true },
    };
  }

  return { TTNNumber: null, fetchTTNData: null, carrierIs: null };
}

function tryFetchTTNData(TTNNumber, fetchTTNData, loopTimeout, rowNumber) {
  let TTNData;

  try {
    TTNData = fetchTTNData(TTNNumber);
    if (loopTimeout > 0) Utilities.sleep(loopTimeout);
  } catch (error) {
    Logger.log(
      `[ERROR] TTN fetch has faild. ${error} TTN: ${TTNNumber} Row: ${rowNumber}`
    );
    if (loopTimeout > 0) Utilities.sleep(loopTimeout);
    return false;
  }

  if (!TTNData) {
    Logger.log(
      `[WARNING] TTN data is null. Probably one of the Fetch functions have failed. TTN: ${TTNNumber} Row: ${rowNumber}`
    );
    return false;
  }

  return TTNData;
}

function probablyOrderIsNotShipped(
  TTNStatusCode,
  rzTTNDepartureDate,
  TTNStatusName,
  TTNNumber,
  rowNumber,
  carrierIs
) {
  // Logger.log(
  //   `TTNStatusCode: ${TTNStatusCode} rzTTNDepartureDate ${rzTTNDepartureDate} TTN: ${TTNNumber} Row: ${rowNumber}`
  // );
  // console.log(carrierIs);

  const logText = `[WARNING] Order table status is 'shipped' but TTN status is different. ${TTNStatusName} TTN Status Code: ${TTNStatusCode} TTN: ${TTNNumber} Row: ${rowNumber}`;

  if (carrierIs.np && npTTNStatusIsCreatedOrDeletedOrUndefined(TTNStatusCode)) {
    Logger.log(logText);
    return true;
  }
  if (carrierIs.rz && !rzTTNIsShipped12345(rzTTNDepartureDate)) {
    Logger.log(logText);
    return true;
  }
  return false;
}

function TTNNumberIsOk(TTNNumber, description, rowNumber) {
  if (!TTNNumber) {
    Logger.log(
      `[WARNING] TTN number is not found. Cell description: "${description}" Row: ${rowNumber}`
    );
    return false;
  }
  return true;
}

function fetchTTNDataIsOk(fetchTTNData, rowNumber) {
  if (!fetchTTNData) {
    Logger.log(
      `[WARNING] TTN FETCH function is null. Fetch function: ${fetchTTNData} Row: ${rowNumber}`
    );
    return false;
  }
  return true;
}
