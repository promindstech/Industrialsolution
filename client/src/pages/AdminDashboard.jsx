import { useEffect, useState } from 'react';
import useMeta from '../hooks/useMeta.js';
import { CATEGORIES } from '../data/products.js';

const CREATE_CATEGORY_OPTION = '__create_category__';

async function readResponse(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'The request could not be completed.');
  return data;
}

export default function AdminDashboard() {
  useMeta({
    title: 'Product Admin | Industrial Solutions',
    description: 'Administrator product management for Industrial Solutions.',
  });

  const [authenticated, setAuthenticated] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [overview, setOverview] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0].id);
  const [managedCategories, setManagedCategories] = useState([]);
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [products, setProducts] = useState([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [messageIsError, setMessageIsError] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/session', { cache: 'no-store' })
      .then(async (response) => {
        if (response.status === 401) return false;
        await readResponse(response);
        return true;
      })
      .then((isAuthenticated) => {
        if (active) setAuthenticated(isAuthenticated);
      })
      .catch((error) => {
        if (active) {
          setMessage(error.message);
          setMessageIsError(true);
        }
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });

    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!authenticated) return undefined;
    const controller = new AbortController();
    Promise.all([
      fetch('/api/products', { cache: 'no-store', signal: controller.signal }).then(readResponse),
      fetch('/api/categories', { cache: 'no-store', signal: controller.signal }).then(readResponse),
    ])
      .then(([productData, categoryData]) => {
        setProducts(productData.products || []);
        setManagedCategories(categoryData.categories || []);
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setMessage(error.message);
          setMessageIsError(true);
        }
      });
    return () => controller.abort();
  }, [authenticated]);

  useEffect(() => {
    if (!image) {
      setImagePreview('');
      return undefined;
    }
    const previewUrl = URL.createObjectURL(image);
    setImagePreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [image]);

  async function handleLogin(event) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    setMessageIsError(false);
    try {
      await readResponse(await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      }));
      setPassword('');
      setAuthenticated(true);
    } catch (error) {
      setMessage(error.message);
      setMessageIsError(true);
    } finally {
      setBusy(false);
    }
  }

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

    const formData = new FormData();
    formData.set('name', name);
    formData.set('overview', overview);
    formData.set('category', category);
    formData.set('image', image);
    setBusy(true);
    setMessage('');
    setMessageIsError(false);
    try {
      const data = await readResponse(await fetch('/api/admin/products', {
        method: 'POST',
        body: formData,
      }));
      setProducts((current) => [data.product, ...current]);
      setName('');
      setOverview('');
      setCategory(CATEGORIES[0].id);
      setCreatingCategory(false);
      setNewCategoryName('');
      setImage(null);
      form.reset();
      setMessage('Product added to the live catalogue.');
    } catch (error) {
      setMessage(error.message);
      setMessageIsError(true);
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateCategory() {
    const trimmedName = newCategoryName.trim();
    if (trimmedName.length < 2 || trimmedName.length > 80) {
      setMessage('Enter a category name between 2 and 80 characters.');
      setMessageIsError(true);
      return;
    }

    setBusy(true);
    setMessage('');
    setMessageIsError(false);
    try {
      const data = await readResponse(await fetch('/api/admin/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmedName }),
      }));
      setManagedCategories((current) => [data.category, ...current]);
      setCategory(data.category.id);
      setCreatingCategory(false);
      setNewCategoryName('');
      setMessage(`Category "${data.category.name}" created. It is now selected.`);
    } catch (error) {
      setMessage(error.message);
      setMessageIsError(true);
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    setBusy(true);
    try {
      await readResponse(await fetch('/api/admin/logout', { method: 'POST' }));
      setAuthenticated(false);
      setProducts([]);
      setManagedCategories([]);
      setMessage('You have been signed out.');
      setMessageIsError(false);
    } catch (error) {
      setMessage(error.message);
      setMessageIsError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="admin-page">
      <div className="container container--narrow">
        <header className="admin-page__header">
          <div>
            <p className="eyebrow">Industrial Solutions</p>
            <h1>Product dashboard</h1>
            <p>Add products to the public catalogue. Changes are saved for all website visitors.</p>
          </div>
          {authenticated && (
            <button type="button" className="btn btn--ghost" onClick={handleLogout} disabled={busy}>
              Sign out
            </button>
          )}
        </header>

        {message && (
          <p className={`admin-message ${messageIsError ? 'admin-message--error' : ''}`} role={messageIsError ? 'alert' : 'status'}>
            {message}
          </p>
        )}

        {checkingSession ? (
          <p role="status">Checking administrator access…</p>
        ) : authenticated ? (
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
                    <button type="button" className="btn btn--primary" onClick={handleCreateCategory} disabled={busy}>
                      {busy ? 'Saving…' : 'Create category'}
                    </button>
                    <button
                      type="button"
                      className="btn btn--ghost"
                      onClick={() => { setCreatingCategory(false); setNewCategoryName(''); }}
                      disabled={busy}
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
                Product image <span className="admin-form__hint">(JPEG, PNG or WebP; maximum 5 MB)</span>
                <input
                  name="image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => setImage(event.target.files?.[0] || null)}
                  required
                />
              </label>
              {imagePreview && <img className="admin-form__preview" src={imagePreview} alt="Selected product preview" />}
              <button className="btn btn--primary" type="submit" disabled={busy}>
                {busy ? 'Saving…' : 'Add product'}
              </button>
            </form>

            <section className="admin-products" aria-labelledby="admin-products-heading">
              <h2 id="admin-products-heading">Recently added</h2>
              {products.length ? (
                <ul>
                  {products.map((product) => (
                    <li key={product.id}>
                      <img src={product.image} alt="" loading="lazy" />
                      <div>
                        <strong>{product.name}</strong>
                        <span>{[...CATEGORIES, ...managedCategories].find((item) => item.id === product.category)?.name || product.category}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>No products have been added from this dashboard yet.</p>
              )}
            </section>
          </div>
        ) : (
          <form className="admin-form admin-form--login" onSubmit={handleLogin}>
            <h2>Administrator sign in</h2>
            <label>
              Admin password
              <input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
            </label>
            <button className="btn btn--primary" type="submit" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
