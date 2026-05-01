// ─────────────────────────────────────────
// GESTIONNAIRE D'ERREURS GLOBAL — HelpMe
// ─────────────────────────────────────────

module.exports = (err, req, res, next) => {
  console.error('❌ Erreur :', err.message);

  // Contrainte unique PostgreSQL
  if (err.code === '23505') {
    const field = err.detail?.match(/\(([^)]+)\)/)?.[1] ?? 'champ';
    return res.status(409).json({ message: `Ce ${field} est déjà utilisé.` });
  }

  // Clé étrangère invalide
  if (err.code === '23503') {
    return res.status(400).json({ message: 'Référence invalide.' });
  }

  // JWT
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ message: 'Token invalide.' });
  }
  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({ message: 'Token expiré, reconnectez-vous.' });
  }

  // Erreur générique
  const status  = err.status  ?? 500;
  const message = err.message ?? 'Erreur serveur interne.';
  res.status(status).json({ message });
};