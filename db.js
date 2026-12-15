const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync('shop.db');

db.exec(`
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, email TEXT UNIQUE, password TEXT);
CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, price REAL, description TEXT, image TEXT);
CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, total REAL, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS order_items(id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER, product_id INTEGER, quantity INTEGER, price REAL);
`);

if (db.prepare('SELECT COUNT(*) c FROM products').get().c === 0) {
  const ins = db.prepare('INSERT INTO products(name,price,description,image) VALUES(?,?,?,?)');
  [
    ['Wireless Headphones', 1999, 'Bluetooth over-ear headphones with 20h battery.', '🎧'],
    ['Smart Watch', 3499, 'Fitness tracking, heart-rate and notifications.', '⌚'],
    ['Backpack', 1299, 'Water-resistant 25L backpack for work or travel.', '🎒'],
    ['Sunglasses', 799, 'UV400 protection, lightweight frame.', '🕶️'],
    ['Running Shoes', 2599, 'Breathable and cushioned for daily runs.', '👟'],
    ['Water Bottle', 499, 'Insulated stainless steel, keeps cold for 12h.', '🍶']
  ].forEach(p => ins.run(...p));
}
module.exports = db;