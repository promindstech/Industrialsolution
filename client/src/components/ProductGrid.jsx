import { useEffect, useMemo, useState } from 'react';
import ProductCard from './ProductCard.jsx';
import Lightbox from './Lightbox.jsx';
import Icon from './Icon.jsx';
import RevealGrid from './RevealGrid.jsx';
import { CATEGORIES, PRODUCTS } from '../data/products.js';

export default function ProductGrid() {
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [zoom, setZoom] = useState(null);
  const [managedProducts, setManagedProducts] = useState([]);
  const [managedCategories, setManagedCategories] = useState([]);
  const [managedProductsError, setManagedProductsError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const load = (url) => fetch(url, { cache: 'no-store', signal: controller.signal })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || 'Could not load client-added products.');
        return data;
      });
    Promise.all([load('/api/products'), load('/api/categories')])
      .then(([productData, categoryData]) => {
        if (!Array.isArray(productData.products) || !Array.isArray(categoryData.categories)) {
          throw new Error('The catalogue service returned an invalid response.');
        }
        setManagedProducts(productData.products);
        setManagedCategories(categoryData.categories);
        setManagedProductsError('');
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setManagedProductsError(error.message);
      });
    return () => controller.abort();
  }, []);

  const allCategories = useMemo(() => [...CATEGORIES, ...managedCategories], [managedCategories]);
  const categoryLabels = useMemo(() => Object.fromEntries(allCategories.map((item) => [item.id, item.name])), [allCategories]);
  const allProducts = useMemo(() => [...PRODUCTS, ...managedProducts], [managedProducts]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allProducts
      .filter((p) => filter === 'all' || p.category === filter)
      .filter((p) => !q || [p.name, p.overview, categoryLabels[p.category], ...(p.details || []), ...(p.components || []), ...(p.applications || [])].join(' ').toLowerCase().includes(q))
      .map((p) => ({ ...p, categoryLabel: categoryLabels[p.category] }));
  }, [allProducts, categoryLabels, filter, query]);

  const groups = allCategories
    .filter((c) => filter === 'all' || c.id === filter)
    .map((c) => ({ ...c, items: items.filter((p) => p.category === c.id) }))
    .filter((g) => !query.trim() || g.items.length);
  const lightboxImages = items.filter((p) => p.image).map((p) => ({ src: p.image, alt: p.alt, caption: p.name }));

  return (
    <div>
      <div className="catalogue-tools">
        <div className="chips" role="group" aria-label="Filter equipment by category">
          <button type="button" className={`chip ${filter === 'all' ? 'is-active' : ''}`} aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>All equipment</button>
          {allCategories.map((c) => (
            <button key={c.id} type="button" className={`chip ${filter === c.id ? 'is-active' : ''}`} aria-pressed={filter === c.id} onClick={() => setFilter(c.id)}>{c.name}</button>
          ))}
        </div>
        <label className="search">
          <span className="sr-only">Search equipment</span>
          <Icon name="search" size={18} />
          <input type="search" placeholder="Search e.g. valve, panel, cylinder" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      </div>
      <p className="catalogue-count" role="status" aria-live="polite">{items.length} {items.length === 1 ? 'item' : 'items'} shown</p>
      {managedProductsError && <p className="admin-message admin-message--error" role="status">Catalogue updates could not be loaded: {managedProductsError}</p>}

      {query.trim() && items.length === 0 && (
        <div className="empty">
          <p>No equipment matches your search.</p>
          <button type="button" className="btn btn--ghost" onClick={() => { setQuery(''); setFilter('all'); }}>Clear filters</button>
        </div>
      )}

      {groups.map((g) => (
        <section key={g.id} id={`cat-${g.id}`} className="catalogue-group" aria-labelledby={`h-${g.id}`}>
          <div className="catalogue-group__heading">
            <div>
              <h3 id={`h-${g.id}`} className="catalogue-group__title">{g.name}</h3>
              {g.description && <p>{g.description}</p>}
            </div>
            <span>{g.items.length} {g.items.length === 1 ? 'product' : 'products'}</span>
          </div>
          {g.items.length ? (
            <RevealGrid className="grid grid--3">
              {g.items.map((p) => (
                <ProductCard key={p.id} item={p} variant="catalogue"
                  onZoom={p.image ? () => setZoom(lightboxImages.findIndex((x) => x.src === p.image)) : undefined} />
              ))}
            </RevealGrid>
          ) : (
            <p className="catalogue-group__empty">No individual products are listed here yet. Contact us for trade-specific availability.</p>
          )}
        </section>
      ))}

      {zoom !== null && zoom >= 0 && (
        <Lightbox images={lightboxImages} index={zoom} onClose={() => setZoom(null)} onIndex={setZoom} />
      )}
    </div>
  );
}
