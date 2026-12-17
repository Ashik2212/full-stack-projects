import { useEffect, useMemo, useState } from 'react';
import {
  createProduct,
  deleteProduct,
  fetchProducts,
  getApiError,
  updateProduct,
} from './api.js';

const emptyProduct = {
  name: '',
  description: '',
  category: '',
  price: '',
  stock: '0',
};

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

function ProductGlyph({ category = '' }) {
  const initial = category.trim().charAt(0).toUpperCase() || 'P';
  return <span className="product-glyph" aria-hidden="true">{initial}</span>;
}

function ProductDialog({ product, onClose, onSave, saving }) {
  const [form, setForm] = useState(product || emptyProduct);
  const [formError, setFormError] = useState('');
  const isEditing = Boolean(product);

  function changeField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setFormError('');

    if (!form.name.trim()) {
      setFormError('Add a product name before saving.');
      return;
    }
    if (form.price === '' || !Number.isFinite(Number(form.price)) || Number(form.price) < 0) {
      setFormError('Enter a valid, non-negative price.');
      return;
    }
    if (!Number.isInteger(Number(form.stock)) || Number(form.stock) < 0) {
      setFormError('Stock must be a non-negative whole number.');
      return;
    }

    try {
      await onSave({
        name: form.name.trim(),
        description: form.description,
        category: form.category,
        price: form.price,
        stock: Number(form.stock),
      });
    } catch (error) {
      setFormError(getApiError(error));
    }
  }

  return (
    <div className="dialog-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !saving) onClose();
    }}>
      <section className="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
        <div className="dialog-heading">
          <div>
            <p className="eyebrow">{isEditing ? 'UPDATE CATALOG' : 'NEW ITEM'}</p>
            <h2 id="dialog-title">{isEditing ? 'Edit product' : 'Add a product'}</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} disabled={saving} aria-label="Close dialog">×</button>
        </div>
        <form className="product-form" onSubmit={submit}>
          <label>
            Product name <span className="required">*</span>
            <input name="name" value={form.name} onChange={changeField} maxLength="150" autoFocus required />
          </label>
          <div className="form-row">
            <label>
              Category
              <input name="category" value={form.category} onChange={changeField} maxLength="100" placeholder="e.g. Home" />
            </label>
            <label>
              Price <span className="required">*</span>
              <div className="input-prefix"><span>$</span><input name="price" type="number" min="0" step="0.01" value={form.price} onChange={changeField} required /></div>
            </label>
          </div>
          <label>
            Stock quantity
            <input name="stock" type="number" min="0" step="1" value={form.stock} onChange={changeField} />
          </label>
          <label>
            Description
            <textarea name="description" rows="3" value={form.description} onChange={changeField} placeholder="A short description of this item" />
          </label>
          {formError && <p className="form-error" role="alert">{formError}</p>}
          <div className="dialog-actions">
            <button type="button" className="button button-quiet" onClick={onClose} disabled={saving}>Cancel</button>
            <button type="submit" className="button button-primary" disabled={saving}>
              {saving ? 'Saving…' : isEditing ? 'Save changes' : 'Add product'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function App() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All categories');
  const [stockFilter, setStockFilter] = useState('all');
  const [dialogProduct, setDialogProduct] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');

  async function loadProducts() {
    setLoading(true);
    setPageError('');
    try {
      setProducts(await fetchProducts());
    } catch (error) {
      setPageError(getApiError(error));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  const categories = useMemo(
    () => ['All categories', ...new Set(products.map((item) => item.category).filter(Boolean).sort())],
    [products],
  );

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((item) => {
      const matchesSearch = !query
        || item.name.toLowerCase().includes(query)
        || item.description.toLowerCase().includes(query)
        || item.category.toLowerCase().includes(query);
      const matchesCategory = category === 'All categories' || item.category === category;
      const matchesStock = stockFilter === 'all'
        || (stockFilter === 'low' && item.stock > 0 && item.stock <= 5)
        || (stockFilter === 'out' && item.stock === 0);
      return matchesSearch && matchesCategory && matchesStock;
    });
  }, [products, search, category, stockFilter]);

  const inventoryValue = products.reduce((sum, item) => sum + Number(item.price) * item.stock, 0);
  const lowStockCount = products.filter((item) => item.stock > 0 && item.stock <= 5).length;
  const outOfStockCount = products.filter((item) => item.stock === 0).length;
  const totalUnits = products.reduce((sum, item) => sum + item.stock, 0);

  async function saveProduct(values) {
    setSaving(true);
    try {
      if (dialogProduct) {
        const updated = await updateProduct(dialogProduct.id, values);
        setProducts((current) => current.map((item) => item.id === updated.id ? updated : item));
        setNotice('Product changes saved.');
      } else {
        const created = await createProduct(values);
        setProducts((current) => [...current, created].sort((a, b) => a.id - b.id));
        setNotice('Product added to your catalog.');
      }
      setDialogOpen(false);
      setDialogProduct(null);
    } finally {
      setSaving(false);
    }
  }

  async function removeProduct(product) {
    if (!window.confirm(`Delete "${product.name}" from your catalog? This cannot be undone.`)) return;
    setActionError('');
    setNotice('');
    try {
      await deleteProduct(product.id);
      setProducts((current) => current.filter((item) => item.id !== product.id));
      setNotice(`${product.name} was deleted.`);
    } catch (error) {
      setActionError(getApiError(error));
    }
  }

  function openCreateDialog() {
    setDialogProduct(null);
    setDialogOpen(true);
  }

  function openEditDialog(product) {
    setDialogProduct(product);
    setDialogOpen(true);
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="Stockroom home">
          <span className="brand-mark">s</span>
          <span>stockroom<span className="brand-period">.</span></span>
        </a>
        <p className="side-label">WORKSPACE</p>
        <nav className="side-nav" aria-label="Main navigation">
          <a className="nav-item active" href="#products"><span className="nav-icon">▦</span> Products <span className="nav-count">{products.length}</span></a>
          <a className="nav-item" href="#overview"><span className="nav-icon">◫</span> Overview</a>
        </nav>
        <div className="sidebar-bottom">
          <div className="workspace-card">
            <span className="workspace-dot" />
            <div><strong>Local workspace</strong><small>Connected to Django</small></div>
            <span className="workspace-menu">···</span>
          </div>
          <div className="user-profile">
            <span className="avatar">S</span>
            <div><strong>Store admin</strong><small>Administrator</small></div>
            <span className="workspace-menu">⌄</span>
          </div>
        </div>
      </aside>

      <main className="main-content" id="overview">
        <header className="topbar">
          <div className="breadcrumbs"><span>Workspace</span><span className="crumb-slash">/</span><strong>Products</strong></div>
          <div className="topbar-right">
            <span className="connection-status"><span /> API connected</span>
            <button type="button" className="help-button" aria-label="Help">?</button>
          </div>
        </header>

        <section className="page-content" id="products">
          <div className="page-heading">
            <div>
              <p className="eyebrow">YOUR STORE</p>
              <h1>Product inventory</h1>
              <p className="page-subtitle">A clear view of everything you have in stock.</p>
            </div>
            <button type="button" className="button button-primary add-button" onClick={openCreateDialog}><span>＋</span> Add product</button>
          </div>

          <section className="stats-grid" aria-label="Inventory summary">
            <article className="stat-card">
              <div className="stat-top"><span className="stat-label">Total products</span><span className="stat-icon mint">▦</span></div>
              <strong className="stat-number">{products.length}</strong>
              <span className="stat-foot">items in your catalog</span>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span className="stat-label">Inventory value</span><span className="stat-icon lilac">$</span></div>
              <strong className="stat-number">{currency.format(inventoryValue)}</strong>
              <span className="stat-foot">based on current stock</span>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span className="stat-label">Units in stock</span><span className="stat-icon peach">↗</span></div>
              <strong className="stat-number">{totalUnits.toLocaleString()}</strong>
              <span className="stat-foot">across all products</span>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span className="stat-label">Needs attention</span><span className="stat-icon yellow">!</span></div>
              <strong className="stat-number">{lowStockCount + outOfStockCount}</strong>
              <span className="stat-foot">{lowStockCount} low stock · {outOfStockCount} out of stock</span>
            </article>
          </section>

          {(notice || actionError) && (
            <div className={`feedback-banner ${actionError ? 'feedback-error' : ''}`} role={actionError ? 'alert' : 'status'}>
              <span>{actionError || notice}</span>
              <button type="button" onClick={() => { setNotice(''); setActionError(''); }} aria-label="Dismiss notification">×</button>
            </div>
          )}

          <section className="catalog-card">
            <div className="catalog-heading">
              <div>
                <h2>All products <span className="result-count">{products.length}</span></h2>
                <p>Manage and keep track of your store items.</p>
              </div>
              <button type="button" className="button button-secondary" onClick={loadProducts} disabled={loading}>
                <span className={loading ? 'refresh-icon spinning' : 'refresh-icon'}>↻</span> Refresh
              </button>
            </div>
            <div className="toolbar">
              <label className="search-field">
                <span aria-hidden="true">⌕</span>
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search products..." aria-label="Search products" />
              </label>
              <div className="filters">
                <label className="select-wrap">
                  <span className="sr-only">Filter by category</span>
                  <select value={category} onChange={(event) => setCategory(event.target.value)}>
                    {categories.map((item) => <option key={item}>{item}</option>)}
                  </select>
                </label>
                <label className="select-wrap stock-select">
                  <span className="sr-only">Filter by stock status</span>
                  <select value={stockFilter} onChange={(event) => setStockFilter(event.target.value)}>
                    <option value="all">Any stock</option>
                    <option value="low">Low stock</option>
                    <option value="out">Out of stock</option>
                  </select>
                </label>
              </div>
            </div>

            {pageError ? (
              <div className="empty-state">
                <span className="empty-icon error-empty">!</span>
                <h3>Couldn’t load your products</h3>
                <p>{pageError} Check that Django is running and try again.</p>
                <button type="button" className="button button-primary" onClick={loadProducts}>Try again</button>
              </div>
            ) : loading ? (
              <div className="empty-state">
                <span className="loader" />
                <h3>Loading your catalog</h3>
                <p>Connecting to your product inventory…</p>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="empty-state">
                <span className="empty-icon">{products.length ? '⌕' : '▦'}</span>
                <h3>{products.length ? 'No matching products' : 'Your catalog is ready'}</h3>
                <p>{products.length ? 'Try another search or adjust your filters.' : 'Add your first product to start tracking inventory.'}</p>
                {!products.length && <button type="button" className="button button-primary" onClick={openCreateDialog}>＋ Add your first product</button>}
              </div>
            ) : (
              <div className="table-scroll">
                <table className="product-table">
                  <thead>
                    <tr>
                      <th>PRODUCT</th>
                      <th>CATEGORY</th>
                      <th>PRICE</th>
                      <th>STOCK</th>
                      <th>STATUS</th>
                      <th><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map((product) => {
                      const status = product.stock === 0 ? 'out' : product.stock <= 5 ? 'low' : 'in';
                      return (
                        <tr key={product.id}>
                          <td>
                            <div className="product-cell">
                              <ProductGlyph category={product.category} />
                              <div className="product-details"><strong>{product.name}</strong><span>{product.description || 'No description'}</span></div>
                            </div>
                          </td>
                          <td><span className="category-chip">{product.category || 'Uncategorized'}</span></td>
                          <td className="price-cell">{currency.format(Number(product.price))}</td>
                          <td className="stock-cell">{product.stock} <span>units</span></td>
                          <td><span className={`status-pill status-${status}`}><span />{status === 'out' ? 'Out of stock' : status === 'low' ? 'Low stock' : 'In stock'}</span></td>
                          <td>
                            <div className="row-actions">
                              <button type="button" onClick={() => openEditDialog(product)} aria-label={`Edit ${product.name}`}>Edit</button>
                              <button type="button" className="delete-action" onClick={() => removeProduct(product)} aria-label={`Delete ${product.name}`}>Delete</button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <div className="table-footer">
                  <span>Showing <strong>{filteredProducts.length}</strong> of <strong>{products.length}</strong> products</span>
                  <span className="updated-note"><span /> Live from your Django API</span>
                </div>
              </div>
            )}
          </section>
          <footer className="page-footer"><span>Stockroom <span>·</span> Inventory made simple</span><span>Product data is stored in your Django database.</span></footer>
        </section>
      </main>
      {dialogOpen && (
        <ProductDialog
          key={dialogProduct?.id || 'new-product'}
          product={dialogProduct}
          onClose={() => { if (!saving) { setDialogOpen(false); setDialogProduct(null); } }}
          onSave={saveProduct}
          saving={saving}
        />
      )}
    </div>
  );
}

export default App;
