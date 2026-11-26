# Google Play Console: what to enter

Everything below is ready to paste into the Play Console. Lines marked **You decide** are choices only
the account holder can make.

## Create the app

| Field | Value |
| --- | --- |
| App name (30 max) | `Sunny Barn Farm` |
| Default language | English (United States) |
| App or game | Game |
| Free or paid | **You decide.** A free app can never be changed to paid later. |
| Package name | `com.hamzav.sunnybarnfarm` (set in `android/app/build.gradle`; it can never change after the first upload) |

## Main store listing

**Short description (80 max)**

```
Tap the animals, play nine little games and collect gold stars on the farm!
```

**Full description (4000 max)**

```
Meet your new farm friends!

Sunny Barn Farm is a bright, friendly farm that answers back. Tap a cow and it moos. Tap a pig and it oinks. Tap again and your new friend does a trick.

12 FARM FRIENDS
Cows, horses, pigs, sheep, a goat, chickens, a rooster, ducks, a dog, cats, a frog and a sleepy owl. Every one has its own real recorded call, and a warm narrator says its name.

9 LITTLE GAMES
• Tractor Ride: drive the tractor, scoop up the hay and bring it to the barn
• Runaway Piglets: catch the piglets before they get away
• Muddy Pig Bath: scrub the muddiest pig on the farm until he shines
• Veggie Patch: match each vegetable to its shape
• Hide & Seek: who is peeking out from behind the tree?
• Star Animals: join the stars and see which animal appears
• Farm Band: make music with the animals, then copy the rooster's tune
• Listen!: who made that sound?
• Egg Hunt: find the eggs hiding around the farm

COUNT THE SLEEPY ANIMALS
When the sun goes down the animals head into the big red barn. Tap them to count along with the narrator, then try the "How many?" quiz.

STARS TO COLLECT
Finish a game and win a shiny gold star. Your stars are saved, and a big win sets off fireworks.

MADE FOR LITTLE HANDS
• Tap or drag, nothing else to learn
• A friendly narrator explains everything out loud
• No wrong answers, only a gentle "let's try together"
• Big buttons and big animals

Turn your sound on and come and say hello!
```

**Graphics** (all in `android/store/`)

| Slot | File | Size |
| --- | --- | --- |
| App icon | `icon-512.png` | 512 × 512 |
| Feature graphic | `feature-graphic.png` | 1024 × 500 |
| Phone screenshots (2 to 8) | `screenshots/phone/` | 1920 × 1080 |
| 7-inch tablet screenshots | `screenshots/tablet-7/` | 1920 × 1200 |
| 10-inch tablet screenshots | `screenshots/tablet-10/` | 2560 × 1600 |

Suggested order: `1-farm`, `2-meet-the-cow`, `3-games`, `4-tractor-ride`, `5-barn-at-night`, `6-how-many`.
Retake them with `node ios/tools/store-screenshots.mjs --play`; redraw the feature graphic and the launcher
icon with `node android/tools/make-art.mjs` (both need `python3 serve.py 8080 --no-open` running).

**Categorisation**

| Field | Value |
| --- | --- |
| Category | Educational (under Games). **You decide** |
| Tags | Educational, Casual |
| Contact email | **You decide.** Google shows it publicly on the listing. |
| Privacy policy | `https://farmgamedemo.vercel.app/privacy` |

## App content (the declarations under "Policy")

| Declaration | Answer |
| --- | --- |
| Privacy policy | `https://farmgamedemo.vercel.app/privacy` |
| Ads | No, the app does not contain ads |
| App access | All functionality is available without special access (no login) |
| Content rating | Fill in the questionnaire with category **Game**, and answer **No** to every question (no violence, fear, sexuality, gambling, language, controlled substances, user interaction, sharing of location, or purchases). The result is the lowest rating (Everyone / PEGI 3). |
| Target audience and content | **You decide** the age groups. Choosing any group under 13 puts the app under Google's Families Policy, which this app already meets: no ads, no data collected, no links out, no purchases. |
| Data safety | "Does your app collect or share any of the required user data types?" **No.** The app has no network permission and no third-party SDKs; the stars are saved on the device only. |
| Government apps, financial features, health | No to all |
| News app | No |

## Testing before production

Google requires new personal developer accounts to run a **closed test with at least 12 testers for 14 days**
before the app can be published to everyone. Internal testing (up to 100 testers you invite by email) works
straight away and is the quickest way to get the app onto your own phone.

**Release notes**

```
Welcome to Sunny Barn Farm!
```

## Notes for Google's reviewers (if asked)

```
Sunny Barn Farm is a self-contained game for young children. No account or sign-in is needed.
Everything (art, sounds, narration) is bundled in the app. It requests no permissions, makes no network requests, and contains no ads, no in-app purchases, no analytics and no third-party SDKs.
The game is drawn with HTML5 canvas inside a WebView that loads only files from the app's own assets; any other URL is blocked.
Credits and licences: press and hold the app icon, then choose Credits.
```
