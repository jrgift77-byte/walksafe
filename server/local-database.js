const fs = require("fs");
const path = require("path");
const { randomUUID } = require("crypto");
const { DatabaseSync } = require("node:sqlite");

class LocalDatabase {
  constructor(filePath) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    this.database = new DatabaseSync(filePath);
    this.database.exec("PRAGMA foreign_keys = ON");
    this.database.exec(`
      CREATE TABLE IF NOT EXISTS roles (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL UNIQUE,
        description TEXT
      );
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        full_name TEXT NOT NULL,
        email TEXT UNIQUE COLLATE NOCASE,
        phone TEXT UNIQUE,
        password_hash TEXT NOT NULL,
        role_id TEXT NOT NULL REFERENCES roles(id),
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        is_active INTEGER NOT NULL DEFAULT 1,
        CHECK (email IS NOT NULL OR phone IS NOT NULL)
      );
      CREATE TABLE IF NOT EXISTS animal_species (
        id INTEGER PRIMARY KEY,
        common_name TEXT NOT NULL UNIQUE,
        risk_category TEXT NOT NULL,
        description TEXT
      );
      CREATE TABLE IF NOT EXISTS user_preferences (
        user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        push_enabled INTEGER NOT NULL DEFAULT 1,
        sms_enabled INTEGER NOT NULL DEFAULT 0,
        sound_enabled INTEGER NOT NULL DEFAULT 1,
        location_sharing INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS emergency_contacts (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        contact_name TEXT NOT NULL,
        phone TEXT NOT NULL,
        relationship TEXT
      );
      CREATE TABLE IF NOT EXISTS sightings (
        id TEXT PRIMARY KEY,
        reported_by TEXT NOT NULL REFERENCES users(id),
        species_id INTEGER NOT NULL REFERENCES animal_species(id),
        latitude REAL NOT NULL CHECK (latitude BETWEEN -90 AND 90),
        longitude REAL NOT NULL CHECK (longitude BETWEEN -180 AND 180),
        description TEXT,
        sighted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        status TEXT NOT NULL DEFAULT 'pending',
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS routes (
        id TEXT PRIMARY KEY,
        created_by TEXT NOT NULL REFERENCES users(id),
        route_name TEXT,
        start_latitude REAL NOT NULL,
        start_longitude REAL NOT NULL,
        end_latitude REAL NOT NULL,
        end_longitude REAL NOT NULL,
        risk_level TEXT,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS emergency_reports (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id),
        latitude REAL,
        longitude REAL,
        description TEXT,
        status TEXT NOT NULL DEFAULT 'open',
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS notifications (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        alert_id TEXT,
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        channel TEXT NOT NULL,
        is_read INTEGER NOT NULL DEFAULT 0,
        sent_at TEXT
      );
      CREATE TABLE IF NOT EXISTS conversations (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL CHECK (type IN ('direct', 'group')),
        name TEXT,
        created_by TEXT NOT NULL REFERENCES users(id),
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS conversation_members (
        conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        joined_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        last_read_at TEXT,
        PRIMARY KEY (conversation_id, user_id)
      );
      CREATE TABLE IF NOT EXISTS messages (
        id TEXT PRIMARY KEY,
        conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
        sender_id TEXT NOT NULL REFERENCES users(id),
        body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 4000),
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_conversation_members_user
        ON conversation_members(user_id, conversation_id);
      CREATE INDEX IF NOT EXISTS idx_messages_conversation_created
        ON messages(conversation_id, created_at);
    `);

    const roles = [
      ["community_member", "Community member safety application access"],
      ["ranger", "Wildlife report verification and alert management"],
      ["community_leader", "Community safety coordination"],
      ["admin", "System administration"],
    ];
    const insertRole = this.database.prepare(
      "INSERT OR IGNORE INTO roles (id, name, description) VALUES (?, ?, ?)",
    );
    for (const [name, description] of roles) {
      insertRole.run(randomUUID(), name, description);
    }

    const species = [
      ["Elephant", "high"],
      ["Lion", "high"],
      ["Buffalo", "high"],
      ["Leopard", "high"],
      ["Hippo", "high"],
      ["Snake", "moderate"],
      ["Hyena", "moderate"],
      ["Vervet Monkey", "low"],
    ];
    const insertSpecies = this.database.prepare(
      "INSERT OR IGNORE INTO animal_species (common_name, risk_category) VALUES (?, ?)",
    );
    for (const [name, risk] of species) {
      insertSpecies.run(name, risk);
    }
  }

  createAccount({ fullName, email, phone, passwordHash, emergencyPhone }) {
    const id = randomUUID();
    const role = this.database
      .prepare("SELECT id FROM roles WHERE name = ?")
      .get("community_member");
    if (!role) {
      throw new Error("Local database role seed is missing");
    }

    this.database.exec("BEGIN IMMEDIATE");
    try {
      this.database
        .prepare(
          `INSERT INTO users (id, full_name, email, phone, password_hash, role_id)
           VALUES (?, ?, ?, ?, ?, ?)`,
        )
        .run(id, fullName, email || null, phone || null, passwordHash, role.id);
      this.database
        .prepare("INSERT INTO user_preferences (user_id) VALUES (?)")
        .run(id);
      if (emergencyPhone) {
        this.database
          .prepare(
            `INSERT INTO emergency_contacts
             (id, user_id, contact_name, phone, relationship)
             VALUES (?, ?, 'Emergency Contact', ?, 'Emergency')`,
          )
          .run(randomUUID(), id, emergencyPhone);
      }
      this.database.exec("COMMIT");
    } catch (error) {
      this.database.exec("ROLLBACK");
      throw error;
    }

    return {
      id,
      full_name: fullName,
      email: email || null,
      phone: phone || null,
    };
  }

  findUserByLogin(email, phone) {
    return this.database
      .prepare(
        `SELECT id, full_name, email, phone, password_hash
         FROM users
         WHERE is_active = 1
           AND ((? IS NOT NULL AND email = ?) OR (? IS NOT NULL AND phone = ?))
         LIMIT 1`,
      )
      .get(email || null, email || null, phone || null, phone || null);
  }

  findUserById(id) {
    return this.database
      .prepare(
        `SELECT id, full_name AS fullName, email, phone
         FROM users WHERE id = ? AND is_active = 1`,
      )
      .get(id);
  }

  getPreferences(userId) {
    const preferences = this.database
      .prepare(
        `SELECT push_enabled, sms_enabled, sound_enabled, location_sharing
         FROM user_preferences WHERE user_id = ?`,
      )
      .get(userId);
    if (!preferences) return preferences;

    return {
      push_enabled: Boolean(preferences.push_enabled),
      sms_enabled: Boolean(preferences.sms_enabled),
      sound_enabled: Boolean(preferences.sound_enabled),
      location_sharing: Boolean(preferences.location_sharing),
    };
  }

  updatePreferences(userId, preferences) {
    this.database
      .prepare(
        `INSERT INTO user_preferences
         (user_id, push_enabled, sms_enabled, sound_enabled, location_sharing)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT (user_id) DO UPDATE SET
           push_enabled = excluded.push_enabled,
           sms_enabled = excluded.sms_enabled,
           sound_enabled = excluded.sound_enabled,
           location_sharing = excluded.location_sharing`,
      )
      .run(
        userId,
        Number(preferences.pushEnabled),
        Number(preferences.smsEnabled),
        Number(preferences.soundEnabled),
        Number(preferences.locationSharing),
      );
    return this.getPreferences(userId);
  }

  createSighting(userId, species, latitude, longitude, description) {
    const speciesRecord = this.database
      .prepare("SELECT id FROM animal_species WHERE common_name = ?")
      .get(species);
    if (!speciesRecord) return null;

    const sighting = {
      id: randomUUID(),
      latitude,
      longitude,
      description: description || null,
      sighted_at: new Date().toISOString(),
      status: "pending",
    };
    this.database
      .prepare(
        `INSERT INTO sightings
         (id, reported_by, species_id, latitude, longitude, description, sighted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        sighting.id,
        userId,
        speciesRecord.id,
        latitude,
        longitude,
        sighting.description,
        sighting.sighted_at,
      );
    return sighting;
  }

  listSightings() {
    return this.database
      .prepare(
        `SELECT s.id, s.latitude, s.longitude, s.description, s.sighted_at,
                s.status, s.created_at, a.common_name AS species
         FROM sightings s
         JOIN animal_species a ON a.id = s.species_id
         WHERE s.status = 'verified'
         ORDER BY s.sighted_at DESC
         LIMIT 100`,
      )
      .all();
  }

  listRoutes(userId) {
    return this.database
      .prepare(
        `SELECT id, route_name, risk_level, start_latitude, start_longitude,
                end_latitude, end_longitude, created_at
         FROM routes
         WHERE created_by = ?
         ORDER BY created_at DESC
         LIMIT 100`,
      )
      .all(userId);
  }

  createRoute(userId, route) {
    const savedRoute = {
      id: randomUUID(),
      ...route,
      created_at: new Date().toISOString(),
    };
    this.database
      .prepare(
        `INSERT INTO routes
         (id, created_by, route_name, start_latitude, start_longitude,
          end_latitude, end_longitude, risk_level)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        savedRoute.id,
        userId,
        route.routeName || null,
        route.startLatitude,
        route.startLongitude,
        route.endLatitude,
        route.endLongitude,
        route.riskLevel || null,
      );
    return savedRoute;
  }

  createEmergencyReport(userId, report) {
    const savedReport = {
      id: randomUUID(),
      ...report,
      status: "open",
      created_at: new Date().toISOString(),
    };
    this.database
      .prepare(
        `INSERT INTO emergency_reports
         (id, user_id, latitude, longitude, description, status)
         VALUES (?, ?, ?, ?, ?, 'open')`,
      )
      .run(
        savedReport.id,
        userId,
        report.latitude,
        report.longitude,
        report.description,
      );
    return savedReport;
  }

  listNotifications(userId) {
    return this.database
      .prepare(
        `SELECT id, alert_id, title, message, channel, is_read, sent_at
         FROM notifications WHERE user_id = ?
         ORDER BY sent_at DESC`,
      )
      .all(userId);
  }

  listChatUsers(userId, search) {
    return this.database
      .prepare(
        `SELECT id, full_name AS "fullName"
         FROM users
         WHERE is_active = 1 AND id != ?
           AND (? = '' OR full_name LIKE ?)
         ORDER BY full_name COLLATE NOCASE
         LIMIT 30`,
      )
      .all(userId, search, `%${search}%`);
  }

  createDirectConversation(userId, participantId) {
    const participant = this.database
      .prepare("SELECT id FROM users WHERE id = ? AND is_active = 1")
      .get(participantId);
    if (!participant || participantId === userId) return null;

    this.database.exec("BEGIN IMMEDIATE");
    try {
      const existing = this.database
        .prepare(
          `SELECT c.id
           FROM conversations c
           JOIN conversation_members mine
             ON mine.conversation_id = c.id AND mine.user_id = ?
           JOIN conversation_members peer
             ON peer.conversation_id = c.id AND peer.user_id = ?
           WHERE c.type = 'direct'
           LIMIT 1`,
        )
        .get(userId, participantId);
      if (existing) {
        this.database.exec("COMMIT");
        return existing.id;
      }

      const conversationId = randomUUID();
      this.database
        .prepare(
          "INSERT INTO conversations (id, type, created_by) VALUES (?, 'direct', ?)",
        )
        .run(conversationId, userId);
      const insertMember = this.database.prepare(
        "INSERT INTO conversation_members (conversation_id, user_id) VALUES (?, ?)",
      );
      insertMember.run(conversationId, userId);
      insertMember.run(conversationId, participantId);
      this.database.exec("COMMIT");
      return conversationId;
    } catch (error) {
      this.database.exec("ROLLBACK");
      throw error;
    }
  }

  listConversations(userId) {
    return this.database
      .prepare(
        `SELECT c.id, c.type,
                COALESCE(c.name, (
                  SELECT u.full_name
                  FROM conversation_members other_member
                  JOIN users u ON u.id = other_member.user_id
                  WHERE other_member.conversation_id = c.id
                    AND other_member.user_id != ?
                  LIMIT 1
                )) AS title,
                (SELECT m.body FROM messages m
                 WHERE m.conversation_id = c.id
                 ORDER BY m.created_at DESC LIMIT 1) AS last_message,
                (SELECT m.created_at FROM messages m
                 WHERE m.conversation_id = c.id
                 ORDER BY m.created_at DESC LIMIT 1) AS updated_at,
                (SELECT COUNT(*) FROM messages m
                 WHERE m.conversation_id = c.id AND m.sender_id != ?
                   AND m.created_at > COALESCE(mine.last_read_at, mine.joined_at)
                ) AS unread_count
         FROM conversations c
         JOIN conversation_members mine
           ON mine.conversation_id = c.id AND mine.user_id = ?
         ORDER BY COALESCE(
           (SELECT m.created_at FROM messages m
            WHERE m.conversation_id = c.id
            ORDER BY m.created_at DESC LIMIT 1),
           c.created_at
         ) DESC
         LIMIT 100`,
      )
      .all(userId, userId, userId);
  }

  listMessages(conversationId, userId) {
    const membership = this.database
      .prepare(
        "SELECT 1 FROM conversation_members WHERE conversation_id = ? AND user_id = ?",
      )
      .get(conversationId, userId);
    if (!membership) return null;

    const messages = this.database
      .prepare(
        `SELECT * FROM (
           SELECT m.id, m.conversation_id, m.sender_id, m.body, m.created_at,
                  u.full_name AS sender_name
           FROM messages m
           JOIN users u ON u.id = m.sender_id
           WHERE m.conversation_id = ?
           ORDER BY m.created_at DESC
           LIMIT 100
         )
         ORDER BY created_at ASC`,
      )
      .all(conversationId);
    this.database
      .prepare(
        `UPDATE conversation_members SET last_read_at = ?
         WHERE conversation_id = ? AND user_id = ?`,
      )
      .run(new Date().toISOString(), conversationId, userId);
    return messages;
  }

  createMessage(conversationId, senderId, body) {
    const membership = this.database
      .prepare(
        "SELECT 1 FROM conversation_members WHERE conversation_id = ? AND user_id = ?",
      )
      .get(conversationId, senderId);
    if (!membership) return null;

    const message = {
      id: randomUUID(),
      conversation_id: conversationId,
      sender_id: senderId,
      body,
      created_at: new Date().toISOString(),
    };
    this.database
      .prepare(
        `INSERT INTO messages (id, conversation_id, sender_id, body, created_at)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run(
        message.id,
        message.conversation_id,
        message.sender_id,
        message.body,
        message.created_at,
      );
    return message;
  }

  close() {
    this.database.close();
  }
}

module.exports = { LocalDatabase };
