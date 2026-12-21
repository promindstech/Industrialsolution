export function parseManagedCatalog(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      !Array.isArray(value.categories) || !Array.isArray(value.products)) {
    throw new Error('The catalogue file must contain categories and products lists.');
  }

  const categories = value.categories.map((category) => {
    if (!category || typeof category.id !== 'string' || !category.id ||
        typeof category.name !== 'string' || !category.name.trim()) {
      throw new Error('The catalogue file contains an invalid category.');
    }
    return {
      id: category.id,
      name: category.name,
      description: typeof category.description === 'string' ? category.description : '',
    };
  });

  const products = value.products.map((product) => {
    if (!product || typeof product.id !== 'string' || !product.id ||
        typeof product.category !== 'string' || !product.category ||
        typeof product.name !== 'string' || !product.name.trim() ||
        typeof product.overview !== 'string' || !product.overview.trim() ||
        typeof product.image !== 'string' ||
        (!/^data:image\/(?:webp|png|jpeg);base64,/i.test(product.image) &&
          !product.image.startsWith('/images/'))) {
      throw new Error('The catalogue file contains an invalid product.');
    }
    return {
      id: product.id,
      category: product.category,
      name: product.name,
      overview: product.overview,
      image: product.image,
      alt: typeof product.alt === 'string' ? product.alt : product.name,
    };
  });

  return { categories, products };
}

export function serializeManagedCatalog(categories, products) {
  return JSON.stringify(parseManagedCatalog({ categories, products }), null, 2);
}
