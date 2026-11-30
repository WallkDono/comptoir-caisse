/* Réglages de connexion Supabase (valeurs publiques, protégées par les règles RLS).
   Supabase > Project Settings > API : "Project URL" et clé "publishable" (ou "anon").
   Ne mettez JAMAIS la clé secrète / service_role ici. Videz les deux valeurs pour un mode démo local. */
window.COMPTOIR_CONFIG = {
  supabaseUrl: 'https://hjmmufwspvgemffbtcux.supabase.co',
  supabaseKey: 'sb_publishable_8Xah9MKCIQBJm0qF7ZNGgA_QZs3C77o',
  // false = pas d'écran de connexion : l'app s'ouvre directement, en administrateur.
  // À utiliser avec supabase/sans-connexion.sql. Remettre true pour réactiver les comptes.
  login: false
};
