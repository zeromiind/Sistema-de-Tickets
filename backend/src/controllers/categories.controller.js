import * as categoriesService from '../services/categories.service.js';

export async function getCategories(req, res, next) {
  try {
    const categories = await categoriesService.listCategories();
    res.json(categories);
  } catch (err) {
    next(err);
  }
}

export async function postCategory(req, res, next) {
  try {
    const category = await categoriesService.createCategory(req.body.name);
    res.status(201).json(category);
  } catch (err) {
    next(err);
  }
}
