SETTING UP THE BOARD
Until you do this, each visitor's card and songs show only in their own
browser, and the site tells them so. Visitors never sign in, and
everything here fits Supabase's free plan.

1. Supabase
   Make a project, or use one you have. Open SQL Editor, paste 1-table.sql, Run.

2. Edge Functions > deploy a new function called  board
   Replace the sample code with 2-function.ts.
   In the function's settings, turn OFF the JWT check, because visitors
   have no account.

3. Edge Functions > Secrets, add
     OWNER_KEY   a long random phrase only you know, 16+ letters and digits
   Never put it in the website files.

4. Open board.js and put the function's address in the first line:
     const BOARD_URL = "https://YOUR-PROJECT.supabase.co/functions/v1/board";

DELETING CARDS
Open the art gallery with "See every card", go to the very bottom, press
Owner and type your OWNER_KEY. That browser then shows Remove on every
card, drawings and notes alike. Cards a visitor reported appear with a
dashed outline, with Put back too. Press Sign out in the same place to leave.

THE PLAYLIST
It uses the same setup. Visitors paste a Spotify song link and it joins your
playlist straight away, for everyone. The title comes from Spotify itself.
While signed in as the owner, click the song sign: every added song has a
Remove button, and a removed song can't be added again.
Your own songs are in songs.js.

GOOD TO KNOW
- Each person can add three songs. Rude titles and names are refused.
- Drawings are not checked. They go straight up, and stay until you remove
  them or a visitor reports them.
- Notes and names with rude words, links or phone numbers are refused.
- One card each is enforced by browser and by network plus browser type.
  Someone determined can still get around it with another device.
- Changing OWNER_KEY later lets earlier visitors pin again.
- Free Supabase projects pause after a week without use. You can wake
  yours from the Supabase dashboard.
