function process1048Orders() {
  let config = processOrdersConfig();
  config = {
    ...config,
    scriptName: "process 1048 Orders",
    cardValidator: function (card) {
      return typeof card === "string" && !card.includes("7423");
    },
  };
  processOrders(config);
}

function process7423Orders() {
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
    findLongStorageOrders: true,
  };
  processOrders(config);
}