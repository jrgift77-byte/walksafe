/* eslint-env node */

require("dotenv").config();

const bcrypt = require("bcryptjs");
const cors = require("cors");
const express = require("express");
const { rateLimit } = require("express-rate-limit");
const jwt = require("jsonwebtoken");
const { Pool } = require("pg");
const { migrateDatabase } = require("./migrate");
const { LocalDatabase } = require("./local-database");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const app = express();
const port = Number(process.env.PORT || 4000);
const isProduction = process.env.NODE_ENV === "production";
const databaseUrl = process.env.DATABASE_URL;
const poolMax = Number(process.env.DB_POOL_MAX || 10);
const trustedProxies = Number(process.env.TRUST_PROXY || 0);
if (!Number.isInteger(poolMax) || poolMax < 1 || poolMax > 100) {
  throw new Error("DB_POOL_MAX must be an integer between 1 and 100");
}
if (!Number.isInteger(trustedProxies) || trustedProxies < 0) {
  throw new Error("TRUST_PROXY must be a non-negative integer");
}
const dataDirectory = path.join(path.dirname(require.resolve("./migrate")), "data");
const localDb =
  !databaseUrl && !isProduction
    ? new LocalDatabase(
        process.env.SQLITE_PATH ||
          path.join(dataDirectory, "walksafe.sqlite"),
      )
    : null;
const pool = databaseUrl
  ? new Pool({
      connectionString: databaseUrl,
      max: poolMax,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    })
  : null;

function getJwtSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (isProduction) return null;

  fs.mkdirSync(dataDirectory, { recursive: true });
  const secretPath = path.join(dataDirectory, "jwt-secret");
  try {
    return fs.readFileSync(secretPath, "utf8").trim();
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    const secret = crypto.randomBytes(48).toString("hex");
    try {
      fs.writeFileSync(secretPath, secret, { flag: "wx", mode: 0o600 });
      return secret;
    } catch (writeError) {
      if (writeError.code !== "EEXIST") throw writeError;
      return fs.readFileSync(secretPath, "utf8").trim();
    }
  }
}

const jwtSecret = getJwtSecret();
app.set("trust proxy", trustedProxies);
const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many authentication attempts. Try again later." },
});

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be a valid TCP port");
}

app.use(
  cors({
    origin: process.env.CORS_ORIGIN?.split(",") || "*",
  }),
);
app.use(express.json({ limit: "1mb" }));

const iNaturalistCache = new Map();

app.get("/api/wildlife/inaturalist", async (req, res) => {
  const species = String(req.query.species || "African Elephant").slice(0, 80);
  const latitude = Number(req.query.latitude);
  const longitude = Number(req.query.longitude);
  const area = String(req.query.area || "custom").toLowerCase();
  const parsedRadius = Number(req.query.radius || 50);
  const radius = Number.isFinite(parsedRadius)
    ? Math.min(250, Math.max(1, parsedRadius))
    : 50;
  const perPage = 30;
  const victoriaFalls = {
    name: "Victoria Falls",
    latitude: Number(process.env.VICTORIA_FALLS_LATITUDE || -17.9243),
    longitude: Number(process.env.VICTORIA_FALLS_LONGITUDE || 25.8572),
  };
  const chidobeLatitude = Number(process.env.CHIDOBE_LATITUDE);
  const chidobeLongitude = Number(process.env.CHIDOBE_LONGITUDE);
  const chidobeConfigured =
    Number.isFinite(chidobeLatitude) &&
    chidobeLatitude !== 0 &&
    Number.isFinite(chidobeLongitude) &&
    chidobeLongitude !== 0;
  const namedAreas =
    area === "chidobe"
      ? chidobeConfigured
        ? [{ name: "Chidobe", latitude: chidobeLatitude, longitude: chidobeLongitude }]
        : null
      : area === "local"
        ? chidobeConfigured
          ? [victoriaFalls, { name: "Chidobe", latitude: chidobeLatitude, longitude: chidobeLongitude }]
          : [victoriaFalls]
        : null;
  if ((area === "chidobe" || area === "local") && !namedAreas) {
    return res.status(400).json({
      error: "Chidobe coordinates are not configured",
      requiredEnvironment: ["CHIDOBE_LATITUDE", "CHIDOBE_LONGITUDE"],
    });
  }
  const requestAreas =
    namedAreas ||
    (Number.isFinite(latitude) && Number.isFinite(longitude)
      ? [{ name: "Requested area", latitude, longitude }]
      : [victoriaFalls]);
  const cacheKey = JSON.stringify({
    species,
    area,
    areas: requestAreas,
    radius,
  });
  const cached = iNaturalistCache.get(cacheKey);
  if (cached && Date.now() - cached.time < 60 * 60 * 1000) {
    return res.set("Cache-Control", "public, max-age=300").json(cached.value);
  }

  try {
    const observationsById = new Map();
    for (const requestArea of requestAreas) {
      const url = new URL("https://api.inaturalist.org/v1/observations");
      url.searchParams.set("taxon_name", species);
      url.searchParams.set("per_page", String(perPage));
      url.searchParams.set("order_by", "observed_on");
      url.searchParams.set("order", "desc");
      url.searchParams.set("quality_grade", "research,needs_id");
      url.searchParams.set("lat", String(requestArea.latitude));
      url.searchParams.set("lng", String(requestArea.longitude));
      url.searchParams.set("radius", String(radius));
      const response = await fetch(url, {
        headers: { "User-Agent": "WalkSafe/1.0 (wildlife safety application)" },
      });
      if (!response.ok) throw new Error(`iNaturalist returned ${response.status}`);
      const payload = await response.json();
      for (const observation of payload.results || []) {
        if (!observation.location || !observation.geojson) continue;
        const [observedLatitude, observedLongitude] =
          String(observation.location).split(",").map(Number);
        if (!Number.isFinite(observedLatitude) || !Number.isFinite(observedLongitude)) continue;
        observationsById.set(String(observation.id), {
          id: String(observation.id),
          species: observation.taxon?.preferred_common_name ||
            observation.taxon?.name ||
            observation.species_guess ||
            species,
          scientificName: observation.taxon?.name || null,
          latitude: observedLatitude,
          longitude: observedLongitude,
          observedAt: observation.observed_on || observation.created_at,
          qualityGrade: observation.quality_grade,
          obscured: Boolean(observation.obscured),
          publicPositionalAccuracy: observation.public_positional_accuracy || null,
          photo: observation.taxon?.default_photo?.medium_url ||
            observation.photos?.[0]?.photo?.medium_url ||
            null,
          uri: observation.uri,
          source: "iNaturalist",
          area: requestArea.name,
        });
      }
    }
    const observations = [...observationsById.values()].sort(
      (a, b) => String(b.observedAt).localeCompare(String(a.observedAt)),
    );
    const value = {
      source: "iNaturalist",
      area,
      areas: requestAreas.map((requestArea) => requestArea.name),
      disclaimer:
        "External observations are not live animal tracking. Locations may be approximate; verify locally and follow ranger guidance.",
      observations,
    };
    iNaturalistCache.set(cacheKey, { time: Date.now(), value });
    return res.set("Cache-Control", "public, max-age=300").json(value);
  } catch (error) {
    console.error("iNaturalist request failed", error);
    return res.status(502).json({
      error: "Could not retrieve iNaturalist observations",
    });
  }
});

function requireAuth(req, res, next) {
  const authorization = req.headers.authorization;
  if (!authorization?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Authentication required" });
  }

  try {
    req.user = jwt.verify(
      authorization.slice(7),
      jwtSecret,
    );
    return next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired session" });
  }
}

async function runInitialMigration() {
  if (pool) await migrateDatabase(pool);
}

app.get("/api/health", (_req, res) => {
  if (localDb) {
    return res.json({
      status: "ok",
      service: "WalkSafe API",
      database: "local-development",
    });
  }
  pool
    .query("SELECT 1")
    .then(() => res.json({ status: "ok", service: "WalkSafe API" }))
    .catch(() =>
      res.status(503).json({ status: "unavailable", error: "Database unavailable" }),
    );
});

app.post("/api/auth/register", authRateLimit, async (req, res) => {
  const { fullName, email, phone, password, emergencyPhone } = req.body || {};
  const cleanName = typeof fullName === "string" ? fullName.trim() : "";
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  const cleanPhone = typeof phone === "string" ? phone.trim() : "";
  const cleanEmergencyPhone =
    typeof emergencyPhone === "string" ? emergencyPhone.trim() : "";
  if (!cleanName || (!cleanEmail && !cleanPhone) || typeof password !== "string") {
    return res.status(400).json({
      error: "Full name, a login contact and password are required",
    });
  }
  if (cleanName.length > 120 || cleanEmail.length > 255 || cleanPhone.length > 30) {
    return res.status(400).json({ error: "One or more account fields are too long" });
  }
  if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ error: "Enter a valid email address" });
  }
  if (password.length < 8 || password.length > 128) {
    return res.status(400).json({
      error: "Password must contain between 8 and 128 characters",
    });
  }
  if (cleanEmergencyPhone.length > 30) {
    return res.status(400).json({ error: "Emergency phone number is too long" });
  }

  if (localDb) {
    try {
      const passwordHash = await bcrypt.hash(password, 12);
      const user = localDb.createAccount({
        fullName: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        passwordHash,
        emergencyPhone: cleanEmergencyPhone,
      });
      const token = jwt.sign({ sub: user.id }, jwtSecret, { expiresIn: "7d" });
      return res.status(201).json({ token, user });
    } catch (error) {
      if (
        error.code === "ERR_SQLITE_CONSTRAINT_UNIQUE" ||
        error.errcode === 2067 ||
        error.errcode === 1555
      ) {
        return res.status(409).json({ error: "Email or phone is already registered" });
      }
      console.error(error);
      return res.status(500).json({ error: "Unable to create account" });
    }
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const roleResult = await client.query(
      "SELECT id FROM roles WHERE name = 'community_member'",
    );
    if (!roleResult.rows[0]) {
      await client.query("ROLLBACK");
      return res.status(503).json({ error: "Database migrations are not applied" });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const userResult = await client.query(
      `INSERT INTO users (full_name, email, phone, password_hash, role_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, full_name, email, phone`,
      [
        cleanName,
        cleanEmail || null,
        cleanPhone || null,
        passwordHash,
        roleResult.rows[0].id,
      ],
    );
    const user = userResult.rows[0];

    await client.query(
      `INSERT INTO user_preferences (user_id) VALUES ($1)
       ON CONFLICT (user_id) DO NOTHING`,
      [user.id],
    );

    if (cleanEmergencyPhone) {
      await client.query(
        `INSERT INTO emergency_contacts (user_id, contact_name, phone, relationship)
         VALUES ($1, 'Emergency Contact', $2, 'Emergency')`,
        [user.id, cleanEmergencyPhone],
      );
    }

    await client.query("COMMIT");
    const token = jwt.sign({ sub: user.id }, jwtSecret, { expiresIn: "7d" });
    return res.status(201).json({ token, user });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    if (error.code === "23505") {
      return res.status(409).json({ error: "Email or phone is already registered" });
    }
    console.error(error);
    return res.status(500).json({ error: "Unable to create account" });
  } finally {
    client.release();
  }
});

app.post("/api/auth/login", authRateLimit, async (req, res) => {
  const { email, phone, password } = req.body || {};
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  const cleanPhone = typeof phone === "string" ? phone.trim() : "";
  if ((!email && !phone) || !password) {
    return res.status(400).json({ error: "Login contact and password are required" });
  }

  if (localDb) {
    const user = localDb.findUserByLogin(cleanEmail, cleanPhone);
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: "Invalid email or password" });
    }
    const token = jwt.sign({ sub: user.id }, jwtSecret, { expiresIn: "7d" });
    return res.json({
      token,
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        phone: user.phone,
      },
    });
  }

  const result = await pool.query(
    `SELECT id, full_name, email, phone, password_hash
     FROM users
     WHERE is_active = TRUE
       AND (($1::text IS NOT NULL AND email = $1)
         OR ($2::text IS NOT NULL AND phone = $2))
     LIMIT 1`,
    [cleanEmail || null, cleanPhone || null],
  );
  const user = result.rows[0];

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: "Invalid email or password" });
  }

  const token = jwt.sign({ sub: user.id }, jwtSecret, { expiresIn: "7d" });
  return res.json({
    token,
    user: {
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      phone: user.phone,
    },
  });
});

app.get("/api/auth/me", requireAuth, async (req, res) => {
  if (localDb) {
    const user = localDb.findUserById(req.user.sub);
    if (!user) {
      return res.status(401).json({ error: "Account is unavailable" });
    }
    return res.json(user);
  }

  const result = await pool.query(
    `SELECT id, full_name AS "fullName", email, phone
     FROM users
     WHERE id = $1 AND is_active = TRUE`,
    [req.user.sub],
  );
  if (!result.rows[0]) {
    return res.status(401).json({ error: "Account is unavailable" });
  }
  return res.json(result.rows[0]);
});

app.get("/api/sightings", async (req, res) => {
  const parsedLimit = Number(req.query.limit || 50);
  const limit =
    Number.isInteger(parsedLimit) && parsedLimit > 0
      ? Math.min(parsedLimit, 100)
      : 50;
  if (localDb) {
    return res.json(localDb.listSightings().slice(0, limit));
  }

  const result = await pool.query(
    `SELECT s.id, ROUND(s.latitude, 3) AS latitude,
            ROUND(s.longitude, 3) AS longitude,
            s.description, s.sighted_at, s.status,
            s.created_at, a.common_name AS species
     FROM sightings s
     JOIN animal_species a ON a.id = s.species_id
     WHERE s.status = 'verified'
     ORDER BY s.sighted_at DESC
     LIMIT $1`,
    [limit],
  );
  return res.json(result.rows);
});

app.post("/api/sightings", requireAuth, async (req, res) => {
  const { species, latitude, longitude, description, sightedAt } = req.body;
  const parsedLatitude = Number(latitude);
  const parsedLongitude = Number(longitude);

  if (
    !species ||
    !Number.isFinite(parsedLatitude) ||
    !Number.isFinite(parsedLongitude) ||
    parsedLatitude < -90 ||
    parsedLatitude > 90 ||
    parsedLongitude < -180 ||
    parsedLongitude > 180
  ) {
    return res.status(400).json({ error: "Species and valid coordinates are required" });
  }

  if (localDb) {
    try {
      const sighting = localDb.createSighting(
        req.user.sub,
        species,
        parsedLatitude,
        parsedLongitude,
        description?.trim(),
      );
      if (!sighting) {
        return res.status(400).json({ error: "Unknown animal species" });
      }
      return res.status(201).json(sighting);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: "Unable to save sighting" });
    }
  }

  try {
    const speciesResult = await pool.query(
      "SELECT id FROM animal_species WHERE common_name = $1",
      [species],
    );
    if (!speciesResult.rows[0]) {
      return res.status(400).json({ error: "Unknown animal species" });
    }

    const result = await pool.query(
      `INSERT INTO sightings
       (reported_by, species_id, latitude, longitude, description, sighted_at)
       VALUES ($1, $2, $3, $4, $5, COALESCE($6::timestamptz, NOW()))
       RETURNING id, latitude, longitude, description, sighted_at, status`,
      [
        req.user.sub,
        speciesResult.rows[0].id,
        parsedLatitude,
        parsedLongitude,
        description?.trim() || null,
        sightedAt || null,
      ],
    );
    return res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Unable to save sighting" });
  }
});

app.get("/api/alerts", async (_req, res) => {
  if (localDb) return res.json([]);

  const result = await pool.query(
    `SELECT id, sighting_id, title, message, severity, area_description,
            starts_at, expires_at
     FROM alerts
     WHERE starts_at <= NOW()
       AND (expires_at IS NULL OR expires_at > NOW())
     ORDER BY starts_at DESC`,
  );
  return res.json(result.rows);
});

app.get("/api/routes", requireAuth, async (req, res) => {
  if (localDb) {
    return res.json(localDb.listRoutes(req.user.sub));
  }

  const result = await pool.query(
    `SELECT id, route_name, risk_level, start_latitude, start_longitude,
            end_latitude, end_longitude, created_at
     FROM routes
     WHERE created_by = $1
     ORDER BY created_at DESC
     LIMIT 100`,
    [req.user.sub],
  );
  return res.json(result.rows);
});

app.post("/api/routes", requireAuth, async (req, res) => {
  const {
    routeName,
    startLatitude,
    startLongitude,
    endLatitude,
    endLongitude,
    riskLevel,
  } = req.body || {};
  const coords = [
    startLatitude,
    startLongitude,
    endLatitude,
    endLongitude,
  ].map(Number);
  if (
    !coords.every(Number.isFinite) ||
    coords[0] < -90 ||
    coords[0] > 90 ||
    coords[2] < -90 ||
    coords[2] > 90 ||
    coords[1] < -180 ||
    coords[1] > 180 ||
    coords[3] < -180 ||
    coords[3] > 180
  ) {
    return res.status(400).json({ error: "Valid start and destination coordinates are required" });
  }
  if (riskLevel && !["safe", "moderate", "dangerous"].includes(riskLevel)) {
    return res.status(400).json({ error: "Invalid route risk level" });
  }

  if (localDb) {
    return res.status(201).json(
      localDb.createRoute(req.user.sub, {
        routeName,
        startLatitude: coords[0],
        startLongitude: coords[1],
        endLatitude: coords[2],
        endLongitude: coords[3],
        riskLevel,
      }),
    );
  }

  const result = await pool.query(
    `INSERT INTO routes
     (created_by, route_name, start_latitude, start_longitude,
      end_latitude, end_longitude, risk_level)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [
      req.user.sub,
      routeName || null,
      coords[0],
      coords[1],
      coords[2],
      coords[3],
      riskLevel || null,
    ],
  );
  return res.status(201).json(result.rows[0]);
});

app.get("/api/notifications", requireAuth, async (req, res) => {
  if (localDb) return res.json(localDb.listNotifications(req.user.sub));

  const result = await pool.query(
    `SELECT id, alert_id, title, message, channel, is_read, sent_at
     FROM notifications
     WHERE user_id = $1
     ORDER BY sent_at DESC NULLS LAST`,
    [req.user.sub],
  );
  return res.json(result.rows);
});

app.post("/api/emergency-reports", requireAuth, async (req, res) => {
  const { latitude, longitude, description } = req.body || {};
  const lat = latitude == null ? null : Number(latitude);
  const lon = longitude == null ? null : Number(longitude);
  if (
    (lat != null && (!Number.isFinite(lat) || lat < -90 || lat > 90)) ||
    (lon != null && (!Number.isFinite(lon) || lon < -180 || lon > 180))
  ) {
    return res.status(400).json({ error: "Invalid emergency coordinates" });
  }
  if (localDb) {
    return res.status(201).json(
      localDb.createEmergencyReport(req.user.sub, {
        latitude: lat,
        longitude: lon,
        description: description?.trim() || null,
      }),
    );
  }

  const result = await pool.query(
    `INSERT INTO emergency_reports (user_id, latitude, longitude, description)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [req.user.sub, lat, lon, description?.trim() || null],
  );
  return res.status(201).json(result.rows[0]);
});

app.get("/api/preferences", requireAuth, async (req, res) => {
  if (localDb) {
    const preferences = localDb.getPreferences(req.user.sub);
    if (!preferences) {
      return res.status(404).json({ error: "Preferences not found" });
    }
    return res.json(preferences);
  }

  const result = await pool.query(
    `SELECT push_enabled, sms_enabled, sound_enabled, location_sharing
     FROM user_preferences
     WHERE user_id = $1`,
    [req.user.sub],
  );
  return res.json(
    result.rows[0] || {
      push_enabled: true,
      sms_enabled: false,
      sound_enabled: true,
      location_sharing: false,
    },
  );
});

app.put("/api/preferences", requireAuth, async (req, res) => {
  const {
    pushEnabled,
    smsEnabled,
    soundEnabled,
    locationSharing,
  } = req.body || {};
  if (
    typeof pushEnabled !== "boolean" ||
    typeof smsEnabled !== "boolean" ||
    typeof soundEnabled !== "boolean" ||
    typeof locationSharing !== "boolean"
  ) {
    return res.status(400).json({ error: "All preference values must be boolean" });
  }
  if (localDb) {
    return res.json(
      localDb.updatePreferences(req.user.sub, {
        pushEnabled,
        smsEnabled,
        soundEnabled,
        locationSharing,
      }),
    );
  }

  const result = await pool.query(
    `INSERT INTO user_preferences
     (user_id, push_enabled, sms_enabled, sound_enabled, location_sharing)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (user_id) DO UPDATE SET
       push_enabled = EXCLUDED.push_enabled,
       sms_enabled = EXCLUDED.sms_enabled,
       sound_enabled = EXCLUDED.sound_enabled,
       location_sharing = EXCLUDED.location_sharing
     RETURNING push_enabled, sms_enabled, sound_enabled, location_sharing`,
    [
      req.user.sub,
      Boolean(pushEnabled),
      Boolean(smsEnabled),
      Boolean(soundEnabled),
      Boolean(locationSharing),
    ],
  );
  return res.json(result.rows[0]);
});

app.get("/api/chat/users", requireAuth, async (req, res) => {
  const search = String(req.query.search || "").trim().slice(0, 80);
  if (localDb) {
    return res.json(localDb.listChatUsers(req.user.sub, search));
  }

  const result = await pool.query(
    `SELECT id, full_name AS "fullName"
     FROM users
     WHERE is_active = TRUE AND id != $1
       AND ($2 = '' OR full_name ILIKE '%' || $2 || '%')
     ORDER BY full_name
     LIMIT 30`,
    [req.user.sub, search],
  );
  return res.json(result.rows);
});

app.get("/api/chat/conversations", requireAuth, async (req, res) => {
  if (localDb) {
    return res.json(localDb.listConversations(req.user.sub));
  }

  const result = await pool.query(
    `SELECT c.id, c.type,
            COALESCE(c.name, (
              SELECT u.full_name
              FROM conversation_members other_member
              JOIN users u ON u.id = other_member.user_id
              WHERE other_member.conversation_id = c.id
                AND other_member.user_id != $1
              LIMIT 1
            )) AS title,
            (SELECT m.body FROM messages m
             WHERE m.conversation_id = c.id
             ORDER BY m.created_at DESC LIMIT 1) AS last_message,
            (SELECT m.created_at FROM messages m
             WHERE m.conversation_id = c.id
             ORDER BY m.created_at DESC LIMIT 1) AS updated_at,
            (SELECT COUNT(*) FROM messages m
             WHERE m.conversation_id = c.id AND m.sender_id != $1
               AND m.created_at > COALESCE(mine.last_read_at, mine.joined_at)
            )::int AS unread_count
     FROM conversations c
     JOIN conversation_members mine
       ON mine.conversation_id = c.id AND mine.user_id = $1
     ORDER BY COALESCE(
       (SELECT m.created_at FROM messages m
        WHERE m.conversation_id = c.id
        ORDER BY m.created_at DESC LIMIT 1),
       c.created_at
     ) DESC
     LIMIT 100`,
    [req.user.sub],
  );
  return res.json(result.rows);
});

app.post("/api/chat/conversations", requireAuth, async (req, res) => {
  const participantId =
    typeof req.body?.participantId === "string"
      ? req.body.participantId.trim()
      : "";
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      participantId,
    )
  ) {
    return res.status(400).json({ error: "A valid user ID is required" });
  }
  if (participantId === req.user.sub) {
    return res.status(400).json({ error: "You cannot start a chat with yourself" });
  }

  if (localDb) {
    const conversationId = localDb.createDirectConversation(
      req.user.sub,
      participantId,
    );
    if (!conversationId) {
      return res.status(404).json({ error: "User was not found" });
    }
    return res.status(200).json({ id: conversationId });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const [firstId, secondId] = [req.user.sub, participantId].sort();
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1), hashtext($2))", [
      firstId,
      secondId,
    ]);

    const participant = await client.query(
      "SELECT id FROM users WHERE id = $1 AND is_active = TRUE",
      [participantId],
    );
    if (!participant.rows[0]) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "User was not found" });
    }

    const existing = await client.query(
      `SELECT c.id
       FROM conversations c
       JOIN conversation_members mine
         ON mine.conversation_id = c.id AND mine.user_id = $1
       JOIN conversation_members peer
         ON peer.conversation_id = c.id AND peer.user_id = $2
       WHERE c.type = 'direct'
       LIMIT 1`,
      [req.user.sub, participantId],
    );
    if (existing.rows[0]) {
      await client.query("COMMIT");
      return res.json({ id: existing.rows[0].id });
    }

    const created = await client.query(
      `INSERT INTO conversations (type, created_by)
       VALUES ('direct', $1) RETURNING id`,
      [req.user.sub],
    );
    await client.query(
      `INSERT INTO conversation_members (conversation_id, user_id)
       VALUES ($1, $2), ($1, $3)`,
      [created.rows[0].id, req.user.sub, participantId],
    );
    await client.query("COMMIT");
    return res.status(201).json({ id: created.rows[0].id });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    console.error(error);
    return res.status(500).json({ error: "Unable to start conversation" });
  } finally {
    client.release();
  }
});

app.get(
  "/api/chat/conversations/:conversationId/messages",
  requireAuth,
  async (req, res) => {
    if (localDb) {
      const messages = localDb.listMessages(
        req.params.conversationId,
        req.user.sub,
      );
      if (!messages) {
        return res.status(404).json({ error: "Conversation was not found" });
      }
      return res.json(messages);
    }

    const membership = await pool.query(
      `UPDATE conversation_members
       SET last_read_at = NOW()
       WHERE conversation_id = $1 AND user_id = $2
       RETURNING conversation_id`,
      [req.params.conversationId, req.user.sub],
    );
    if (!membership.rows[0]) {
      return res.status(404).json({ error: "Conversation was not found" });
    }

    const result = await pool.query(
      `SELECT * FROM (
         SELECT m.id, m.conversation_id, m.sender_id, m.body, m.created_at,
                u.full_name AS sender_name
         FROM messages m
         JOIN users u ON u.id = m.sender_id
         WHERE m.conversation_id = $1
         ORDER BY m.created_at DESC
         LIMIT 100
       ) recent_messages
       ORDER BY created_at ASC`,
      [req.params.conversationId],
    );
    return res.json(result.rows);
  },
);

app.post(
  "/api/chat/conversations/:conversationId/messages",
  requireAuth,
  async (req, res) => {
    const body = typeof req.body?.body === "string" ? req.body.body.trim() : "";
    if (!body || body.length > 4000) {
      return res.status(400).json({
        error: "Messages must be between 1 and 4000 characters",
      });
    }

    if (localDb) {
      const message = localDb.createMessage(
        req.params.conversationId,
        req.user.sub,
        body,
      );
      if (!message) {
        return res.status(404).json({ error: "Conversation was not found" });
      }
      return res.status(201).json(message);
    }

    const result = await pool.query(
      `INSERT INTO messages (conversation_id, sender_id, body)
       SELECT $1, $2, $3
       WHERE EXISTS (
         SELECT 1 FROM conversation_members
         WHERE conversation_id = $1 AND user_id = $2
       )
       RETURNING id, conversation_id, sender_id, body, created_at`,
      [req.params.conversationId, req.user.sub, body],
    );
    if (!result.rows[0]) {
      return res.status(404).json({ error: "Conversation was not found" });
    }
    return res.status(201).json(result.rows[0]);
  },
);

app.use((_req, res) => {
  res.status(404).json({ error: "API route not found" });
});

app.use((error, _req, res, _next) => {
  if (error instanceof SyntaxError && "body" in error) {
    return res.status(400).json({ error: "Request body must be valid JSON" });
  }
  console.error(error.message);
  return res.status(500).json({ error: "Internal server error" });
});

async function start() {
  if (isProduction && !databaseUrl) {
    throw new Error("DATABASE_URL is required in production.");
  }
  if (!jwtSecret || jwtSecret.length < 32) {
    throw new Error("JWT_SECRET must be set to a random value of at least 32 characters.");
  }
  await runInitialMigration();
  app.listen(port, () => {
    console.log(
      `WalkSafe API listening on port ${port} (${localDb ? "local SQLite" : "PostgreSQL"})`,
    );
  });
}

start().catch((error) => {
  console.error("Unable to start WalkSafe API:", error.message);
  localDb?.close();
  pool?.end();
  process.exit(1);
});
