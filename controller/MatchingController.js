const mongoose = require('mongoose');
const Matching = require('../models/Matching');
const Recommendation = require('../models/Recommendation');

const ALLOWED_SORT_FIELDS = ['score', 'createdAt', 'updatedAt', 'etudiantId', 'offreId'];

function escapeRegex(text = '') {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseBoolFlag(value) {
  return value === true || value === 'true';
}

function handleControllerError(res, err) {
  if (err && (err.name === 'ValidationError' || err.name === 'CastError')) {
    return res.status(400).json({ error: err.message });
  }
  return res.status(500).json({ error: err.message });
}

// Fonction déplacée depuis services/matchingLogic.js
function evaluerMatch(etudiant = {}, offre = {}) {
  // 1. Critère éliminatoire (Type de stage obligatoire)
  if (
    offre.typeStageObligatoire &&
    etudiant.typeStage &&
    String(offre.typeStageObligatoire).toLowerCase().trim() !== String(etudiant.typeStage).toLowerCase().trim()
  ) {
    return {
      score: 0,
      estElimine: true,
      raisonElimination: `Type de stage incompatible : requis (${offre.typeStageObligatoire}), candidat (${etudiant.typeStage})`,
      isBoosted: false
    };
  }

  // 2. Calcul du score par compétences communes
  const compEtudiant = Array.isArray(etudiant.competences)
    ? [...new Set(etudiant.competences.map(c => String(c).toLowerCase().trim()).filter(Boolean))]
    : [];

  const compOffre = Array.isArray(offre.competencesRequises)
    ? [...new Set(offre.competencesRequises.map(c => String(c).toLowerCase().trim()).filter(Boolean))]
    : [];

  let scoreBase = 0;
  if (compOffre.length > 0) {
    const skillsCommuns = compOffre.filter(skill => compEtudiant.includes(skill));
    scoreBase = Math.round((skillsCommuns.length / compOffre.length) * 100);
  }

  // 3. Système de Boost (+20% plafonné à 100%)
  const boostActif = parseBoolFlag(etudiant.isBoosted) || parseBoolFlag(offre.isUrgent);
  const scoreFinal = boostActif ? Math.min(100, scoreBase + 20) : scoreBase;

  return {
    score: scoreFinal,
    estElimine: false,
    raisonElimination: null,
    isBoosted: boostActif
  };
}

// CREATE (POST) - Calcul du match + Recommandation Automatique si score >= 70%
exports.createMatch = async (req, res) => {
  try {
    const { etudiant, offre } = req.body || {};

    if (!String(etudiant?.id ?? '').trim() || !String(offre?.id ?? '').trim()) {
      return res.status(400).json({
        error: "Les champs 'etudiant.id' et 'offre.id' sont obligatoires"
      });
    }

    const resultat = evaluerMatch(etudiant, offre);

    const match = await Matching.create({
      etudiantId: String(etudiant.id).trim(),
      offreId: String(offre.id).trim(),
      ...resultat
    });

    // Règle Métier : Si score >= 70% et non éliminé -> génération automatique d'une recommandation
    let autoRecommendation = null;
    if (!resultat.estElimine && resultat.score >= 70) {
      const dejaRecommandee = await Recommendation.findOne({
        source: 'ALGORITHME_MATCHING',
        etudiantCibleId: match.etudiantId,
        offreId: match.offreId
      });

      if (!dejaRecommandee) {
        autoRecommendation = await Recommendation.create({
          source: 'ALGORITHME_MATCHING',
          etudiantCibleId: match.etudiantId,
          offreId: match.offreId,
          commentaire: `Excellente compatibilité détectée automatiquement (${resultat.score}%) !`,
          isUrgente: resultat.isBoosted || false,
          statut: 'ENVOYEE'
        });
      }
    }

    return res.status(201).json({
      match,
      recommandationAutomatique: autoRecommendation
        ? "Recommandation générée automatiquement (Score >= 70%)"
        : "Aucune recommandation générée (Score < 70%, éliminé, ou déjà existante)"
    });
  } catch (err) {
    return handleControllerError(res, err);
  }
};

// READ : GET ALL avec Filter + Recherche + Trie + Pagination
exports.getAllMatchings = async (req, res) => {
  try {
    const {
      etudiantId,
      isBoosted,
      estElimine,
      search,
      sortBy,
      order,
      page = 1,
      limit = 10
    } = req.query;

    const filter = {};
    if (etudiantId && String(etudiantId).trim() !== '') filter.etudiantId = String(etudiantId).trim();
    if (isBoosted === 'true' || isBoosted === 'false') filter.isBoosted = isBoosted === 'true';
    if (estElimine === 'true' || estElimine === 'false') filter.estElimine = estElimine === 'true';

    if (search && String(search).trim() !== '') {
      const safeSearch = escapeRegex(String(search).trim());
      filter.$or = [
        { offreId: { $regex: safeSearch, $options: 'i' } },
        { raisonElimination: { $regex: safeSearch, $options: 'i' } }
      ];
    }

    const sortField = ALLOWED_SORT_FIELDS.includes(sortBy) ? sortBy : 'score';
    const sortOrder = order === 'asc' ? 1 : -1;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [matches, total] = await Promise.all([
      Matching.find(filter)
        .sort({ [sortField]: sortOrder })
        .skip(skip)
        .limit(limitNum),
      Matching.countDocuments(filter)
    ]);

    return res.json({
      total,
      page: pageNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
      data: matches
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// GET BY ID
exports.getMatchById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Identifiant de match invalide" });
    }

    const match = await Matching.findById(req.params.id);
    if (!match) return res.status(404).json({ message: "Match introuvable" });
    return res.json(match);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// UPDATE (PUT)
exports.updateMatch = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Identifiant de match invalide" });
    }

    const allowedUpdates = ['score', 'estElimine', 'raisonElimination', 'isBoosted', 'offreId', 'etudiantId'];
    const updates = {};
    for (const key of allowedUpdates) {
      if (req.body && req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    const updated = await Matching.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(404).json({ message: "Match introuvable" });
    return res.json(updated);
  } catch (err) {
    return handleControllerError(res, err);
  }
};

// Statistiques Métier (Stats)
exports.getMatchingStats = async (req, res) => {
  try {
    const [totalMatchings, totalBoosted, totalElimines, avgResult] = await Promise.all([
      Matching.countDocuments(),
      Matching.countDocuments({ isBoosted: true }),
      Matching.countDocuments({ estElimine: true }),
      Matching.aggregate([
        { $group: { _id: null, moyenneScore: { $avg: "$score" } } }
      ])
    ]);

    const moyenneScore = avgResult.length > 0 && avgResult[0].moyenneScore != null
      ? Math.round(avgResult[0].moyenneScore)
      : 0;

    return res.json({
      totalMatchings,
      totalBoosted,
      totalElimines,
      moyenneScore: `${moyenneScore}%`
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// DELETE
exports.deleteMatch = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Identifiant de match invalide" });
    }

    const deleted = await Matching.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Match introuvable" });
    return res.json({ message: "Match supprimé avec succès" });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};