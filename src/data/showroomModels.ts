export interface ShowroomAsset {
  url: string
  provenance: 'official' | 'approximate'
  variants?: Record<string, string>
}

// Register only authorized assets here, keyed by catalog product ID.
// Optional variants map exact catalog variant IDs to matching model files.
export const showroomAssets: Record<string, ShowroomAsset> = {}
