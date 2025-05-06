function process1048Orders3() {
    const common = getConfig().common;
    const pattern = getConfig().cardPattern.card1048;
    const config = { ...common, ...pattern };
    
    processOrders3(config);
}

// function process7423Orders3() {
//     const common = getConfig().common;
//     const pattern = getConfig().cardPattern.card7423;
//     const config = { ...common, ...pattern };
    
//     processOrders3(config);
// }