import axios from 'axios';

// Axios instance using relative endpoints since we are proxying via Vite
const api = axios.create({
  baseURL: '',
  withCredentials: true, // Crucial for carrying httpOnly cookies
});

export default api;
