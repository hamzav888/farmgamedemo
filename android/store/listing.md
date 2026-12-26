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
Learn animals, counting and shapes. No ads, no purchases, no sign-up.
```

**Full description (4000 max)**

```
Animal names, animal sounds, counting, shapes and listening: first learning for toddlers and preschoolers, on a farm where every animal answers back.

Sunny Barn Farm turns early learning into play, and it is only the farm: no ads, no in-app purchases, no sign-up, and nothing collected about your child. Every animal is named out loud by a warm narrator and all the instructions are spoken, so children can play and learn on their own before they can read.

Just the farm, nothing else
• No ads: nothing interrupts play and nothing is sold to your child
• No in-app purchases: nothing to buy, by accident or otherwise
• No sign-up and no accounts: open it and play
• Nothing is collected about your child, and nothing leaves the device
• No links out of the game: little fingers cannot wander onto the web
• Plays without an internet connection: in the car, on a plane, in the waiting room
• Calm and kind: gentle music, soft colors and a narrator who never scolds

What your child practices
• Animal names: twelve farm animals, each named out loud
• Animal sounds: real recorded calls to hear and match to the right animal
• Counting: tap the sleeping animals one by one while the narrator counts along
• Numbers: answer the "How many?" quiz by choosing the right number
• Shapes: match each vegetable to the hole with its shape
• Listening: hear a sound and find the animal that made it
• Memory: hear the rooster's tune and play it back in order
• Looking closely: find the hidden eggs and spot who is peeking out
• Number order: join the numbered stars, one, two, three
• Hand control: tap, drag, scrub and trace
• Day and night: see the farm change when the sun goes down

Nine learning games
• Listen!: who made that sound? Listening and animal sounds
• Veggie Patch: shapes and matching
• Farm Band: music, memory and putting things in order
• Star Animals: join the numbered stars in order to draw an animal in the night sky
• Hide & Seek: who is peeking out from behind the tree?
• Egg Hunt: find the eggs hiding around the farm
• Tractor Ride: steer the tractor and bring the hay home to the barn
• Runaway Piglets: quick eyes and quick fingers
• Muddy Pig Bath: scrub the muddiest pig on the farm until he shines

Count in the barn
At night the animals go into the big red barn to sleep. Tap each one to count along with the narrator, then try the "How many?" quiz. A wrong guess is never a failure: the narrator says "let's count them together" and counts again with your child.

Twelve animals to learn
Cow, horse, pig, sheep, goat, chicken, rooster, duck, dog, cat, frog and owl. Tap one to hear its name and its real call. Tap again and it does a trick.

Built for early learners
• Spoken instructions throughout, no reading needed
• Tap or drag, nothing else to learn
• Big buttons and big animals for small fingers
• A gold star for every finished game, saved for next time

Turn the sound on and start learning on the farm!
```

Several lines of the description promise parents no ads, no in-app purchases, no sign-up, nothing
collected, no links out and play without internet. Each is true of the app as it is today. If any of them
ever stops being true, change the description in the same update: a listing that promises what the app
does not do is a rejection in itself.

**Why this text passes Google's checks**

| Google's rule | How the text keeps to it |
| --- | --- |
| Metadata: no emoji, no words in capitals for emphasis, no repeated or unrelated keywords | Plain sentence-case headings; each search word appears once or twice, in a real sentence |
| Metadata: no "best", "#1", "top", "new", "free", "sale", "download now", no review quotes | None of them appear, in the title, the short description or the full one |
| Deceptive behaviour: the listing must match the app | Every animal, game and skill named is in the build. The text says what children *practice*; it promises no results, and uses no words like "proven", "curriculum" or "teacher approved" |
| Families: the listing must match the declared audience | "Toddlers and preschoolers" matches the *5 and under* answer under Target audience; if you choose another age group, change those three words |
| No mention of other stores or platforms | Apple and the App Store are not mentioned |

**Use the designed set in `store-kit/`** (open `store-kit/index.html`: all text with Copy buttons, plus the images; made by `ios/tools/store-posters.mjs` and `ios/tools/make-store-page.py`).
The plain captures below are kept as a fallback.

**Graphics** (all in `android/store/`)

| Slot | File | Size |
| --- | --- | --- |
| App icon | `icon-512.png` | 512 × 512 |
| Feature graphic | `feature-graphic.png` | 1024 × 500 |
| Phone screenshots (2 to 8) | `screenshots/phone/` | 1920 × 1080 |
| 7-inch tablet screenshots (optional, 4 to 8) | `screenshots/tablet-7/` | 1920 × 1200 |
| 10-inch tablet screenshots (optional, 4 to 8) | `screenshots/tablet-10/` | 2560 × 1600 |

The icon is a 32-bit PNG and the feature graphic a 24-bit PNG with no transparency, as Google requires.
The phone screenshots are exactly 16:9 at 1920 × 1080: upload at least three, which is what Google asks
of a game before it will consider featuring it.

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
| Privacy policy | `https://farmgamedemo.vercel.app/privacy` (the same policy is inside the app: press and hold the app icon, then *Privacy*) |
| Ads | No, the app does not contain ads |
| Sign-in details (was "App access") | All functionality is available without any restrictions (no login) |
| Content rating | Fill in the questionnaire with category **Game**, and answer **No** to every question (no violence, fear, sexuality, gambling, language, controlled substances, user interaction, sharing of location, or purchases). The result is the lowest rating (Everyone / PEGI 3). |
| Target audience and content | **You decide** the age groups. The game's own start screen says "Ages 1–5", so *5 and under* is the matching answer (Google compares the two; change the badge in `index.html` if you pick something else). Any group under 13 puts the app under Google's Families Policy, which this app already meets: no ads, no data collected, no links out, no purchases. |
| Data safety | "Does your app collect or share any of the required user data types?" **No.** The app has no network permission and no third-party SDKs; the stars are saved on the device only. |
| Advertising ID | No, the app does not use an advertising ID |
| Government apps | No |
| Financial features | My app doesn't provide any financial features |
| Health apps | No health features |
| News and magazine app | No |

**On the account, not the app** (Google asks for these when the developer account is created):

| Item | Answer |
| --- | --- |
| Identity verification | **You do this**, with your own ID. |
| Trader status (EU rules) | **You decide.** It is a legal self-assessment; a free app with no ads and no purchases is usually declared as *not a trader*. |
| Package name registration | Automatic for a new app created in the Play Console. |

## Testing before production

Google requires personal developer accounts to run a **closed test with at least 12 testers who stay opted
in for 14 days in a row** before the app can be published to everyone; after that you press *Apply for
production* on the Dashboard and answer a few questions about the test. Internal testing (up to 100
testers you invite by email) works straight away and is the quickest way to get the app onto your own phone.

Apps for children get a longer review: Google says up to 7 days, sometimes more.

**Release notes**

```
Welcome to Sunny Barn Farm!
```

## Notes for Google's reviewers (if asked)

```
Sunny Barn Farm is a self-contained game for young children. No account or sign-in is needed.
Everything (art, sounds, narration) is bundled in the app. It requests no permissions, makes no network requests, and contains no ads, no in-app purchases, no analytics and no third-party SDKs.
The game is drawn with HTML5 canvas inside a WebView that loads only files from the app's own assets; any other URL is blocked.
The privacy policy and the credits are inside the app: press and hold the app icon and choose Privacy, or open Settings > Apps > Barn Farm > Additional settings in the app.
```
