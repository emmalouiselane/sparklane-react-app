const HOME_BLOCKS = ['tasks', 'wellness', 'meals', 'habits'];

function normalizeHomeBlockOrder(value) {
  const stored = Array.isArray(value) ? value.filter(id => HOME_BLOCKS.includes(id)) : [];
  return [...new Set([...stored, ...HOME_BLOCKS])];
}

function isValidHomeBlockOrder(value) {
  return Array.isArray(value) && value.length === HOME_BLOCKS.length &&
    new Set(value).size === HOME_BLOCKS.length && value.every(id => HOME_BLOCKS.includes(id));
}

module.exports = { HOME_BLOCKS, normalizeHomeBlockOrder, isValidHomeBlockOrder };
