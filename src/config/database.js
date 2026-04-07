const mongoose = require('mongoose');
const { MONGODB_URI } = require('./config');
const databaseConnect = require('./globals');

class Database {
    async connect() {
        try {
            mongoose.set("strictQuery", false);
            await mongoose.connect(MONGODB_URI);
            console.log('database connected');
        } catch (err) {
            console.log(MONGODB_URI);
            console.error('database not connected', err.message);
            // console.error(err); // if needed you can uncomment this
        }
    }

    async verifyConntecion() {
        return databaseConnect;
    }
}

module.exports = new Database();
