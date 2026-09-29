import { CROSSPLAY_GAMES_STORAGE_KEY } from "~/constants";

export const useCrossplayGames = () =>
  useState<GameWithRelations[]>(CROSSPLAY_GAMES_STORAGE_KEY, () => []);
