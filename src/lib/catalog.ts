import { PLAYLIST_SIZE, type Playlist, type Track } from '../data/library'
import { loadAudius } from './audius'
import { searchTracks } from './itunes'
import { useLoader } from './useLoader'

/** Memuat isi playlist dari sumbernya (iTunes atau Audius). */
export function loadPlaylist(p: Playlist): Promise<Track[]> {
  return p.source === 'audius' ? loadAudius(p.query, PLAYLIST_SIZE) : searchTracks(p.query, PLAYLIST_SIZE)
}

export function usePlaylistTracks(p: Playlist | undefined) {
  return useLoader(p ? `playlist|${p.id}` : '', () => loadPlaylist(p!))
}
