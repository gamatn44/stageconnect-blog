const mongoose = require('mongoose');
const axios = require('axios');
const cheerio = require('cheerio');
const Recommendation = require('../models/Recommendation');

const ALLOWED_SORT_FIELDS = ['createdAt', 'updatedAt', 'statut', 'source', 'isUrgente'];

function escapeRegex(text = '') {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseOptionalBoolean(value) {
  if (value === true || value === 'true') return true;
  if (value === false || value === 'false') return false;
  return undefined;
}

function isNonEmptyString(value) {
  return typeof value === 'string' ? value.trim() !== '' : value !== undefined && value !== null && String(value).trim() !== '';
}

function handleControllerError(res, err) {
  if (err && (err.name === 'ValidationError' || err.name === 'CastError')) {
    return res.status(400).json({ error: err.message });
  }
  return res.status(500).json({ error: err.message });
}

// Fonction déplacée depuis services/linkedinScraperService.js
async function scrapeLinkedInRecommendations(etudiantId, domainKeyword = 'Stage Node.js', location = 'Tunisie') {
  const cleanEtudiantId = String(etudiantId).trim();
  const cleanKeyword = isNonEmptyString(domainKeyword) ? String(domainKeyword).trim() : 'Stage Node.js';
  const cleanLocation = isNonEmptyString(location) ? String(location).trim() : 'Tunisie';

  const url = `https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search?keywords=${encodeURIComponent(cleanKeyword)}&location=${encodeURIComponent(cleanLocation)}&start=0`;

  const { data: html } = await axios.get(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    },
    timeout: 10000
  });

  const $ = cheerio.load(html);
  const offresScrappees = [];

  $('li').each((i, el) => {
    if (offresScrappees.length >= 5) return false;
    const titrePoste = $(el).find('.base-search-card__title').text().trim();
    const entreprise = $(el).find('.base-search-card__subtitle').text().trim();
    const lieu = $(el).find('.job-search-card__location').text().trim();
    const lien = $(el).find('a.base-card__full-link, a.base-search-card__full-link').attr('href') || '';

    if (titrePoste && entreprise) {
      offresScrappees.push({ titrePoste, entreprise, lieu, lien });
    }
  });

  const nouvellesRecommandations = [];
  for (const item of offresScrappees) {
    // Vérification Anti-Doublon
    const existeDeja = await Recommendation.findOne({
      source: 'LINKEDIN_SCRAPING',
      etudiantCibleId: cleanEtudiantId,
      'linkedInData.titrePoste': item.titrePoste,
      'linkedInData.entreprise': item.entreprise
    });

    if (!existeDeja) {
      const rec = await Recommendation.create({
        source: 'LINKEDIN_SCRAPING',
        etudiantCibleId: cleanEtudiantId,
        linkedInData: item,
        commentaire: `Offre LinkedIn (${cleanKeyword}) trouvée à ${item.lieu}`,
        isUrgente: false,
        statut: 'ENVOYEE'
      });
      nouvellesRecommandations.push(rec);
    }
  }

  return nouvellesRecommandations;
}

// 1. CREATE NORMALE (CRUD - POST /api/recommendations)
exports.createRecommendation = async (req, res) => {
  try {
    const body = req.body || {};
    if (!isNonEmptyString(body.etudiantCibleId)) {
      return res.status(400).json({ error: "Le champ 'etudiantCibleId' est obligatoire" });
    }

    const parsedUrgente = parseOptionalBoolean(body.isUrgente);

    const rec = await Recommendation.create({
      source: isNonEmptyString(body.source) ? String(body.source).trim() : 'MANUELLE',
      parrainId: isNonEmptyString(body.parrainId) ? String(body.parrainId).trim() : null,
      etudiantCibleId: String(body.etudiantCibleId).trim(),
      offreId: isNonEmptyString(body.offreId) ? String(body.offreId).trim() : null,
      commentaire: body.commentaire !== undefined && body.commentaire !== null ? String(body.commentaire) : '',
      isUrgente: parsedUrgente !== undefined ? parsedUrgente : false,
      statut: isNonEmptyString(body.statut) ? String(body.statut).trim() : 'ENVOYEE'
    });
    return res.status(201).json(rec);
  } catch (err) {
    return handleControllerError(res, err);
  }
};

// 2. MÉTIER 1 : PARRAINAGE ÉTUDIANT (POST /api/recommendations/parrainage)
exports.createParrainage = async (req, res) => {
  try {
    const { parrainId, etudiantCibleId, offreId, commentaire, isUrgente } = req.body || {};

    if (!isNonEmptyString(parrainId) || !isNonEmptyString(etudiantCibleId) || !isNonEmptyString(offreId)) {
      return res.status(400).json({
        error: "Les champs 'parrainId', 'etudiantCibleId' et 'offreId' sont obligatoires"
      });
    }

    const parsedUrgente = parseOptionalBoolean(isUrgente);

    const rec = await Recommendation.create({
      source: 'PARRAINAGE_ETUDIANT',
      parrainId: String(parrainId).trim(),
      etudiantCibleId: String(etudiantCibleId).trim(),
      offreId: String(offreId).trim(),
      commentaire: commentaire !== undefined && commentaire !== null ? String(commentaire) : '',
      isUrgente: parsedUrgente !== undefined ? parsedUrgente : false,
      statut: 'ENVOYEE'
    });
    return res.status(201).json(rec);
  } catch (err) {
    return handleControllerError(res, err);
  }
};

// 3. MÉTIER 2 : WEB SCRAPING LINKEDIN (POST /api/recommendations/scrape-linkedin)
exports.triggerLinkedInScraping = async (req, res) => {
  try {
    const { etudiantId, domainKeyword, location } = req.body || {};
    if (!isNonEmptyString(etudiantId)) {
      return res.status(400).json({ error: "Le champ 'etudiantId' est obligatoire" });
    }

    const results = await scrapeLinkedInRecommendations(etudiantId, domainKeyword, location);
    return res.status(200).json({ message: "Scraping réussi", count: results.length, data: results });
  } catch (err) {
    return handleControllerError(res, err);
  }
};

// 4. READ : GET ALL avec Filter + Recherche + Trie + Pagination
exports.getAllRecommendations = async (req, res) => {
  try {
    const { etudiantCibleId, isUrgente, source, statut, search, sortBy, order, page = 1, limit = 10 } = req.query;

    const filter = {};
    if (isNonEmptyString(etudiantCibleId)) filter.etudiantCibleId = String(etudiantCibleId).trim();
    if (isUrgente === 'true' || isUrgente === 'false') filter.isUrgente = isUrgente === 'true';
    if (isNonEmptyString(source)) filter.source = String(source).trim();
    if (isNonEmptyString(statut)) filter.statut = String(statut).trim();

    if (search && String(search).trim() !== '') {
      const safeSearch = escapeRegex(String(search).trim());
      filter.$or = [
        { 'linkedInData.titrePoste': { $regex: safeSearch, $options: 'i' } },
        { 'linkedInData.entreprise': { $regex: safeSearch, $options: 'i' } },
        { commentaire: { $regex: safeSearch, $options: 'i' } },
        { offreId: { $regex: safeSearch, $options: 'i' } }
      ];
    }

    const sortField = ALLOWED_SORT_FIELDS.includes(sortBy) ? sortBy : 'createdAt';
    const sortOrder = order === 'asc' ? 1 : -1;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [list, total] = await Promise.all([
      Recommendation.find(filter)
        .sort({ [sortField]: sortOrder })
        .skip(skip)
        .limit(limitNum),
      Recommendation.countDocuments(filter)
    ]);

    return res.json({
      total,
      page: pageNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
      data: list
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// 5. GET BY ID
exports.getRecommendationById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Identifiant de recommandation invalide" });
    }

    const rec = await Recommendation.findById(req.params.id);
    if (!rec) return res.status(404).json({ message: "Recommandation introuvable" });
    return res.json(rec);
  } catch (err) {
    return handleControllerError(res, err);
  }
};

// 6. MÉTIER 3 : STATISTIQUES RECOMMANDATIONS (GET /api/recommendations/stats)
exports.getRecommendationStats = async (req, res) => {
  try {
    const [total, fromLinkedIn, fromParrainage, fromAlgo, fromManuelle, urgentes] = await Promise.all([
      Recommendation.countDocuments(),
      Recommendation.countDocuments({ source: 'LINKEDIN_SCRAPING' }),
      Recommendation.countDocuments({ source: 'PARRAINAGE_ETUDIANT' }),
      Recommendation.countDocuments({ source: 'ALGORITHME_MATCHING' }),
      Recommendation.countDocuments({ source: 'MANUELLE' }),
      Recommendation.countDocuments({ isUrgente: true })
    ]);

    return res.json({
      totalRecommandations: total,
      fromLinkedIn,
      fromParrainage,
      fromAlgo,
      fromManuelle,
      urgentes
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// 7. UPDATE (CRUD - PUT /api/recommendations/:id)
exports.updateRecommendation = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Identifiant de recommandation invalide" });
    }

    const allowedUpdates = ['statut', 'commentaire', 'isUrgente', 'offreId', 'etudiantCibleId', 'parrainId'];
    const updates = {};
    for (const key of allowedUpdates) {
      if (req.body && req.body[key] !== undefined) {
        if (key === 'isUrgente') {
          const parsed = parseOptionalBoolean(req.body[key]);
          if (parsed === undefined) {
            return res.status(400).json({ error: "Le champ 'isUrgente' doit être un booléen" });
          }
          updates[key] = parsed;
        } else {
          updates[key] = req.body[key];
        }
      }
    }

    const updatedRec = await Recommendation.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    );
    if (!updatedRec) return res.status(404).json({ message: "Recommandation introuvable" });
    return res.status(200).json(updatedRec);
  } catch (err) {
    return handleControllerError(res, err);
  }
};

// 8. DELETE (CRUD - DELETE /api/recommendations/:id)
exports.deleteRecommendation = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Identifiant de recommandation invalide" });
    }

    const deleted = await Recommendation.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Recommandation introuvable" });
    return res.json({ message: "Recommandation supprimée avec succès" });
  } catch (err) {
    return handleControllerError(res, err);
  }
};