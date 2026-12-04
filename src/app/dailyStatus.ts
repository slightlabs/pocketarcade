import { games } from '../registry';
import { dailyDoneOn } from '../storage/daily';
import { dayKey, playedToday } from '../storage/streaks';

/** Games with a daily puzzle, in home-screen order. */
export const dailyGames = () => games.filter((g) => g.daily);

/** Has the player finished this game's puzzle for that day? */
export function isDailyDone(day: string, gameId: string): boolean {
  if (dailyDoneOn(day).includes(gameId)) return true;
  // Plays from before the calendar existed only left a "played today" mark.
  if (day !== dayKey(new Date())) return false;
  return playedToday(`daily:${gameId}`) || (gameId === 'prism' && playedToday('game:prism'));
}
