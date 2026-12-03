var express = require("express");
var router = express.Router();
const commentaireController = require("../controller/CommentaireController");
const traductionController = require("../controller/TraductionController");
const { verifierModeration } = require("../controller/ModerationController");

router.post("/addcommentaire", verifierModeration, commentaireController.addcommentaire);
router.get("/showallcommentaire", commentaireController.showallcommentaire);
router.get("/showcommentaire/:id", commentaireController.showcommentaire);
router.get("/byblog/:idblog", commentaireController.showcommentairesbyblog);
router.put("/updatecommentaire/:id", verifierModeration, commentaireController.updatecommentaire);
router.delete("/deletecommentaire/:id", commentaireController.deletecommentaire);
router.get("/traduire/:id", traductionController.traduirecommentaire);

module.exports = router;