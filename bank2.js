/* Extra question banks. Same format as bank.js: tag|question|option;option;option(;option)
   {me} = quiz creator, {you} = the person playing. IDs are line positions: never reorder, only append.
   BTC_BANK = "Behind the Curtain" (flirty / suggestive, never explicit). FUN_BANK = funny round (silly, not romantic). */
const parseBank = s => s.trim().split('\n').map(l=>{const p=l.split('|');return {g:p[0],t:p[1],o:p[2].split(';')};});
window.BTC_BANK = parseBank(`
s|What would {me} wear to make {you} do a double-take?|A sharp suit or little black dress;Something silky;Your favourite perfume and a smirk;{you}'s oversized shirt
s|Where would {me} most daringly steal a kiss from {you}?|In a lift;At a party;On a quiet beach;In the cinema
s|What's {me}'s ideal date night that ends in "your place or mine"?|Candlelit dinner;Cocktails and dancing;Movie and wine;Hot tub under the stars
s|Which of {you}'s features does {me} secretly stare at most?|The smile;The eyes;The hands;The shoulders
s|What would {me} whisper in {you}'s ear at a crowded party?|"Let's leave early";"You look incredible";"I'm planning something for later";"Don't look at me like that"
s|What's {me}'s favourite way to be woken up?|Slow kisses;Breakfast in bed;A gentle massage;A cheeky whisper
s|Which lazy Sunday would {me} pick with {you}?|Never leaving bed;A bath for two;A long cuddly movie;Cooking together in pyjamas
s|What's {me}'s flirtiest text style?|Cheeky emojis;A long sweet message;A mysterious "later…";A selfie with a smirk
s|{me}'s dream surprise getaway for just the two of you?|A cabin with a fireplace;A beach villa;A luxury hotel suite;A rooftop picnic
s|What does {me} find most irresistible about {you}'s style?|All dressed up;Casual and cosy;Messy morning hair;{you} wearing {me}'s hoodie
s|Which "game" would {me} most want to play with {you} after dark?|Truth or dare;Cards with cheeky forfeits;A massage swap;Hide and seek (the grown-up version)
s|What's {me}'s idea of the perfect slow dance?|In the kitchen at midnight;At a wedding;On the balcony;In the living room with the lights low
s|How does {me} like to be teased?|With a sly look;With a sneaky touch;With a naughty text;With a long dramatic pause
s|What would {me} choose for a steamy bath for two?|Bubbles and candles;Whisky and jazz;Champagne and strawberries;Just us and the dark
s|Which pet name would {me} secretly love {you} to whisper?|Gorgeous;Trouble;Sexy;Mine
s|What does {me} do when {you} wears something really good?|Wolf-whistles;Stares in silence;Pulls {you} closer;Suggests staying in
s|What would {me} rather get from {you}?|A slow kiss on the neck;A long massage;A mysterious love note;A lingering hug from behind
s|{me}'s most dangerous daydream about {you} involves...|A hotel lift;The kitchen at midnight;A moonlit swim;A road-trip detour
s|{me}'s cheekiest wish for a weekend away?|A do-not-disturb sign all day;Room service on repeat;A midnight swim, no one around;Never leaving the room
s|How long can {me} resist {you} in a really good outfit?|About five minutes;Zero – instant;Depends on the music;Forever (poker face)
s|What kind of kiss does {me} love most?|Slow and lingering;Surprising and passionate;Soft and sweet;Playful and quick
s|Which lighting sets {me}'s mood?|Candles;Neon;Fairy lights;Moonlight
s|What would {me} choose for a flirty photoshoot with {you}?|Black and white;Beach sunset;Cosy hotel robes;Dressed up and dramatic
s|Where does {me} love being kissed most?|The neck;The hand;The forehead;The shoulder
s|What's the cheekiest thing {me} would try in public?|Holding hands under the table;Whispering something naughty;Stealing a kiss in a corner;Winking across the room
s|Which "dare" would {me} actually take?|Dancing with {you} in public;Sending a cheeky selfie;Kissing {you} in a lift;Skipping the party for a private one
s|If {me} wrote {you} a steamy short story, the setting would be...|A Parisian hotel;A beach at night;A snowed-in cabin;An old library
s|How does {me} start a date that's secretly heading somewhere?|Eye contact all through dinner;Sitting extra close;Playing footsie;A single raised eyebrow
s|What's {you}'s most dangerous habit, says {me}?|That look;Biting your lip;Laughing in {me}'s ear;Stealing the covers
s|What would {me} wear to bed on a hot night?|Not much;Silk;Boxers and a tee;{you}'s shirt
s|Which massage would {me} request?|Shoulders;Feet;Full body with oil;Scalp
s|Where would {me} most want a spontaneous make-out?|In the rain;In the car;At the front door;By the fridge at 2am
s|What song would {me} put on for a seductive evening?|Slow R&B;Sultry jazz;A retro love ballad;Something with heavy bass
s|What makes the best "morning after" for {me}?|Pancakes in bed;A long lazy cuddle;Coffee and kisses;Sneaking back under the covers
s|What's {me}'s ideal make-up after a silly argument?|A long hug;A cheeky apology text;A kiss on the neck;Pretending nothing happened
s|Which staycation must-have would {me} pack?|Fresh sheets;Champagne;Massage oil;Fairy lights
s|What's {me}'s biggest non-physical turn-on?|A great sense of humour;Confidence;Being really listened to;A surprise gesture
s|Which chore would {me} say is sexiest to do together?|Cooking;Dancing while cleaning;Washing the car;Painting a room
s|Which holiday moment would {me} relive with {you}?|A midnight swim;A hotel balcony;A beach sunrise;A dance in a bar
s|{me}'s favourite flirty compliment?|"You're trouble";"You're my favourite view";"You take my breath away";"I can't keep my hands off you"
s|How would {me} spoil {you} for a whole day?|Breakfast and a massage;Fancy dinner and dancing;A surprise getaway;Cuddles and no phones
s|How would {me} describe {you}'s kiss?|Soft;Hungry;Playful;Unforgettable
s|Which romantic dare would {me} choose?|Dancing in the rain;Kissing on a rooftop;A love note in a restaurant;A midnight picnic
s|What makes {me} blush?|A compliment from {you};{you}'s stare;A surprise kiss;A wink
s|Best snack to share in bed, according to {me}?|Strawberries and cream;Chocolate;Popcorn;Pizza
s|Which spot at home would {me} most like to set up for a date night?|The bedroom;The balcony;The living room;The bathtub
s|What would {me} text {you} at 11pm to get their attention?|"Come here";"Still awake?";"Thinking about you";A very suggestive emoji
s|What would {me} say is the sexiest accent?|French;Italian;Scottish;Irish
s|How would {me} like to be surprised after a long week?|A candlelit welcome home;A bath already run;A cheeky note on the pillow;Takeaway and a slow dance
s|Which outfit of {you}'s drives {me} wild?|A well-fitting suit;A summer dress or shorts;Gym gear;A cosy jumper
s|What would be {me}'s signature move on a dance floor with {you}?|Pulling {you} in close;A dramatic dip;Slow swaying;Spinning {you} around
`);
window.FUN_BANK = parseBank(`
j|If {me} were a kitchen appliance, they'd be...|The toaster that burns everything;The fridge that hums at 3am;The air fryer everyone swears by;The kettle that's always on
j|What would {me} name a pet goldfish?|Gary;Sir Bubbles;Nugget;Beyoncé
j|How would {me} survive a zombie apocalypse?|Hide in the pantry;Befriend the zombies;Become the leader;Pretend to be a zombie
j|What would be {me}'s last words before starting a diet?|"One more biscuit";"Is that cake?";"I'll start Monday";"Pizza first"
j|What would {me} do if they met a talking pigeon?|Ask for gossip;Start a podcast;Run away screaming;Offer it chips
j|What's {me}'s most useless superpower?|Always picking the slowest queue;Knowing every dog's name;Never losing a sock;Talking to ducks badly
j|Which silly dance move is {me}'s signature?|The sprinkler;The robot;The shopping trolley;The chicken dance
j|If {me} were a cartoon character, they'd be...|The clumsy hero;The grumpy sidekick;The overexcited puppy;The mysterious villain
j|What would {me} do if the Wi-Fi died for a week?|Panic;Pretend to enjoy nature;Leech from the library;Call everyone they know
j|What would {me}'s autobiography be called?|"Oops, I Did It Again";"Snack Time";"I Meant to Do That";"Still Looking for My Keys"
j|What's {me}'s most embarrassing karaoke choice?|A power ballad;A rap with half the words;Baby Shark;Whatever's already on screen
j|What would {me} do if a seagull stole their chips?|Chase it;Negotiate;Cry;Accept defeat
j|How would {me} react to a surprise party?|Scream;Cry;Hide;Immediately ask where the cake is
j|If {me} were a dog, they'd be...|A golden retriever – happy about everything;A pug – snoring and snacking;A husky – very dramatic;A chihuahua – tiny and furious
j|What's {me}'s secret talent nobody asked for?|Burping the alphabet;Impressions of teachers;Eating a pie in record time;Folding a fitted sheet
j|Which weird food combo would {me} defend to the death?|Pineapple on pizza;Chips in a sandwich;Cheese and jam;Peanut butter and pickles
j|What is {me}'s worst fear in a shopping centre?|Bumping into an ex;Getting lost in IKEA;The free-sample lady;Meeting the boss in trackies
j|What would {me} do with a time machine?|Fix a bad haircut;Buy shares early;Meet a dinosaur;Skip every Monday
j|On a reality show, {me} would be the...|Dramatic one;Sleepy one;Snack thief;Surprise winner
j|What does {me} do when their favourite song comes on?|Air guitar;Dance badly;Sing the wrong lyrics;Turn it up and grin silently
j|What would {me} say to a friendly alien?|"Take me with you";"Do you have snacks?";"Is this a prank?";"Take my sibling instead"
j|How does {me} handle a spider in the room?|Calmly relocates it;Leaves the room;Screams and hands over a shoe;Names it and keeps it
j|What is {me}'s classic excuse for being late?|Traffic;Lost keys;"I was right on time!";Just one more episode
j|What would {me}'s superhero name be?|Captain Snooze;The Snack Avenger;Wi-Fi Wizard;Lord of the Lost Socks
j|Which animal would {me} want as a sidekick?|A sarcastic parrot;A loyal sloth;A tiny dragon;A very confident goat
j|What would {me} do first with a million dollars?|Buy a ridiculous car;Rent a castle;Hire a personal chef;Buy snacks for a year
j|What's {me}'s move when they trip in public?|Pretend to jog;Turn it into a dance;Glare at the footpath;Laugh until they cry
j|What's the silliest thing {me} has ever Googled?|"Can dogs eat pizza?";"Am I a lizard?";"Why is my cat judging me?";"How to adult"
j|What would {me}'s ringtone be?|A clucking chicken;A dramatic opera;The boring default;A meme sound
j|If {me} joined the circus, they'd be...|The clown;The tightrope walker;The human cannonball;The ice-cream seller
j|How does {me} act when hangry?|Dramatic sighs;Sudden silence;Snappy jokes;Eats everyone else's food
j|What's {me}'s theme song when they walk into a room?|Eye of the Tiger;A kazoo;The Imperial March;A sad trombone
j|What would {me} do if they woke up as their pet?|Nap all day;Eat everything;Chase their tail;Judge everyone
j|Which meme describes {me}'s mornings?|Dumpster fire;Sleepy cat;Confused Travolta;"This is fine"
j|Which movie character would {me} swap lives with for a day?|Shrek;Batman;Mrs Doubtfire;Forrest Gump
j|What would {me} do with an extra hour each day?|Nap;Scroll;Binge TV;Pretend to be productive
j|What's {me}'s party trick?|The moonwalk;Juggling snacks;Speed-eating;Dad jokes
j|How does {me} react to a stubbed toe?|A silent scream;Loud swearing;Hopping on one leg;Lying on the floor
j|If {me} had to speak only in rhymes all day...|They'd be awesome;They'd fail by lunch;It'd get annoying fast;They'd launch a rap career
j|What would {me} do if they saw a UFO?|Film it badly;Wave;Run;Ask for a lift
j|What's {me}'s worst dad joke style?|Puns about cheese;Anything with "dad" in it;Knock-knock jokes;A joke that needs explaining
j|What would {me} bring to a desert island?|A Wi-Fi router;Endless chips;A guitar;A volleyball named Wilson
j|What does {me} say when caught eating the last biscuit?|"It was already like that";"The dog did it";"I was saving it for you";Silence and crumbs
j|{me}'s first law if they ruled the world for a day?|Mandatory naps;Free pizza Fridays;Banning Mondays;Pets in every office
j|What's {me}'s idea of exercise?|Walking to the fridge;Dancing in the kitchen;Chasing the bus;Stretching on the couch
j|What would {me} do if a giant duck attacked the city?|Make friends;Run;Film it;Bring bread
j|How would {me} act as a mime who loses their voice?|Overacting;Accidentally talking;Getting trapped in an invisible box;Quitting immediately
j|What would {me} be the world champion of?|Napping;Procrastinating;Finding the best snack;Winning arguments in the shower
`);
