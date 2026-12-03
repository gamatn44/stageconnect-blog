var express = require("express");
var router = express.Router();
const blogController = require("../controller/BlogController");
const traductionController = require("../controller/TraductionController");
const { verifierModeration } = require("../controller/ModerationController");

router.post("/addblog", verifierModeration, blogController.addblog);
router.get("/showallblog", blogController.showallblog);
router.get("/showblog/:id", blogController.showblog);
router.put("/updateblog/:id", verifierModeration, blogController.updateblog);
router.delete("/deleteblog/:id", blogController.deleteblog);
router.put("/likeblog/:id", blogController.likeblog);
router.get("/search", blogController.searchblog);
router.get("/traduire/:id", traductionController.traduireblog);

module.exports = router;