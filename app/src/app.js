const express = require("express");

const app = express();

app.use(express.json());

app.get("/", (req, res) => {
  res.status(200).json({
    application: "Jenkins CI/CD Demo API",
    version: "1.0.0",
    message: "Application is running successfully",
  });
});

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "UP",
    timestamp: new Date().toISOString(),
  });
});

app.get("/api/v1/status", (req, res) => {
  res.status(200).json({
    service: "jenkins-ci-cd-api",
    status: "operational",
    environment: process.env.NODE_ENV || "development",
  });
});

app.use((req, res) => {
  res.status(404).json({
    error: "Route not found",
  });
});

module.exports = app;
