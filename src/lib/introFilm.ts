import { introFrames } from "./introFrames";

export type FilmName = keyof typeof introFrames;
export type Film = (typeof introFrames)[FilmName];

/** Where the hole sits in the desktop film while the rabbits burst out of it. */
export const BURST = {
  from: 47,
  to: 62,
  x: 962,
  y: 538,
  radius: 182,
  /** Directions (degrees clockwise from pointing right) of the rabbits that
   *  leave over the top and under the bottom, to the left and to the right. */
  upLeft: 245,
  upRight: 295,
  downLeft: 112,
  downRight: 62,
  /** The two that run out level: to the left and to the right, a little upward. */
  left: 197,
  right: 340,
} as const;

const loading = new Map<FilmName, Promise<HTMLImageElement[]>>();
const loaded = new Map<FilmName, HTMLImageElement[]>();

/** Load (once) and decode every picture of a film. */
export function loadFilm(name: FilmName) {
  let promise = loading.get(name);
  if (!promise) {
    const film = introFrames[name];
    promise = Promise.all(
      Array.from({ length: film.count }, (_, i) => {
        const img = new Image();
        img.src = `/intro/${name}/${String(i + 1).padStart(2, "0")}.webp`;
        return img.decode().then(() => img);
      }),
    ).then((images) => {
      loaded.set(name, images);
      return images;
    });
    // A failed load can be tried again later.
    promise.catch(() => loading.delete(name));
    loading.set(name, promise);
  }
  return promise;
}

/** The film's pictures if they have already loaded, otherwise null. */
export function filmIfLoaded(name: FilmName) {
  return loaded.get(name) ?? null;
}

/** Picture number showing at animation frame `f`. */
export function pictureAt(film: Film, f: number) {
  let n: number = film.seq[0][1];
  for (const [start, picture] of film.seq) {
    if (start > f) break;
    n = picture;
  }
  return n;
}
