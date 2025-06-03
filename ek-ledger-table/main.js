function process1048Orders() {
  let config = processOrdersConfig();
  config = {
    ...config,
    scriptName: "Process 1048 Orders",
    cardValidator: (card) => {
      return typeof card === "string" && !card.includes("7423");
    },
    processShippedOrders: true,
    targetOrderStatus: config.orderStatus.shipped,
  };
  processOrders(config);
}

function process7423Orders() {
  let config = processOrdersConfig();
  config = {
    ...config,
    scriptName: "Process 7423 Orders",
    cardValidator: (card) => {
      return typeof card === "string" && card.includes("7423");
    },
    needsBalanceSheet: true,
    card7423LastTransactionStatusIsOk: card7423LastTransactionStatusIsOk,
    processShippedOrders: true,
    targetOrderStatus: config.orderStatus.shipped,
  };
  processOrders(config);
}

function processInProgressOrders() {
  let config = processOrdersConfig();
  config = {
    ...config,
    scriptName: "Process In Progress Orders",
    processInProgressOrders: true,
    targetOrderStatus: config.orderStatus.inProgress,
  };
  processOrders(config);
}

function findLongStorageOrders() {
  let config = processOrdersConfig();
  config = {
    ...config,
    scriptName: "Find Long Storage Orders",
    findLongStorageOrders: true,
    targetOrderStatus: config.orderStatus.shipped,
  };
  processOrders(config);
}
