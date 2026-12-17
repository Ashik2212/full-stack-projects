import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api',
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

export async function fetchProducts() {
  const { data } = await api.get('/products/');
  return data.products;
}

export async function createProduct(product) {
  const { data } = await api.post('/products/', product);
  return data.product;
}

export async function updateProduct(id, product) {
  const { data } = await api.patch(`/products/${id}/`, product);
  return data.product;
}

export async function deleteProduct(id) {
  await api.delete(`/products/${id}/`);
}

export function getApiError(error) {
  const data = error.response?.data;
  if (data?.errors) {
    return Object.entries(data.errors)
      .map(([field, messages]) => `${field}: ${messages.join(', ')}`)
      .join(' ');
  }
  return data?.error || 'Something went wrong. Please try again.';
}
