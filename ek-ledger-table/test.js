function process1048OrdersTest() {
  const { cardPattern, createNew } = processOrdersConfig();
  let config = createNew(cardPattern.card1048);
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
  };
  processOrders(config);
}

// function process7423OrdersTest() {
//   const {cardPattern, createNew} = processOrdersConfig();
//   let config = createNew(cardPattern.card7423);
//   config = {
//     ...config,
//     ordersSheet: {
//       ...config.ordersSheet,
//       name: "orderstest"
//     },
//     balanceSheet: {
//       ...config.balanceSheet,
//       name: "balancetest"
//     }
//   };
//   processOrders(config);
// }
