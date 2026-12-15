const express = require("express");
const { pool } = require("../db");
const { protect, adminOnly } = require("../middleware/auth");
const {
  validateProduct,
  validateProductUpdate,
} = require("../middleware/validation");

const router = express.Router();

function parseId(value) {
  if (!/^[1-9]\d*$/.test(value)) {
    return null;
  }

  const id = Number(value);
  return Number.isSafeInteger(id) ? id : null;
}

function mapProduct(row) {
  return {
    ...row,
    _id: row.id,
    featured: Boolean(row.featured),
  };
}

const productFields = {
  name: "name",
  category: "category",
  price: "price",
  rating: "rating",
  stock: "stock",
  image: "image",
  badge: "badge",
  description: "description",
  featured: "featured",
};

router.get("/", async (req, res, next) => {
  try {
    const conditions = [];
    const values = [];

    if (typeof req.query.category === "string" && req.query.category !== "All") {
      conditions.push("category = ?");
      values.push(req.query.category);
    }

    const search = req.query.search || req.query.q;
    if (typeof search === "string" && search.trim()) {
      conditions.push("(name LIKE ? OR description LIKE ?)");
      const pattern = `%${search.trim()}%`;
      values.push(pattern, pattern);
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const [products] = await pool.execute(
      `SELECT id, name, category, price, rating, stock, image, badge,
              description, featured, created_at AS createdAt, updated_at AS updatedAt
       FROM products ${where} ORDER BY created_at DESC`,
      values
    );
    res.json(products.map(mapProduct));
  } catch (error) {
    next(error);
  }
});

router.get("/:id", async (req, res, next) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(404).json({ message: "Product not found" });
  }

  try {
    const [products] = await pool.execute(
      `SELECT id, name, category, price, rating, stock, image, badge,
              description, featured, created_at AS createdAt, updated_at AS updatedAt
       FROM products WHERE id = ?`,
      [id]
    );

    if (products.length === 0) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json(mapProduct(products[0]));
  } catch (error) {
    next(error);
  }
});

router.post("/", protect, adminOnly, validateProduct, async (req, res, next) => {
  try {
    const product = {
      ...req.body,
      rating: req.body.rating ?? 4.5,
      stock: req.body.stock ?? 10,
      badge: req.body.badge || "New",
      featured: Boolean(req.body.featured),
    };
    const [result] = await pool.execute(
      `INSERT INTO products
         (name, category, price, rating, stock, image, badge, description, featured)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        product.name.trim(),
        product.category,
        product.price,
        product.rating,
        product.stock,
        product.image,
        product.badge,
        product.description.trim(),
        product.featured,
      ]
    );
    const [products] = await pool.execute(
      `SELECT id, name, category, price, rating, stock, image, badge,
              description, featured, created_at AS createdAt, updated_at AS updatedAt
       FROM products WHERE id = ?`,
      [result.insertId]
    );
    res.status(201).json(mapProduct(products[0]));
  } catch (error) {
    next(error);
  }
});

router.put("/:id", protect, adminOnly, validateProductUpdate, async (req, res, next) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(404).json({ message: "Product not found" });
  }

  try {
    const fields = Object.keys(req.body);
    const assignments = fields.map((field) => `${productFields[field]} = ?`);
    const values = fields.map((field) =>
      typeof req.body[field] === "string" &&
      ["name", "description", "image"].includes(field)
        ? req.body[field].trim()
        : req.body[field]
    );
    const [result] = await pool.execute(
      `UPDATE products SET ${assignments.join(", ")} WHERE id = ?`,
      [...values, id]
    );

    if (result.affectedRows === 0) {
      const [existing] = await pool.execute(
        "SELECT id FROM products WHERE id = ?",
        [id]
      );
      if (existing.length === 0) {
        return res.status(404).json({ message: "Product not found" });
      }
    }

    const [products] = await pool.execute(
      `SELECT id, name, category, price, rating, stock, image, badge,
              description, featured, created_at AS createdAt, updated_at AS updatedAt
       FROM products WHERE id = ?`,
      [id]
    );
    res.json(mapProduct(products[0]));
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", protect, adminOnly, async (req, res, next) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(404).json({ message: "Product not found" });
  }

  try {
    const [result] = await pool.execute("DELETE FROM products WHERE id = ?", [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json({ message: "Product deleted" });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
