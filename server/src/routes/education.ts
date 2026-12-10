import { Router } from 'express';
import { ARTICLES, SCAM_CATEGORIES, QUIZ, SAFETY_CHECKLIST, AWARENESS_STATS, IMPORTANT_LINKS } from '../data/education.js';

const router = Router();

router.get('/', (_req, res) => {
  res.json({
    categories: SCAM_CATEGORIES,
    articles: ARTICLES.map((a) => ({
      id: a.id,
      title: a.title,
      category: a.category,
      readMinutes: a.readMinutes,
      summary: a.summary,
    })),
    quiz: QUIZ,
    checklist: SAFETY_CHECKLIST,
    stats: AWARENESS_STATS,
    links: IMPORTANT_LINKS,
  });
});

router.get('/articles/:id', (req, res) => {
  const article = ARTICLES.find((a) => a.id === req.params.id);
  if (!article) {
    res.status(404).json({ error: { code: 'ARTICLE_NOT_FOUND', message: 'That article could not be found.' } });
    return;
  }
  res.json({ article });
});

export default router;
