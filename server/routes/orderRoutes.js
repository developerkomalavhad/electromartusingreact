const express = require("express");
const { pool } = require("../db");
const { protect, adminOnly } = require("../middleware/auth");
const {
  validateOrder,
  validateOrderStatus,
} = require("../middleware/validation");

const router = express.Router();

function parseId(value) {
  if (!/^[1-9]\d*$/.test(value)) {
    return null;
  }

  const id = Number(value);
  return Number.isSafeInteger(id) ? id : null;
}

async function findOrders(connection, whereClause = "", values = []) {
  const [rows] = await connection.execute(
    `SELECT o.id, o.user_id AS userId, o.customer, o.email, o.phone, o.address,
            o.payment, o.status, o.item_count AS itemCount, o.total,
            o.created_at AS createdAt,
            DATE_FORMAT(o.created_at, '%Y-%m-%d') AS date,
            oi.id AS lineItemId, oi.product_id AS productId,
            oi.name AS itemName, oi.price AS itemPrice, oi.quantity AS itemQuantity
     FROM orders o
     LEFT JOIN order_items oi ON oi.order_id = o.id
     ${whereClause}
     ORDER BY o.created_at DESC, oi.id ASC`,
    values
  );
  const orders = new Map();

  for (const row of rows) {
    let order = orders.get(row.id);
    if (!order) {
      order = {
        id: row.id,
        _id: row.id,
        user: row.userId,
        customer: row.customer,
        email: row.email,
        phone: row.phone,
        address: row.address,
        payment: row.payment,
        status: row.status,
        itemCount: row.itemCount,
        total: row.total,
        createdAt: row.createdAt,
        date: row.date,
        items: [],
      };
      orders.set(row.id, order);
    }

    if (row.lineItemId !== null) {
      order.items.push({
        id: row.lineItemId,
        _id: row.lineItemId,
        product: row.productId,
        name: row.itemName,
        price: row.itemPrice,
        quantity: row.itemQuantity,
      });
    }
  }

  return Array.from(orders.values());
}

router.get("/", protect, adminOnly, async (req, res, next) => {
  try {
    res.json(await findOrders(pool));
  } catch (error) {
    next(error);
  }
});

router.get("/mine", protect, async (req, res, next) => {
  try {
    res.json(await findOrders(pool, "WHERE o.user_id = ?", [req.user.id]));
  } catch (error) {
    next(error);
  }
});

router.get("/:id", protect, async (req, res, next) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(404).json({ message: "Order not found" });
  }

  try {
    const isAdmin = req.user.role === "Admin";
    const where = isAdmin
      ? "WHERE o.id = ?"
      : "WHERE o.id = ? AND o.user_id = ?";
    const values = isAdmin ? [id] : [id, req.user.id];
    const orders = await findOrders(pool, where, values);

    if (orders.length === 0) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.json(orders[0]);
  } catch (error) {
    next(error);
  }
});

router.post("/", protect, validateOrder, async (req, res, next) => {
  const connection = await pool.getConnection();
  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;
    const items = req.body.items;
    const itemCount = items.reduce((total, item) => total + item.quantity, 0);
    const [result] = await connection.execute(
      `INSERT INTO orders
         (user_id, customer, email, phone, address, payment, item_count, total)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        req.body.customer || req.user.name,
        req.body.email || req.user.email,
        req.body.phone || null,
        req.body.address || null,
        req.body.payment || "UPI",
        itemCount,
        req.body.total,
      ]
    );

    for (const item of items) {
      const productId = item.product === undefined || item.product === null
        ? null
        : parseId(String(item.product));

      if (item.product !== undefined && item.product !== null && productId === null) {
        const error = new Error("Order contains an invalid product");
        error.status = 400;
        throw error;
      }

      if (productId !== null) {
        const [products] = await connection.execute(
          "SELECT id FROM products WHERE id = ?",
          [productId]
        );
        if (products.length === 0) {
          const error = new Error("Order contains a product that no longer exists");
          error.status = 400;
          throw error;
        }
      }

      await connection.execute(
        `INSERT INTO order_items (order_id, product_id, name, price, quantity)
         VALUES (?, ?, ?, ?, ?)`,
        [result.insertId, productId, item.name.trim(), item.price, item.quantity]
      );
    }

    await connection.commit();
    transactionStarted = false;
    const orders = await findOrders(pool, "WHERE o.id = ?", [result.insertId]);
    res.status(201).json(orders[0]);
  } catch (error) {
    if (transactionStarted) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        return next(rollbackError);
      }
    }
    next(error);
  } finally {
    connection.release();
  }
});

router.patch(
  "/:id/status",
  protect,
  adminOnly,
  validateOrderStatus,
  async (req, res, next) => {
    const id = parseId(req.params.id);
    if (id === null) {
      return res.status(404).json({ message: "Order not found" });
    }

    try {
      const [result] = await pool.execute(
        "UPDATE orders SET status = ? WHERE id = ?",
        [req.body.status, id]
      );

      if (result.affectedRows === 0) {
        const [existing] = await pool.execute(
          "SELECT id FROM orders WHERE id = ?",
          [id]
        );
        if (existing.length === 0) {
          return res.status(404).json({ message: "Order not found" });
        }
      }

      const orders = await findOrders(pool, "WHERE o.id = ?", [id]);
      res.json(orders[0]);
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
