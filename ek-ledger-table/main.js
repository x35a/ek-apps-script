function process1048Orders() {
  const { cardPattern, createNew } = processOrdersConfig();
  const config = createNew(cardPattern.card1048);
  processOrders(config);
}

function process7423Orders() {
  const { cardPattern, createNew } = processOrdersConfig();
  const config = createNew(cardPattern.card7423);
  processOrders(config);
}
