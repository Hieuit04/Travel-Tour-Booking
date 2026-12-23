const buildCategoryTree = (categories, parentId = "", excludeId = "") => {
  const tree = [];
  const targetParent = (parentId || "").toString();
  const excluded = (excludeId || "").toString();

  for (const record of categories) {
    // Nếu là Mongoose doc thì lấy qua ._doc, nếu là lean object thì lấy chính nó
    const item = record._doc ? record._doc : record;
    const itemId = item._id ? item._id.toString() : "";
    if (excluded && itemId === excluded) {
      continue;
    }

    const itemParent = (item.parent || "").toString();

    if (itemParent === targetParent) {
      const children = buildCategoryTree(categories, itemId, excluded);
      tree.push({
        ...item,
        children
      });
    }
  }

  return tree;
};

module.exports = buildCategoryTree;