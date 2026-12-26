const { startTempBanScheduler } = require("../../utils/tempBanScheduler");

module.exports = (client) => startTempBanScheduler(client);
