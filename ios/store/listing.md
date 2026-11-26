# App Store Connect: what to enter

Everything below is ready to paste into App Store Connect. Lines marked **You decide** are choices only
the account holder can make.

## App information

| Field | Value |
| --- | --- |
| Name (30 max) | `Sunny Barn Farm` |
| Subtitle (30 max) | `Tap, play and count on a farm` |
| Bundle ID | `com.hamzav.sunnybarnfarm` (change it in `ios/tools/make-project.rb` if you want another, before the first upload) |
| SKU | `sunnybarnfarm-ios` |
| Primary language | English (U.S.) |
| Primary category | Games, with subcategories Family and Educational. Or Education. **You decide** |
| Kids Category | **You decide.** If you tick "Made for Kids" you must pick an age band (5 and under, 6–8 or 9–11) and it can never be unticked for this app. The game already meets the Kids rules: no adverts, no purchases, no links out, no data collected. |
| Content rights | "Yes, it contains third-party content and I have the rights": the sound recordings are CC0 and CC BY, credited in the app (Settings > Barn Farm > Credits and licences). |
| Copyright | `2026 <your name or company>` |
| Price | **You decide** |

## Version 1.0

**Promotional text (170 max)**

```
Meet your new farm friends! Tap a cow and it moos right back, drive the tractor, catch the runaway piglets and collect gold stars.
```

**Description**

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

**Keywords (100 max, comma separated)**

```
farm,animals,animal sounds,toddler,kids,preschool,counting,learn,barn,cow,pig,tractor,puzzle,baby
```

**What's New**

```
Welcome to Sunny Barn Farm!
```

**URLs**

| Field | Value |
| --- | --- |
| Privacy Policy URL | `https://farmgamedemo.vercel.app/privacy` |
| Marketing URL | Optional. The landing page now has its own repository (`hamzav888/farmgame-landing`); use its address once it is hosted. |
| Support URL | **You decide.** Apple wants a page where people can reach you. A page with a contact email is enough; tell me the address to publish and I will add it. |

## Screenshots

In `ios/store/screenshots/`, taken from the game at the exact sizes App Store Connect asks for.
Upload up to ten per size; the first three matter most.

| Slot in App Store Connect | Folder | Pixels |
| --- | --- | --- |
| iPhone 6.9" Display | `iphone-6.9/` | 2868 × 1320 |
| iPad 13" Display | `ipad-13/` | 2752 × 2064 |

Suggested order: `1-farm`, `2-meet-the-cow`, `3-games`, `4-tractor-ride`, `5-barn-at-night`, `6-how-many`.
Retake them any time with `node ios/tools/store-screenshots.mjs` while `python3 serve.py 8080 --no-open` is running.

## App Privacy ("nutrition label")

Answer **"No, we do not collect data from this app."** The label then reads *Data Not Collected*.
The app has no network code, no analytics and no third-party SDKs; the stars are saved on the device only.

## Age rating questionnaire

Answer **None / No** to every question: no violence, no mature themes, no gambling, no contests,
no unrestricted web access, no user-generated content, no messaging, no advertising.
The result is the lowest rating (4+).

## Export compliance

Already answered in the app (`ITSAppUsesNonExemptEncryption = NO`): it uses no encryption.

## Notes for App Review

```
Sunny Barn Farm is a self-contained game for young children. No account or sign-in is needed.

• Everything (art, sounds, narration) is bundled in the app. It makes no network requests.
• No adverts, no in-app purchases, no analytics, no third-party SDKs, no links out of the app.
• No personal data is collected. The only thing saved is the star count, on the device.
• The game is drawn with HTML5 canvas inside a WKWebView that loads only local files from the app bundle through a custom URL scheme; navigation to any other URL is blocked.
• Sound credits and licences: Settings app > Barn Farm > Credits and licences.
• The app is landscape only. Sound follows the device's silent switch.

To try it: tap "Let's Play!", tap any animal, tap the big red barn, use the sun/moon button for night, and the game-controller button for the mini-games.
```

## TestFlight

**Beta App Description**

```
A bright, friendly farm for young children: tap the animals to hear their real calls, play nine little games and count the sleepy animals in the barn.
```

**What to Test**

```
Please play on your own phone or tablet with the sound on. Things worth checking: does every animal make its sound, is the narrator clear, do the mini-games work with small fingers, and does anything look cut off on your screen?
```

Internal testers (up to 100 people on your team) can install as soon as a build finishes processing.
External testers need a short Beta App Review first, and that review needs the privacy policy URL above and a feedback email.
