import { decodeToken } from './tokenUtils'

// Usuarios que no ven la pestaña Emisivos aunque su rol la incluya.
// Para sumar o quitar a alguien: editar esta lista y volver a publicar el front.
const USUARIOS_SIN_EMISIVOS = new Set<string>([
  '620e4dfd-cd33-4b3d-a466-7d0ab48780ab',
  '27314177-e4ee-4f8c-afd9-99cc5f6618cd', // PRUEBA: Fede. Quitar después de probar.
])

export const puedeVerEmisivos = (): boolean => {
  try {
    const userId =
      localStorage.getItem('userId') ||
      decodeToken(localStorage.getItem('token') || '')?.id ||
      ''
    return !USUARIOS_SIN_EMISIVOS.has(userId)
  } catch {
    return true
  }
}