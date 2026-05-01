// ─────────────────────────────────────────
// SEED — HelpMe
// Données de test pour le développement
// ─────────────────────────────────────────

require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool   = require('../src/config/db');

async function seed() {
  const client = await pool.connect();

  try {
    console.log('\n🌱 Démarrage du seed HelpMe...\n');
    await client.query('BEGIN');

    // ── Hash du mot de passe test ────────────
    const hash = await bcrypt.hash('test123', 12);

    // ── Supprimer les données existantes ─────
    await client.query(`
      DELETE FROM reviews;
      DELETE FROM messages;
      DELETE FROM unread_counts;
      DELETE FROM conversations;
      DELETE FROM requests;
      DELETE FROM post_likes;
      DELETE FROM posts;
      DELETE FROM users;
    `);
    console.log('🗑️  Données existantes supprimées');

    // ── Clients ──────────────────────────────
    const { rows: clients } = await client.query(`
      INSERT INTO users
        (role, first_name, last_name, phone, email, password_hash)
      VALUES
        ('client', 'Aïcha',   'Koumba',   '077111111', 'client@test.com',   $1),
        ('client', 'Marc',    'Dibangou', '077222222', 'marc@test.com',     $1),
        ('client', 'Sophie',  'Mba',      '077333333', 'sophie@test.com',   $1)
      RETURNING id, first_name, last_name
    `, [hash]);
    console.log(`✅ ${clients.length} clients créés`);

    // ── Prestataires ─────────────────────────
    const { rows: providers } = await client.query(`
      INSERT INTO users
        (role, first_name, last_name, phone, email, password_hash,
         category, price, provider_type, bio, available,
         lat, lng)
      VALUES
        ('provider', 'Jean-Baptiste', 'Moussavou', '066111111', 'provider@test.com', $1,
         'Plomberie', 5000, 'professional',
         'Plombier pro avec 10 ans d expérience à Libreville.',
         true, 0.3944, 9.4556),

        ('provider', 'Marie-Claire',  'Ondo',      '066222222', 'marie@test.com', $1,
         'Ménage', 3000, 'professional',
         'Service de ménage complet, repassage et rangement.',
         true, 0.3954, 9.4496),

        ('provider', 'Pierre',        'Nzamba',    '066333333', 'pierre@test.com', $1,
         'Électricité', 7500, 'professional',
         'Électricien certifié, installation et dépannage.',
         false, 0.3884, 9.4576),

        ('provider', 'Sandra',        'Obame',     '066444444', 'sandra@test.com', $1,
         'Jardinage', 4000, 'self-taught',
         'Entretien de jardin, taille de haies et tonte.',
         true, 0.3914, 9.4476),

        ('provider', 'Gilles',        'Mba',       '066555555', 'gilles@test.com', $1,
         'Peinture', 6000, 'professional',
         'Peinture intérieure et extérieure, travail soigné.',
         true, 0.3864, 9.4526)
      RETURNING id, first_name, last_name, category
    `, [hash]);
    console.log(`✅ ${providers.length} prestataires créés`);

    // ── Publications ──────────────────────────
    const postData = [
      [providers[0].id, 'Réparation de fuites, installation robinetterie et débouchage. Intervention rapide à domicile.', 5000],
      [providers[1].id, 'Service de ménage complet : nettoyage, repassage, rangement. Disponible lun-sam.', 3000],
      [providers[2].id, 'Électricien certifié. Installation, dépannage, tableau électrique. Devis gratuit.', 7500],
      [providers[3].id, 'Entretien jardin, taille haies, tonte pelouse. Transformation de vos espaces verts.', 4000],
      [providers[4].id, 'Peinture intérieure et extérieure. Travail propre et soigné garanti.', 6000],
    ];

    for (const [providerId, description, price] of postData) {
      await client.query(
        `INSERT INTO posts (provider_id, description, price) VALUES ($1, $2, $3)`,
        [providerId, description, price]
      );
    }
    console.log(`✅ ${postData.length} publications créées`);

    // ── Demande + conversation + messages ─────
    const { rows: reqRows } = await client.query(
      `INSERT INTO requests
         (client_id, provider_id, description, is_emergency, status, accepted_at)
       VALUES ($1, $2, $3, false, 'accepted', NOW())
       RETURNING id`,
      [clients[0].id, providers[0].id, 'J\'ai une fuite sous l\'évier, besoin d\'une intervention rapide.']
    );

    const { rows: convRows } = await client.query(
      `INSERT INTO conversations
         (request_id, client_id, provider_id, last_message)
       VALUES ($1, $2, $3, 'Je serai chez vous dans 20 minutes !')
       RETURNING id`,
      [reqRows[0].id, clients[0].id, providers[0].id]
    );

    const convId = convRows[0].id;

    const messagesData = [
      [providers[0].id, 'Bonjour ! J\'ai bien reçu votre demande pour la fuite.'],
      [clients[0].id,   'Oui, c\'est urgent, l\'eau coule beaucoup.'],
      [providers[0].id, 'Pas de problème, je peux intervenir maintenant.'],
      [clients[0].id,   'Je suis au 12 rue des Cocotiers, Libreville.'],
      [providers[0].id, 'Je serai chez vous dans 20 minutes !'],
    ];

    for (const [senderId, text] of messagesData) {
      await client.query(
        `INSERT INTO messages (conversation_id, sender_id, text, status)
         VALUES ($1, $2, $3, 'read')`,
        [convId, senderId, text]
      );
    }
    console.log('✅ 1 conversation + 5 messages créés');

    // ── Avis ──────────────────────────────────
    const completedReq = await client.query(
      `UPDATE requests SET status = 'completed', completed_at = NOW()
       WHERE id = $1 RETURNING id`,
      [reqRows[0].id]
    );

    await client.query(
      `INSERT INTO reviews
         (provider_id, client_id, request_id, rating, comment, mission_type)
       VALUES ($1, $2, $3, 5, 'Excellent travail ! Rapide et professionnel.', 'Réparation fuite')`,
      [providers[0].id, clients[0].id, reqRows[0].id]
    );
    console.log('✅ 1 avis créé (note recalculée automatiquement)');

    await client.query('COMMIT');

    console.log('\n🎉 Seed terminé avec succès !\n');
    console.log('Comptes de test :');
    console.log('  👤 Client      → client@test.com   / test123');
    console.log('  🔧 Prestataire → provider@test.com / test123');
    console.log('  + 4 autres prestataires (marie, pierre, sandra, gilles @test.com)\n');

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Seed échoué :', err.message);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch(() => process.exit(1));