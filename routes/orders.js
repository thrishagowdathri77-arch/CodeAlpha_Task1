const router = require('express').Router();
const jwt = require('jsonwebtoken');
const db = require('../db');
const { SECRET } = require('./auth');

function auth(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Please login first' });
  }
}

router.post('/', auth, (req, res) => {
  const items = req.body.items;
  if (!Array.isArray(items) || !items.length) {
    return res.status(400).json({ error: 'Cart is empty' });
  }

  try {
    db.exec('BEGIN');

    const getP = db.prepare('SELECT * FROM products WHERE id = ?');
    let total = 0;
    const rows = [];

    for (const i of items) {
      const p = getP.get(Number(i.id));
      const qty = parseInt(i.qty);
      if (!p || !(qty > 0)) throw new Error('Invalid item');
      total += p.price * qty;
      rows.push({ p, qty });
    }

    const o = db.prepare('INSERT INTO orders(user_id,total) VALUES(?,?)').run(req.user.id, total);
    const insI = db.prepare('INSERT INTO order_items(order_id,product_id,quantity,price) VALUES(?,?,?,?)');

    for (const r of rows) {
      insI.run(Number(o.lastInsertRowid), r.p.id, r.qty, r.p.price);
    }

    db.exec('COMMIT');
    res.json({ orderId: Number(o.lastInsertRowid), total });
  } catch (e) {
    try { db.exec('ROLLBACK'); } catch {}
    console.error(e);
    res.status(400).json({ error: e.message });
  }
});

router.get('/', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC').all(req.user.id));
});

module.exports = router;