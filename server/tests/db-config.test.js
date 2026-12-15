const assert = require("assert");
const path = require("path");
const { spawnSync } = require("child_process");

const dbPath = path.join(__dirname, "..", "db.js");
const requiredVariables = [
  "MYSQL_USER",
  "MYSQL_PASSWORD",
  "MYSQL_DATABASE",
];
const baseEnvironment = {
  ...process.env,
  MYSQL_USER: "test_user",
  MYSQL_PASSWORD: "test_password",
  MYSQL_DATABASE: "electromart_test",
};

function loadDatabaseModule(env) {
  return spawnSync(
    process.execPath,
    ["-e", `require(${JSON.stringify(dbPath)})`],
    { env, encoding: "utf8" }
  );
}

for (const variable of requiredVariables) {
  const env = { ...baseEnvironment, [variable]: "" };
  const result = loadDatabaseModule(env);

  if (result.error) {
    throw result.error;
  }

  assert.notStrictEqual(result.status, 0);
  assert(
    result.stderr.includes(variable),
    `Expected missing configuration error to identify ${variable}`
  );
  console.log(`PASS rejects missing ${variable}`);
}

const validConfigResult = loadDatabaseModule(baseEnvironment);

if (validConfigResult.error) {
  throw validConfigResult.error;
}

assert.strictEqual(validConfigResult.status, 0, validConfigResult.stderr);
console.log("PASS accepts explicit MySQL configuration without connecting");
