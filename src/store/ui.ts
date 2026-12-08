import { create } from 'zustand'

interface UIState {
  /** Panel lirik sedang terbuka. */
  lyricsOpen: boolean
  /** Di HP: pemutar layar penuh sedang terbuka. */
  deckExpanded: boolean
  setLyricsOpen: (open: boolean) => void
  setDeckExpanded: (open: boolean) => void
}

export const useUI = create<UIState>((set) => ({
  lyricsOpen: false,
  deckExpanded: false,
  setLyricsOpen: (lyricsOpen) => set({ lyricsOpen }),
  setDeckExpanded: (deckExpanded) => set({ deckExpanded }),
}))
