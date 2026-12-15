// Validation middleware for request data

const validateRegister = (req, res, next) => {
  const { name, email, password } = req.body || {};

  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string" ||
    !name.trim() ||
    !email.trim() ||
    !password
  ) {
    return res.status(400).json({
      error: "Validation Error",
      message: "Name, email, and password are required",
    });
  }

  // Validate name
  if (name.trim().length < 2) {
    return res.status(400).json({
      error: "Validation Error",
      message: "Name must be at least 2 characters",
    });
  }

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      error: "Validation Error",
      message: "Invalid email format",
    });
  }

  // Validate password strength
  if (password.length < 6) {
    return res.status(400).json({
      error: "Validation Error",
      message: "Password must be at least 6 characters",
    });
  }

  next();
};

const validateLogin = (req, res, next) => {
  const { email, password } = req.body;

  if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
    return res.status(400).json({
      error: "Validation Error",
      message: "Email and password are required",
    });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      error: "Validation Error",
      message: "Invalid email format",
    });
  }

  next();
};

const validateProduct = (req, res, next) => {
  const { name, category, price, description, image, badge, featured } = req.body || {};

  if (
    typeof name !== "string" ||
    typeof category !== "string" ||
    price === undefined ||
    typeof description !== "string" ||
    typeof image !== "string" ||
    !name.trim() ||
    !description.trim() ||
    !image.trim()
  ) {
    return res.status(400).json({
      error: "Validation Error",
      message: "Name, category, price, description, and image are required",
    });
  }

  if (name.trim().length < 3) {
    return res.status(400).json({
      error: "Validation Error",
      message: "Product name must be at least 3 characters",
    });
  }

  const validCategories = ["Laptop", "Mobile", "Accessory"];
  if (!validCategories.includes(category)) {
    return res.status(400).json({
      error: "Validation Error",
      message: `Category must be one of: ${validCategories.join(", ")}`,
    });
  }

  if (typeof price !== "number" || !Number.isFinite(price) || price <= 0) {
    return res.status(400).json({
      error: "Validation Error",
      message: "Price must be a positive number",
    });
  }

  if (description.trim().length < 10) {
    return res.status(400).json({
      error: "Validation Error",
      message: "Description must be at least 10 characters",
    });
  }

  const { rating, stock } = req.body;
  if (
    rating !== undefined &&
    (typeof rating !== "number" || !Number.isFinite(rating) || rating < 1 || rating > 5)
  ) {
    return res.status(400).json({
      error: "Validation Error",
      message: "Rating must be between 1 and 5",
    });
  }

  if (stock !== undefined && (!Number.isInteger(stock) || stock < 0)) {
    return res.status(400).json({
      error: "Validation Error",
      message: "Stock must be a non-negative integer",
    });
  }

  if (badge !== undefined && typeof badge !== "string") {
    return res.status(400).json({
      error: "Validation Error",
      message: "Badge must be text",
    });
  }

  if (featured !== undefined && typeof featured !== "boolean") {
    return res.status(400).json({
      error: "Validation Error",
      message: "Featured must be a boolean",
    });
  }

  next();
};

const validateProductUpdate = (req, res, next) => {
  const allowedFields = [
    "name",
    "category",
    "price",
    "rating",
    "stock",
    "image",
    "badge",
    "description",
    "featured",
  ];
  const fields =
    req.body && typeof req.body === "object" && !Array.isArray(req.body)
      ? Object.keys(req.body)
      : [];

  if (fields.length === 0 || fields.some((field) => !allowedFields.includes(field))) {
    return res.status(400).json({
      error: "Validation Error",
      message: "Provide valid product fields to update",
    });
  }

  const { name, category, price, rating, stock, image, badge, description, featured } =
    req.body;

  if (name !== undefined && (typeof name !== "string" || name.trim().length < 3)) {
    return res.status(400).json({ error: "Validation Error", message: "Product name must be at least 3 characters" });
  }

  const validCategories = ["Laptop", "Mobile", "Accessory"];
  if (category !== undefined && !validCategories.includes(category)) {
    return res.status(400).json({
      error: "Validation Error",
      message: `Category must be one of: ${validCategories.join(", ")}`,
    });
  }

  if (
    price !== undefined &&
    (typeof price !== "number" || !Number.isFinite(price) || price <= 0)
  ) {
    return res.status(400).json({ error: "Validation Error", message: "Price must be a positive number" });
  }

  if (
    rating !== undefined &&
    (typeof rating !== "number" ||
      !Number.isFinite(rating) ||
      rating < 1 ||
      rating > 5)
  ) {
    return res.status(400).json({ error: "Validation Error", message: "Rating must be between 1 and 5" });
  }

  if (stock !== undefined && (!Number.isInteger(stock) || stock < 0)) {
    return res.status(400).json({ error: "Validation Error", message: "Stock must be a non-negative integer" });
  }

  if (image !== undefined && (typeof image !== "string" || image.trim().length === 0)) {
    return res.status(400).json({ error: "Validation Error", message: "Image is required" });
  }

  if (badge !== undefined && typeof badge !== "string") {
    return res.status(400).json({ error: "Validation Error", message: "Badge must be text" });
  }

  if (description !== undefined && (typeof description !== "string" || description.trim().length < 10)) {
    return res.status(400).json({ error: "Validation Error", message: "Description must be at least 10 characters" });
  }

  if (featured !== undefined && typeof featured !== "boolean") {
    return res.status(400).json({ error: "Validation Error", message: "Featured must be a boolean" });
  }

  next();
};

const validateOrder = (req, res, next) => {
  const { items, total } = req.body || {};

  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({
      error: "Validation Error",
      message: "Order must contain at least one item",
    });
  }

  if (typeof total !== "number" || !Number.isFinite(total) || total <= 0) {
    return res.status(400).json({
      error: "Validation Error",
      message: "Total must be a positive number",
    });
  }

  // Validate each item
  for (const item of items) {
    if (
      !item ||
      typeof item !== "object" ||
      typeof item.name !== "string" ||
      !item.name.trim() ||
      typeof item.price !== "number" ||
      !Number.isFinite(item.price) ||
      typeof item.quantity !== "number"
    ) {
      return res.status(400).json({
        error: "Validation Error",
        message: "Each item must have name, price, and quantity",
      });
    }

    if (item.price <= 0 || !Number.isInteger(item.quantity) || item.quantity <= 0) {
      return res.status(400).json({
        error: "Validation Error",
        message: "Item price must be positive and quantity must be a positive integer",
      });
    }
  }

  next();
};

const validateOrderStatus = (req, res, next) => {
  const { status } = req.body || {};

  if (!status) {
    return res.status(400).json({
      error: "Validation Error",
      message: "Status is required",
    });
  }

  const validStatuses = ["Processing", "Packed", "Shipped", "Delivered", "Cancelled"];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({
      error: "Validation Error",
      message: `Status must be one of: ${validStatuses.join(", ")}`,
    });
  }

  next();
};

const validateUserStatus = (req, res, next) => {
  const { status } = req.body || {};

  if (!status) {
    return res.status(400).json({
      error: "Validation Error",
      message: "Status is required",
    });
  }

  const validStatuses = ["Active", "Blocked"];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({
      error: "Validation Error",
      message: `Status must be one of: ${validStatuses.join(", ")}`,
    });
  }

  next();
};

module.exports = {
  validateRegister,
  validateLogin,
  validateProduct,
  validateProductUpdate,
  validateOrder,
  validateOrderStatus,
  validateUserStatus,
};