function paymentAmountIsOk12345(
  rowNumber,
  ttnAmount,
  sheetPriceValue,
  cardValue
) {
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
      `[WARNING] В таблиці пріпей, але в ттн стоїть післяплата. Якщо пріпей був - прибери післяплату в ттн. TTN Amount: ${ttnAmount} Sheet Price Value: ${sheetPriceValue} Row: ${rowNumber}`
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
      `[WARNING] Можлива помилка в сумі оплати: значення не збігаються TTN Amount: ${originalAmount} Sheet Price Value: ${originalPriceValue} Row: ${rowNumber}`
    );
    return false;
  }

  // Для перевірки кількості цифр — витягуємо лише цифри з amount (без пробілів)
  let digits = str.replace(/\D/g, "");

  if (digits.length === 0) {
    Logger.log(
      `[WARNING] Можлива помилка в сумі оплати: сума порожня або не містить цифр TTN Amount: ${originalAmount} Sheet Price Value: ${originalPriceValue} Row: ${rowNumber}`
    );
    return false;
  }

  if (digits.length > 4) {
    return true;
  }

  if (digits.length < 4) {
    Logger.log(
      `[WARNING] Можлива помилка в сумі оплати TTN Amount: ${originalAmount} Sheet Price Value: ${originalPriceValue} Row: ${rowNumber}`
    );
    return false;
  }

  // digits.length === 4
  if (parseInt(digits[0], 10) < 3) {
    Logger.log(
      `[WARNING] Можлива помилка в сумі оплати TTN Amount: ${originalAmount} Sheet Price Value: ${originalPriceValue} Row: ${rowNumber}`
    );
    return false;
  }

  return true;
}

function card7423LastTransactionStatusIsOk12345(
  rowNumber,
  LastTransactionStatusGM,
  LastCreatedOnTheBasisDocumentType
) {
  if (
    LastTransactionStatusGM === "Видача" &&
    LastCreatedOnTheBasisDocumentType === "RedeliveryGM"
  )
    return true;
  else {
    Logger.log(
      `[WARNING] Перевір надходження грошового переказу. 
        LastTransactionStatusGM: ${
          LastTransactionStatusGM || "статус відсутній"
        } 
        LastCreatedOnTheBasisDocumentType: ${
          LastCreatedOnTheBasisDocumentType || "статус відсутній"
        } Row: ${rowNumber}`
    );
    return false;
  }
}
