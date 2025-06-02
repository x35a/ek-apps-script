function process1048OrdersTest() {
  let config = processOrdersConfig();
  config = {
    ...config,
    scriptName: "process 1048 Orders",
    cardValidator: function (card) {
      return typeof card === "string" && !card.includes("7423");
    },
    needsBalanceSheet: false,
    card7423LastTransactionStatusIsOk: () => {
      return true;
    },
  };
  processOrders(config);
}

function process7423OrdersTest() {
  let config = processOrdersConfig();
  config = {
    ...config,
    scriptName: "process 7423 Orders",
    cardValidator: function (card) {
      return typeof card === "string" && card.includes("7423");
    },
    needsBalanceSheet: true,
    card7423LastTransactionStatusIsOk: card7423LastTransactionStatusIsOk,
  };
  processOrders(config);
}

function findLongStorageOrders() {
  let config = processOrdersConfig();
  config = {
    ...config,
    scriptName: "Find Long Storage Orders",
    cardValidator: function (card) {
      return true;
    },
    needsBalanceSheet: false,
    card7423LastTransactionStatusIsOk: () => {
      return true;
    },
    findLongStorageOrders: true,
  };
  processOrders(config);
}