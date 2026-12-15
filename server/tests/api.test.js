const assert = require("assert");
const {
  validateLogin,
  validateOrder,
  validateOrderStatus,
  validateProduct,
  validateProductUpdate,
  validateRegister,
  validateUserStatus,
} = require("../middleware/validation");

function runValidation(middleware, body) {
  const result = { statusCode: 200, body: null, calledNext: false };
  const req = { body };
  const res = {
    status(statusCode) {
      result.statusCode = statusCode;
      return this;
    },
    json(responseBody) {
      result.body = responseBody;
      return this;
    },
  };

  middleware(req, res, () => {
    result.calledNext = true;
  });
  return result;
}

const cases = [
  [
    "accepts a valid registration",
    () =>
      assert.strictEqual(
        runValidation(validateRegister, {
          name: "Jane Doe",
          email: "jane@example.com",
          password: "password123",
        }).calledNext,
        true
      ),
  ],
  [
    "rejects malformed registration data",
    () =>
      assert.strictEqual(
        runValidation(validateRegister, {
          name: "Jane Doe",
          email: "not-an-email",
          password: "password123",
        }).statusCode,
        400
      ),
  ],
  [
    "rejects non-string login credentials",
    () =>
      assert.strictEqual(
        runValidation(validateLogin, { email: "jane@example.com", password: {} })
          .statusCode,
        400
      ),
  ],
  [
    "accepts a valid product",
    () =>
      assert.strictEqual(
        runValidation(validateProduct, {
          name: "Test Laptop",
          category: "Laptop",
          price: 500,
          description: "A test product description",
          image: "laptop",
        }).calledNext,
        true
      ),
  ],
  [
    "rejects invalid product ratings",
    () =>
      assert.strictEqual(
        runValidation(validateProduct, {
          name: "Test Laptop",
          category: "Laptop",
          price: 500,
          rating: 6,
          description: "A test product description",
          image: "laptop",
        }).statusCode,
        400
      ),
  ],
  [
    "accepts a partial product update",
    () =>
      assert.strictEqual(
        runValidation(validateProductUpdate, { stock: 0 }).calledNext,
        true
      ),
  ],
  [
    "rejects unknown product update fields",
    () =>
      assert.strictEqual(
        runValidation(validateProductUpdate, { id: 3 }).statusCode,
        400
      ),
  ],
  [
    "accepts an order with valid line items",
    () =>
      assert.strictEqual(
        runValidation(validateOrder, {
          total: 50,
          items: [{ name: "Test Item", price: 25, quantity: 2 }],
        }).calledNext,
        true
      ),
  ],
  [
    "rejects fractional order quantities",
    () =>
      assert.strictEqual(
        runValidation(validateOrder, {
          total: 25,
          items: [{ name: "Test Item", price: 25, quantity: 1.5 }],
        }).statusCode,
        400
      ),
  ],
  [
    "rejects unsupported order statuses",
    () =>
      assert.strictEqual(
        runValidation(validateOrderStatus, { status: "Unknown" }).statusCode,
        400
      ),
  ],
  [
    "rejects unsupported user statuses",
    () =>
      assert.strictEqual(
        runValidation(validateUserStatus, { status: "Deleted" }).statusCode,
        400
      ),
  ],
];

for (const [name, run] of cases) {
  run();
  console.log(`PASS ${name}`);
}

console.log(`Passed ${cases.length} API validation tests.`);
