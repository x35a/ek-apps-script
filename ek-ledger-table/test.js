function process1048OrdersTest() {
  let config = processOrdersConfig();
  config = {
    ...config,
    ordersSheet: {
      ...config.ordersSheet,
      name: "orderstest",
    },
    balanceSheet: {
      ...config.balanceSheet,
      name: "balancetest",
    },
    scriptName: "Process 1048 Orders test",
    cardValidator: (card) => {
      return typeof card === "string" && !card.includes("7423");
    },
    processShippedOrders: true,
    targetOrderStatus: config.orderStatus.shipped,
  };
  processOrders(config);
}

function process7423OrdersTest() {
  let config = processOrdersConfig();
  config = {
    ...config,
    ordersSheet: {
      ...config.ordersSheet,
      name: "orderstest",
    },
    balanceSheet: {
      ...config.balanceSheet,
      name: "balancetest",
    },
    scriptName: "Process 7423 Orders test",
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

function processInProgressOrdersTest() {
  let config = processOrdersConfig();
  config = {
    ...config,
    ordersSheet: {
      ...config.ordersSheet,
      name: "orderstest",
    },
    balanceSheet: {
      ...config.balanceSheet,
      name: "balancetest",
    },
    scriptName: "Process In Progress Orders test",
    processInProgressOrders: true,
    targetOrderStatus: config.orderStatus.inProgress,
  };
  processOrders(config);
}

function findLongStorageOrdersTest() {
  let config = processOrdersConfig();
  config = {
    ...config,
    ordersSheet: {
      ...config.ordersSheet,
      name: "orderstest",
    },
    balanceSheet: {
      ...config.balanceSheet,
      name: "balancetest",
    },
    scriptName: "Find Long Storage Orders test",
    findLongStorageOrders: true,
    targetOrderStatus: config.orderStatus.shipped,
  };
  processOrders(config);
}
