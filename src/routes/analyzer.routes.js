const express = require("express");
const { analyzeUser } = require("../services/analyzer.service");
const config = require("../config");
const HttpError = require("../utils/httpError");
const mapWithConcurrency = require("../utils/asyncPool");

const router = express.Router();

function validateUsername(username) {
  // GitHub usernames: 1-39 characters; alphanumeric or single hyphens between alphanumeric groups.
  return typeof username === "string" &&
    username.length >= 1 &&
    username.length <= 39 &&
    /^[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?$/.test(username);
}

router.get("/analyze/:username", async (req, res, next) => {
  try {
    const username = req.params.username.trim();

    if (!validateUsername(username)) {
      throw new HttpError(400, "Invalid GitHub username format.");
    }

    const result = await analyzeUser(username);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

router.post("/analyze/batch", async (req, res, next) => {
  try {
    const { usernames } = req.body || {};

    if (!Array.isArray(usernames) || usernames.length === 0) {
      throw new HttpError(400, "Send a non-empty usernames array.");
    }

    if (usernames.length > config.maxBatchSize) {
      throw new HttpError(
        400,
        `Batch size cannot exceed ${config.maxBatchSize} usernames.`
      );
    }

    const cleaned = usernames.map((username) =>
      typeof username === "string" ? username.trim() : ""
    );

    const invalid = cleaned.filter((username) => !validateUsername(username));
    if (invalid.length) {
      throw new HttpError(400, "One or more GitHub usernames are invalid.", {
        invalidUsernames: invalid
      });
    }

    const results = await mapWithConcurrency(cleaned, 2, async (username) => {
      try {
        return { username, success: true, data: await analyzeUser(username) };
      } catch (error) {
        return {
          username,
          success: false,
          error: error.message || "Analysis failed."
        };
      }
    });

    res.json({
      success: true,
      count: results.length,
      results
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
