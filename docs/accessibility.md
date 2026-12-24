# Accessibility

PocketArcade aims to be playable and understandable by as many people as possible.

## What we do

- **Two input methods for every game.** Each game works with keyboard only and with touch only; mouse works for
  paddle games. No game needs precision gestures — Snake accepts short swipes or an on-screen d-pad.
- **Labelled controls.** All buttons have accessible names (e.g. *Pause*, *Restart*, *Back to arcade*), and the
  canvas has a label describing its keyboard controls.
- **Visible focus.** A high-contrast amber focus ring appears on every interactive element.
- **Not colour-only.** Scores, lives, levels, pause and game-over states are announced as text. Tougher bricks have
  an outline, not just a different colour.
- **Contrast.** Text and controls use light text on deep navy (well above WCAG AA 4.5:1); accents are bright cyan and
  amber.
- **Reduced motion.** UI transitions are removed when the OS requests reduced motion, or when chosen in Settings.
- **Scalable text.** Sizes are in `rem` and respect the browser's font size.
- **Touch targets** are at least 44×44 px.
- **No surprise resumes.** Games pause when you switch away and only resume when you press *Resume*.
- **Slow mode.** *Settings → Game speed* runs games that need quick reactions at 75% or 50% speed, with separate best
  scores.
- **Sound is optional** and never required to play.
- A *Skip to content* button is available to keyboard users.
- **Game controllers** work in every game and menu: D-pad or left stick and A, or a pointer on the right stick.
- **Keyboard shortcuts** in every game: Space start, P/Esc pause, R restart, M sound, F full screen.
- **Comfortable touch play.** Swipes and drags work anywhere around the board, so fingers don't cover the game. The
  on-screen arrow pad can be hidden, and vibration can be switched off, in Settings.
- **Screen stays awake** during play (where the Wake Lock API is available).
- **Orientation-friendly.** Every game works in portrait and landscape; landscape moves the arrow pad beside the
  board.

## Known limitations

- The game playfields are canvases; screen-reader users get score and state updates but not a description of the
  board. Turn-based puzzle games (planned) are better suited to full screen-reader support.
- Real-time games require some reaction speed, even in slow mode.

## Testing checklist

- Keyboard only: tab through home → open a game → start, pause (P/Esc), resume, restart, exit.
- Screen reader (VoiceOver / TalkBack / NVDA): page titles, headings, button names, score announcements.
- 200% browser zoom: no lost content.
- OS reduced motion on: no interface animation.

Please report accessibility problems as issues — they are treated as bugs.
