function process1048Orders() {
    const common = getConfig().common;
    const pattern = getConfig().cardPattern.card1048;
    const config = { ...common, ...pattern };
    
    processOrders(config);
}

function process7423Orders() {
    const common = getConfig().common;
    const pattern = getConfig().cardPattern.card7423;
    const config = { ...common, ...pattern };
    
    processOrders(config);
}