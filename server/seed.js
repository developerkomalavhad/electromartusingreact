const bcrypt = require("bcryptjs");
const { pool } = require("./db");

const products = [
  {
    name: "HP Pavilion 15",
    category: "Laptop",
    price: 59999,
    rating: 4.6,
    stock: 12,
    image: "hp",
    badge: "Best seller",
    featured: true,
    description: "A dependable performance laptop for study, office, and daily multitasking.",
  },
  {
    name: "iPhone 16",
    category: "Mobile",
    price: 79900,
    rating: 4.8,
    stock: 8,
    image: "iphone",
    badge: "New",
    featured: true,
    description: "A premium phone with a bright display, strong cameras, and fast performance.",
  },
  {
    name: "Dell Inspiron 14",
    category: "Laptop",
    price: 52999,
    rating: 4.4,
    stock: 10,
    image: "dell",
    badge: "Value pick",
    featured: true,
    description: "Compact, practical, and ready for work from anywhere.",
  },
  {
    name: "Lenovo IdeaPad Slim",
    category: "Laptop",
    price: 46999,
    rating: 4.3,
    stock: 15,
    image: "lenovo",
    badge: "Student choice",
    featured: false,
    description: "Lightweight laptop with all-day comfort for classes and projects.",
  },
  {
    name: "Samsung Galaxy S Series",
    category: "Mobile",
    price: 64999,
    rating: 4.7,
    stock: 9,
    image: "samsung",
    badge: "Top rated",
    featured: true,
    description: "Smooth display, reliable battery, and versatile photography.",
  },
  {
    name: "Vivo V Series",
    category: "Mobile",
    price: 28999,
    rating: 4.2,
    stock: 18,
    image: "vivo",
    badge: "Budget star",
    featured: false,
    description: "Stylish everyday phone with quick charging and crisp selfies.",
  },
];

async function ensureUser({ name, email, password, role = "Customer" }) {
  const [users] = await pool.execute(
    "SELECT id FROM users WHERE email = ?",
    [email]
  );
  if (users.length > 0) {
    return users[0].id;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const [result] = await pool.execute(
    "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)",
    [name, email, passwordHash, role]
  );
  return result.insertId;
}

async function seedProducts() {
  const [rows] = await pool.execute("SELECT COUNT(*) AS count FROM products");
  if (rows[0].count > 0) {
    return;
  }

  for (const product of products) {
    await pool.execute(
      `INSERT INTO products
         (name, category, price, rating, stock, image, badge, description, featured)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        product.name,
        product.category,
        product.price,
        product.rating,
        product.stock,
        product.image,
        product.badge,
        product.description,
        product.featured,
      ]
    );
  }
}

async function seedOrders(customerId) {
  const [rows] = await pool.execute("SELECT COUNT(*) AS count FROM orders");
  if (rows[0].count > 0) {
    return;
  }

  const [productsByName] = await pool.execute(
    "SELECT id, name, price FROM products WHERE name IN (?, ?, ?)",
    ["iPhone 16", "HP Pavilion 15", "Dell Inspiron 14"]
  );
  const productMap = new Map(productsByName.map((product) => [product.name, product]));
  const sampleOrders = [
    {
      userId: customerId,
      customer: "Sample Customer",
      email: "customer@electromart.test",
      payment: "UPI",
      status: "Packed",
      total: 79900,
      items: [{ name: "iPhone 16", price: 79900, quantity: 1 }],
    },
    {
      userId: null,
      customer: "Aarav Sharma",
      email: "aarav@example.com",
      payment: "Card",
      status: "Delivered",
      total: 112998,
      items: [
        { name: "HP Pavilion 15", price: 59999, quantity: 1 },
        { name: "Dell Inspiron 14", price: 52999, quantity: 1 },
      ],
    },
  ];

  for (const order of sampleOrders) {
    const itemCount = order.items.reduce((total, item) => total + item.quantity, 0);
    const [result] = await pool.execute(
      `INSERT INTO orders
         (user_id, customer, email, payment, status, item_count, total)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        order.userId,
        order.customer,
        order.email,
        order.payment,
        order.status,
        itemCount,
        order.total,
      ]
    );

    for (const item of order.items) {
      const product = productMap.get(item.name);
      await pool.execute(
        `INSERT INTO order_items (order_id, product_id, name, price, quantity)
         VALUES (?, ?, ?, ?, ?)`,
        [result.insertId, product ? product.id : null, item.name, item.price, item.quantity]
      );
    }
  }
}

async function seedDatabase() {
  await ensureUser({
    name: "ElectroMart Admin",
    email: "admin@electromart.test",
    password: "admin123",
    role: "Admin",
  });
  const customerId = await ensureUser({
    name: "Sample Customer",
    email: "customer@electromart.test",
    password: "customer123",
  });
  await seedProducts();
  await seedOrders(customerId);
}

module.exports = seedDatabase;
