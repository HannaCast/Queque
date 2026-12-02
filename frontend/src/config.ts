/** Prefijo de la API. En local: /api. En EC2 detrás del proxy: /queque-api */
export const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined)?.replace(/\/$/, '') || '/api'

/** Basename de React Router (Vite BASE_URL termina en /). */
export const APP_BASE = import.meta.env.BASE_URL || '/'

export function urlApi(ruta: string): string {
  const limpia = ruta.startsWith('/') ? ruta : `/${ruta}`
  // Las rutas del código siguen siendo /api/...; si API_BASE ya es /api, no se duplica.
  if (limpia.startsWith('/api/')) {
    return `${API_BASE}${limpia.slice(4)}`
  }
  if (limpia === '/api') {
    return API_BASE
  }
  return `${API_BASE}${limpia}`
}
