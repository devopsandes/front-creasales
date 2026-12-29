export const CANAL_LABELS: Record<string, string> = {
    WHATSAPP: 'WhatsApp',
    WEB: 'Web',
    ANDROID: 'App Android',
    IOS: 'App iOS',
    FACEBOOK: 'Messenger',
    INSTAGRAM: 'Instagram',
}

/** Sin canal es un chat viejo: WhatsApp. */
export const getCanalLabel = (canal: string | undefined | null): string => {
    const key = String(canal || 'WHATSAPP').toUpperCase()
    return CANAL_LABELS[key] ?? key
}

/** Messenger e Instagram: sin teléfono, sin plantillas y con las 24 horas de Meta. */
export const esCanalRedes = (canal: string | undefined | null): boolean =>
    ['FACEBOOK', 'INSTAGRAM'].includes(String(canal ?? '').toUpperCase())
