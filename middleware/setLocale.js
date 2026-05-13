module.exports = (req, res, next) => {
  const lang = req.cookies?.i18next || req.language || 'en';
  res.locals.currentLang = lang;
  res.locals.isRtl = lang === 'ar';
  next();
};
