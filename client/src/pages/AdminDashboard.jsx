import { useEffect, useState } from 'react';
import useMeta from '../hooks/useMeta.js';
import { CATEGORIES } from '../data/products.js';
import { parseManagedCatalog, serializeManagedCatalog } from '../data/managedCatalog.js';

const CREATE_CATEGORY_OPTION = '__create_category__';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_COMPRESSED_IMAGE_BYTES = 1024 * 1024;

async function readCatalogueFile(file) {
  let contents;
  try {
    contents = JSON.parse(await file.text());
  } catch {
    throw new Error('That file is not valid catalogue JSON.');
  }
  return parseManagedCatalog(contents);
}

async function compressImage(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  if (!context) {
    bitmap.close();
    throw new Error('Your browser could not prepare this image.');
  }
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.82));
  if (!blob) throw new Error('Your browser could not compress this image.');
  if (blob.size > MAX_COMPRESSED_IMAGE_BYTES) {
    throw new Error('This image is still too large after compression. Choose a smaller image.');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read the compressed image.'));
    reader.readAsDataURL(blob);
  });
}

function categoryId(name) {
  const slug = name.normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48) || 'category';
  return `custom-${slug}-${crypto.randomUUID().slice(0, 8)}`;
}

export default function AdminDashboard() {
  useMeta({
    title: 'Product Admin | Industrial Solutions',
    description: 'Prepare static product catalogue updates for Industrial Solutions.',
  });

  const [name, setName] = useState('');
  const [overview, setOverview] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0].id);
  const [managedCategories, setManagedCategories] = useState([]);
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [catalogueReady, setCatalogueReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [message, setMessage] = useState('');
  const [messageIsError, setMessageIsError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/data/managed-catalog.json?v=${Date.now()}`, { cache: 'no-store', signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Could not load the published catalogue file.');
        return parseManagedCatalog(await response.json());
      })
      .then((catalogue) => {
        setManagedCategories(catalogue.categories);
        setProducts(catalogue.products);
        setCatalogueReady(true);
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setMessage(error.message);
          setMessageIsError(true);
        }
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!image) {
      setImagePreview('');
      return undefined;
    }
    const previewUrl = URL.createObjectURL(image);
    setImagePreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [image]);

  async function handleAddProduct(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (creatingCategory) {
      setMessage('Create the new category before adding this product.');
      setMessageIsError(true);
      return;
    }
    if (!image) {
      setMessage('Choose a product image.');
      setMessageIsError(true);
      return;
    }
    if (image.size > MAX_IMAGE_BYTES) {
      setMessage('Choose an image no larger than 5 MB.');
      setMessageIsError(true);
      return;
    }

    setBusy(true);
    setMessage('');
    setMessageIsError(false);
    try {
      const product = {
        id: crypto.randomUUID(),
        category,
        name: name.trim(),
        overview: overview.trim(),
        image: await compressImage(image),
        alt: name.trim(),
      };
      setProducts((current) => [product, ...current]);
      setHasChanges(true);
      setName('');
      setOverview('');
      setCategory(CATEGORIES[0].id);
      setImage(null);
      form.reset();
      setMessage('Product added to this draft. Download the catalogue file to prepare it for publishing.');
    } catch (error) {
      setMessage(error.message);
      setMessageIsError(true);
    } finally {
      setBusy(false);
    }
  }

  function handleCreateCategory() {
    const trimmedName = newCategoryName.trim();
    if (trimmedName.length < 2 || trimmedName.length > 80) {
      setMessage('Enter a category name between 2 and 80 characters.');
      setMessageIsError(true);
      return;
    }
    if ([...CATEGORIES, ...managedCategories].some((item) => item.name.toLowerCase() === trimmedName.toLowerCase())) {
      setMessage('That category already exists. Choose it from the category list.');
      setMessageIsError(true);
      return;
    }
    const newCategory = { id: categoryId(trimmedName), name: trimmedName, description: '' };
    setManagedCategories((current) => [newCategory, ...current]);
    setCategory(newCategory.id);
    setCreatingCategory(false);
    setNewCategoryName('');
    setHasChanges(true);
    setMessage(`Category "${newCategory.name}" added to this draft.`);
    setMessageIsError(false);
  }

  async function handleImport(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setMessage('');
    setMessageIsError(false);
    try {
      const catalogue = await readCatalogueFile(file);
      setManagedCategories(catalogue.categories);
      setProducts(catalogue.products);
      setCatalogueReady(true);
      setHasChanges(true);
      setMessage('Previous catalogue file loaded. Download the updated file when ready.');
    } catch (error) {
      setMessage(error.message);
      setMessageIsError(true);
    } finally {
      setBusy(false);
      event.target.value = '';
    }
  }

  function handleDownload() {
    const content = serializeManagedCatalog(managedCategories, products);
    const file = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'managed-catalog.json';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setHasChanges(false);
    setMessage('Catalogue file downloaded. Upload it to the website and replace /data/managed-catalog.json to publish these changes.');
    setMessageIsError(false);
  }

  const categoryName = (id) => [...CATEGORIES, ...managedCategories].find((item) => item.id === id)?.name || id;

  return (
    <section className="admin-page">
      <div className="container container--narrow">
        <header className="admin-page__header">
          <div>
            <p className="eyebrow">Industrial Solutions</p>
            <h1>Product dashboard</h1>
            <p>Add products or categories, then download one file for the website manager to publish.</p>
          </div>
        </header>

        <div className="admin-publish-note">
          This static dashboard does not use a product API or save directly to the live website. Only the person with website file access can publish changes by uploading the downloaded file.
        </div>

        {message && (
          <p className={`admin-message ${messageIsError ? 'admin-message--error' : ''}`} role={messageIsError ? 'alert' : 'status'}>
            {message}
          </p>
        )}

        {loading ? (
          <p role="status">Loading the current catalogue…</p>
        ) : !catalogueReady ? (
          <section className="admin-products">
            <h2>Load the current catalogue file</h2>
            <p>The website catalogue could not be loaded. Import its current <code>managed-catalog.json</code> before editing to avoid overwriting existing products.</p>
            <label className="admin-import">
              Import catalogue file
              <input type="file" accept="application/json,.json" onChange={handleImport} disabled={busy} />
            </label>
          </section>
        ) : (
          <>
            <div className="admin-layout">
              <form className="admin-form" onSubmit={handleAddProduct}>
                <h2>Add a product</h2>
                <label>
                  Product name
                  <input name="name" type="text" value={name} onChange={(event) => setName(event.target.value)} maxLength={120} required />
                </label>
                <label>
                  Category
                  <select
                    name="category"
                    value={creatingCategory ? CREATE_CATEGORY_OPTION : category}
                    onChange={(event) => {
                      if (event.target.value === CREATE_CATEGORY_OPTION) {
                        setCreatingCategory(true);
                        setMessage('');
                        setMessageIsError(false);
                      } else {
                        setCategory(event.target.value);
                        setCreatingCategory(false);
                        setNewCategoryName('');
                      }
                    }}
                    required
                  >
                    <optgroup label="Existing categories">
                      {[...CATEGORIES, ...managedCategories].map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </optgroup>
                    <optgroup label="Category options">
                      <option value={CREATE_CATEGORY_OPTION}>+ Create a new category</option>
                    </optgroup>
                  </select>
                </label>
                {creatingCategory && (
                  <div className="admin-category-create">
                    <label>
                      New category name
                      <input
                        type="text"
                        value={newCategoryName}
                        onChange={(event) => setNewCategoryName(event.target.value)}
                        minLength={2}
                        maxLength={80}
                        required
                      />
                    </label>
                    <div className="admin-category-create__actions">
                      <button type="button" className="btn btn--primary" onClick={handleCreateCategory}>
                        Create category
                      </button>
                      <button
                        type="button"
                        className="btn btn--ghost"
                        onClick={() => { setCreatingCategory(false); setNewCategoryName(''); }}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
                <label>
                  Product description
                  <textarea name="overview" value={overview} onChange={(event) => setOverview(event.target.value)} maxLength={2000} rows={5} required />
                </label>
                <label>
                  Product image <span className="admin-form__hint">(JPEG, PNG or WebP; maximum 5 MB; compressed for the catalogue file)</span>
                  <input
                    name="image"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => setImage(event.target.files?.[0] || null)}
                    required
                  />
                </label>
                {imagePreview && <img className="admin-form__preview" src={imagePreview} alt="Selected product preview" />}
                <button className="btn btn--primary" type="submit" disabled={busy || creatingCategory}>
                  {busy ? 'Preparing…' : 'Add product to draft'}
                </button>
              </form>

              <section className="admin-products" aria-labelledby="admin-products-heading">
                <h2 id="admin-products-heading">Catalogue draft</h2>
                <label className="admin-import">
                  Import a previously downloaded catalogue file
                  <input type="file" accept="application/json,.json" onChange={handleImport} disabled={busy} />
                </label>
                {products.length ? (
                  <ul>
                    {products.map((product) => (
                      <li key={product.id}>
                        <img src={product.image} alt="" loading="lazy" />
                        <div>
                          <strong>{product.name}</strong>
                          <span>{categoryName(product.category)}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>No administrator-added products are in this catalogue file yet.</p>
                )}
                <button type="button" className="btn btn--primary" onClick={handleDownload} disabled={!hasChanges || busy}>
                  Download catalogue file
                </button>
              </section>
            </div>
            <p className="admin-publish-help">
              To publish: upload the downloaded <code>managed-catalog.json</code> to the website’s <code>data</code> folder, replacing the existing file. For unsent drafts, import the last downloaded file before continuing.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
