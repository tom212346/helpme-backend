// ─────────────────────────────────────────
// RUNNER DE MIGRATIONS — HelpMe
// Lance toutes les migrations dans l'ordre
// ─────────────────────────────────────────

require('dotenv').config();
const pool = require('../config/db');

const migrations = [
  require('./001_create_users'),
  require('./002_create_posts'),
  require('./003_create_requests'),
  require('./004_create_conversations_messages'),
  require('./005_create_reviews'),
];

async function run() {
  const client = await pool.connect();

  try {
    // Table de suivi des migrations
    await client.query(`
      CREATE TABLE IF NOT EXISTS _migrations (
        id         SERIAL      PRIMARY KEY,
        name       VARCHAR(255) NOT NULL UNIQUE,
        run_at     TIMESTAMPTZ  DEFAULT NOW()
      );
    `);

    console.log('\n🚀 Démarrage des migrations HelpMe...\n');

    for (const migration of migrations) {
      // Vérifier si déjà exécutée
      const { rows } = await client.query(
        'SELECT id FROM _migrations WHERE name = $1',
        [migration.name]
      );

      if (rows.length > 0) {
        console.log(`⏭️  ${migration.name} — déjà exécutée`);
        continue;
      }

      // Exécuter dans une transaction
      await client.query('BEGIN');
      try {
        await client.query(migration.sql);
        await client.query(
          'INSERT INTO _migrations(name) VALUES($1)',
          [migration.name]
        );
        await client.query('COMMIT');
        console.log(`✅ ${migration.name} — OK`);
      } catch (err) {
        await client.query('ROLLBACK');
        console.error(`❌ ${migration.name} — ERREUR:`, err.message);
        throw err;
      }
    }

    console.log('\n🎉 Toutes les migrations sont terminées !\n');
    console.log('Tables créées dans helpme_db :');
    console.log('  ✓ users');
    console.log('  ✓ posts + post_likes');
    console.log('  ✓ requests');
    console.log('  ✓ conversations + messages + unread_counts');
    console.log('  ✓ reviews');

  } finally {
    client.release();
    await pool.end();
  }
}

run().catch(err => {
  console.error('Migration échouée :', err);
  process.exit(1);
});