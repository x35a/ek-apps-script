function process1048OrdersTest() {
  let config = getConfig().createNew(getConfig().cardPattern.card1048);
  config = {
    ...config,
    ordersSheet: {
      ...config.ordersSheet,
      name: "orderstest"
    },
    balanceSheet: {
      ...config.balanceSheet,
      name: "balancetest"
    }
  };
  processOrders(config);
}

// function process7423Orders() {
//   const config = getConfig().createNew(getConfig().cardPattern.card7423);
//   processOrders(config);
// }
