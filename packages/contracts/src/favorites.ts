import { z } from "zod";
import { Coordinates } from "./coordinates";

/** HOME and WORK are unique per user (one each); SAVED may repeat. */
export const FavoriteLabel = z.enum(["HOME", "WORK", "SAVED"]);
export type FavoriteLabel = z.infer<typeof FavoriteLabel>;

/** Writable fields. The owner is never part of the input: it comes from the verified token only. */
export const FavoriteInput = z.object({
  label: FavoriteLabel,
  displayName: z.string().trim().min(1).max(200),
  coordinates: Coordinates,
});
export type FavoriteInput = z.infer<typeof FavoriteInput>;

export const Favorite = FavoriteInput.extend({
  id: z.string().min(1),
  createdAt: z.string().datetime({ offset: true }),
  updatedAt: z.string().datetime({ offset: true }),
});
export type Favorite = z.infer<typeof Favorite>;

export const FavoritesListResponse = z.object({ favorites: z.array(Favorite) });
export type FavoritesListResponse = z.infer<typeof FavoritesListResponse>;
