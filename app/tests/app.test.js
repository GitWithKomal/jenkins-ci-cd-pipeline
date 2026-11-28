
const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

const app = require("../src/app");

test("GET / should return application information", async () => {
  const response = await request(app).get("/");

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.application, "Jenkins CI/CD Demo API");
  assert.equal(response.body.version, "1.0.0");
});

test("GET /health should return UP status", async () => {
  const response = await request(app).get("/health");

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.status, "UP");
  assert.ok(response.body.timestamp);
});

test("GET /api/v1/status should return operational status", async () => {
  const response = await request(app).get("/api/v1/status");

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.service, "jenkins-ci-cd-api");
  assert.equal(response.body.status, "operational");
});

test("Unknown routes should return 404", async () => {
  const response = await request(app).get("/invalid-route");

  assert.equal(response.statusCode, 404);
  assert.equal(response.body.error, "Route not found");
});
