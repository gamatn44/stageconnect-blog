const Blog = require("../models/blog");
const Commentaire = require("../models/commentaire");
const crypto = require("crypto");

// ---------- GRAVATAR ----------
// Gravatar donne une photo à partir de l'email : on envoie le "hash" MD5 de l'email
// d=identicon -> si l'email n'a pas de compte Gravatar, on reçoit un motif géométrique unique
function gravatarUrl(email, taille = 200) {
  const hash = crypto
    .createHash("md5")
    .update(String(email).trim().toLowerCase())
    .digest("hex");
  return `https://www.gravatar.com/avatar/${hash}?s=${taille}&d=identicon`;
}

// ---------- BADGES ----------
// chaque badge = une condition sur les statistiques de l'auteur
const badges = [
  { code: "premier-article", nom: "Premier article", icone: "✍️", description: "A publié son premier blog", condition: (s) => s.nbBlogs >= 1 },
  { code: "auteur-prolifique", nom: "Auteur prolifique", icone: "📚", description: "A publié au moins 3 blogs", condition: (s) => s.nbBlogs >= 3 },
  { code: "premier-like", nom: "Premier like", icone: "👍", description: "A reçu son premier like", condition: (s) => s.likesRecus >= 1 },
  { code: "populaire", nom: "Populaire", icone: "🔥", description: "A reçu au moins 20 likes", condition: (s) => s.likesRecus >= 20 },
  { code: "star", nom: "Star", icone: "⭐", description: "A reçu au moins 30 likes", condition: (s) => s.likesRecus >= 30 },
  { code: "premier-commentaire", nom: "Premier commentaire", icone: "💬", description: "A écrit son premier commentaire", condition: (s) => s.commentairesEcrits >= 1 },
  { code: "bavard", nom: "Bavard", icone: "🗣️", description: "A écrit au moins 5 commentaires", condition: (s) => s.commentairesEcrits >= 5 },
  { code: "lance-debat", nom: "Lance le débat", icone: "🎤", description: "A reçu au moins 5 commentaires sur ses blogs", condition: (s) => s.commentairesRecus >= 5 },
];

// renvoie la liste des badges gagnés + ceux qui restent à débloquer
function calculerBadges(stats) {
  const gagnes = [];
  const aDebloquer = [];
  badges.forEach(({ condition, ...badge }) => {
    if (condition(stats)) gagnes.push(badge);
    else aDebloquer.push(badge);
  });
  return { gagnes, aDebloquer };
}

// calcule les statistiques de TOUS les auteurs, regroupées par email
async function statsDesAuteurs() {
  const [blogs, commentairesEcrits, commentairesRecus] = await Promise.all([
    // blogs publiés et likes reçus
    Blog.aggregate([
      { $group: { _id: "$email", auteur: { $first: "$auteur" }, nbBlogs: { $sum: 1 }, likesRecus: { $sum: "$likes" } } },
    ]),
    // commentaires écrits
    Commentaire.aggregate([
      { $group: { _id: "$email", auteur: { $first: "$auteur" }, nb: { $sum: 1 } } },
    ]),
    // commentaires reçus sur ses blogs (jointure commentaire -> blog)
    Commentaire.aggregate([
      { $lookup: { from: "blogs", localField: "blog", foreignField: "_id", as: "blog" } },
      { $unwind: "$blog" },
      { $group: { _id: "$blog.email", nb: { $sum: 1 } } },
    ]),
  ]);

  // on fusionne tout dans un objet { email: {stats} }
  const auteurs = {};
  const getAuteur = (email, nom) => {
    if (!auteurs[email]) {
      auteurs[email] = { email, auteur: nom, nbBlogs: 0, likesRecus: 0, commentairesEcrits: 0, commentairesRecus: 0 };
    }
    return auteurs[email];
  };

  blogs.forEach((b) => Object.assign(getAuteur(b._id, b.auteur), { nbBlogs: b.nbBlogs, likesRecus: b.likesRecus }));
  commentairesEcrits.forEach((c) => (getAuteur(c._id, c.auteur).commentairesEcrits = c.nb));
  commentairesRecus.forEach((c) => {
    if (auteurs[c._id]) auteurs[c._id].commentairesRecus = c.nb;
  });

  return auteurs;
}

// construit la fiche d'un auteur : stats + avatar Gravatar + badges
function ficheAuteur(stats) {
  const { gagnes, aDebloquer } = calculerBadges(stats);
  return {
    auteur: stats.auteur,
    email: stats.email,
    avatar: gravatarUrl(stats.email),
    stats: {
      nbBlogs: stats.nbBlogs,
      likesRecus: stats.likesRecus,
      commentairesEcrits: stats.commentairesEcrits,
      commentairesRecus: stats.commentairesRecus,
    },
    nbBadges: gagnes.length,
    badges: gagnes,
    aDebloquer,
  };
}

// GET /auteurs : tous les auteurs, classés par nombre de badges
async function showallauteurs(req, res) {
  try {
    const auteurs = await statsDesAuteurs();
    const liste = Object.values(auteurs)
      .map(ficheAuteur)
      .map(({ aDebloquer, ...fiche }) => fiche) // on n'affiche pas les badges à débloquer dans la liste
      .sort((a, b) => b.nbBadges - a.nbBadges || b.stats.likesRecus - a.stats.likesRecus);
    res.status(200).json(liste);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

// GET /auteurs/:email : profil complet d'un auteur + ses blogs
async function showauteur(req, res) {
  try {
    const email = req.params.email.toLowerCase();
    const auteurs = await statsDesAuteurs();
    if (!auteurs[email]) return res.status(404).json({ message: "auteur introuvable" });

    const sesBlogs = await Blog.find({ email }).select("titre categorie likes createdAt").sort({ createdAt: -1 });
    res.status(200).json({ ...ficheAuteur(auteurs[email]), blogs: sesBlogs });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

module.exports = { showallauteurs, showauteur };