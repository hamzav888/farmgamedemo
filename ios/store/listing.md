# App Store Connect: what to enter

Everything below is ready to paste into App Store Connect. Lines marked **You decide** are choices only
the account holder can make.

## App information

| Field | Value |
| --- | --- |
| Name (30 max) | `Sunny Barn Farm` |
| Subtitle (30 max) | `Learn animals, numbers, shapes` |
| Bundle ID | `com.matrixx.sunnybarnfarm` (change it in `ios/tools/make-project.rb` if you want another, before the first upload) |
| SKU | `sunnybarnfarm-ios` |
| Primary language | English (U.S.) |
| Primary category | **Recommended: Education, with Games as the secondary category** (subcategories Educational and Family). The listing is written around what children learn, so Education is where parents will look for it. **You decide** |
| Kids Category | **Recommended: tick "Made for Kids" and choose "5 and under".** The game's own start screen says "Ages 1–5", and Apple's rule 5.1.4 says an app that is *not* in the Kids Category may not use words or pictures in its name, subtitle, icon, screenshots or description that show it is mainly for children; this listing does. Once ticked it can never be unticked for this app. The game meets the Kids rules: no ads, no purchases, no links out of the app, no data collected, and the privacy policy opens inside the app. |
| Content rights | "Yes, it contains third-party content and I have the rights": the sound recordings are CC0 and CC BY, credited in the app (Settings > Sunny Barn Farm > Credits and licences). |
| Copyright | `2026 AI Applications and Solutions Inc` |
| Price | **You decide** |

## Version 1.0

**Promotional text (170 max)**

```
Animal names and sounds, counting and shapes on a calm, friendly farm. No ads, no in-app purchases, and nothing collected about your child.
```

**Description (4000 max)**

```
Animal names, animal sounds, counting, shapes and listening: first learning for little ones, on a farm where every animal answers back.

Sunny Barn Farm turns early learning into play, and it is only the farm: no ads, no in-app purchases, no sign-up, and nothing collected about your child. Every animal is named out loud by a warm narrator and all the instructions are spoken, so children can play and learn on their own before they can read.

JUST THE FARM, NOTHING ELSE
• No ads: nothing interrupts play and nothing is sold to your child
• No in-app purchases: nothing to buy, by accident or otherwise
• No sign-up and no accounts: open it and play
• Nothing is collected about your child, and nothing leaves the device
• No links out of the game: little fingers cannot wander onto the web
• Plays without an internet connection: in the car, on a plane, in the waiting room
• Calm and kind: gentle music, soft colors and a narrator who never scolds

WHAT YOUR CHILD PRACTICES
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

NINE LEARNING GAMES
• Listen!: who made that sound? Listening and animal sounds
• Veggie Patch: shapes and matching
• Farm Band: music, memory and putting things in order
• Star Animals: join the numbered stars in order to draw an animal in the night sky
• Hide & Seek: who is peeking out from behind the tree?
• Egg Hunt: find the eggs hiding around the farm
• Tractor Ride: steer the tractor and bring the hay home to the barn
• Runaway Piglets: quick eyes and quick fingers
• Muddy Pig Bath: scrub the muddiest pig on the farm until he shines

COUNT IN THE BARN
At night the animals go into the big red barn to sleep. Tap each one to count along with the narrator, then try the "How many?" quiz. A wrong guess is never a failure: the narrator says "let's count them together" and counts again with your child.

TWELVE ANIMALS TO LEARN
Cow, horse, pig, sheep, goat, chicken, rooster, duck, dog, cat, frog and owl. Tap one to hear its name and its real call. Tap again and it does a trick.

BUILT FOR EARLY LEARNERS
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

**Keywords (100 max, comma separated)**

```
toddler,preschool,kids,baby,learning,counting,sounds,games,educational,puzzle,music,cow,pig,tractor
```

Customers never see the keywords. They leave out every word already in the name and subtitle (sunny, barn,
farm, learn, animals, numbers, shapes), because Apple searches those anyway and repeating them wastes space.

**What's New**

App Store Connect does not ask for this on a first version. For the first update:

```
Thank you for playing Sunny Barn Farm! This update makes the farm run more smoothly.
```

**Why this text passes review**

| Apple's rule | How the text keeps to it |
| --- | --- |
| 2.3.1, 2.3.3: describe only what the app really does | Every animal, game and skill named is in the build. The text says what children *practice*; it promises no results, and uses no words like "proven", "curriculum" or "teacher approved" |
| 2.3.7: no prices, no rankings, no other apps' names, no keyword stuffing | No "free", "best" or "#1"; no trademarks; each keyword is used once |
| 2.3.10: no mention of other platforms | Android and Google Play are not mentioned |
| 5.1.4: words aimed at children only in the Kids Category | "Little ones", "toddler" and "preschool" are fine once "Made for Kids" is ticked, and only then |
| 1.3: Kids apps | Nothing in the text invites a child to buy, sign up, rate the app or leave it |

**URLs**

| Field | Value |
| --- | --- |
| Privacy Policy URL | `https://sunnybarnfarm.io/privacy/` (the same text is at `https://farmgamedemo.vercel.app/privacy`, and inside the app on the start screen) |
| Marketing URL | Optional: `https://sunnybarnfarm.io` |
| Support URL | Required. Apple wants a page with a way to reach you. `https://aiapplicationsandsolutions.com` works today: it shows the contact email. |

## Screenshots

**Use the designed set in `store-kit/`** (open `store-kit/index.html`: all text with Copy buttons, plus the images; made by `ios/tools/store-posters.mjs` and `ios/tools/make-store-page.py`).
**Header and Search Results** (App Store version page > Product Page Information; shown on iOS 27 and later): `store-kit/apple/header-3840x1646.png` and
`store-kit/apple/search-results-3840x2560.png`. The search image replaces the screenshots in search results.
The plain captures below are kept as a fallback.

In `ios/store/screenshots/`, taken from the game at the exact sizes App Store Connect asks for.
Upload up to ten per size; the first three matter most.

| Slot in App Store Connect | Folder | Pixels |
| --- | --- | --- |
| iPhone 6.9" Display | `iphone-6.9/` | 2868 × 1320 |
| iPhone 6.3" / 6.1" Display (medium, Dynamic Island) | `iphone-6.3/` | 2556 × 1179 |
| iPad 13" Display | `ipad-13/` | 2752 × 2064 |

App Store Connect marks which iPhone slot it requires; fill that one, and the other if it is offered.
The iPad 13" set is required because the app runs on iPad. Screenshots for the folding iPhone Duo
become a requirement in April 2027 for apps built with the iOS 27.1 SDK or later; they are not needed today.

Suggested order: `1-farm`, `2-meet-the-cow`, `3-games`, `4-tractor-ride`, `5-barn-at-night`, `6-how-many`.
Retake them any time with `node ios/tools/store-screenshots.mjs` while `python3 serve.py 8080 --no-open` is running.

## App Privacy ("nutrition label")

Answer **"No, we do not collect data from this app."** The label then reads *Data Not Collected*.
The app has no network code, no analytics and no third-party SDKs; the stars are saved on the device only.

## Age rating questionnaire

Answer **None / No** to every question. The questionnaire's groups, and why each is No:

| Group | Answer |
| --- | --- |
| In-App Controls (parental controls, age assurance) | No: the app has neither, and needs neither |
| Capabilities (unrestricted web access, user-generated content, social media, messaging and chat, shared location, advertising) | No to all: the app never goes online |
| Mature Themes (profanity, horror, alcohol/tobacco/drugs, dating) | None |
| Medical or Wellness | None |
| Sexuality or Nudity | None |
| Violence (cartoon, realistic, weapons) | None |
| Chance-Based Activities (gambling, simulated gambling, contests, loot boxes) | None |

The result is the lowest rating (4+).

## Export compliance

Already answered in the app (`ITSAppUsesNonExemptEncryption = NO`): it uses no encryption.

## Notes for App Review

```
Sunny Barn Farm is a self-contained game for young children. No account or sign-in is needed.

• Everything (art, sounds, narration) is bundled in the app. It makes no network requests.
• No ads, no in-app purchases, no analytics, no third-party SDKs, no links out of the app.
• No personal data is collected. The only thing saved is the star count, on the device.
• The privacy policy is on the start screen ("Privacy Policy" under the Play button). It opens in a panel inside the app; it is not a link, and its text cannot be selected, so there is no way from it to Safari or a share sheet.
• The game is drawn with HTML5 canvas inside a WKWebView that loads only local files from the app bundle through a custom URL scheme; navigation to any other URL is blocked.
• Sound credits and licences: Settings app > Sunny Barn Farm > Credits and licences.
• The app is landscape only. Sound follows the device's silent switch, so please switch the ringer on.

To try it: tap "Let's Play!", tap any animal, tap the big red barn, use the sun/moon button for night, and the game-controller button for the mini-games.
```

## Sending it for review without TestFlight

TestFlight is optional. One upload serves both: `ios/release.sh` (or Xcode's Archive > Distribute App)
puts the build in App Store Connect. When it has finished processing, open the app's **Distribution**
tab, version 1.0, press **Add Build**, choose the build, fill in the fields above and press
**Add for Review**, then **Submit for Review**.

Before that, App Store Connect also asks for things only the account holder can give:
the **App Review contact** (your name, phone number and email), the price and the countries, and, to
sell in the European Union, your **trader status** under the Digital Services Act (Business section).

## TestFlight (optional)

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
