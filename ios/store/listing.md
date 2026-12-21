# App Store Connect: what to enter

Everything below is ready to paste into App Store Connect. Lines marked **You decide** are choices only
the account holder can make.

## App information

| Field | Value |
| --- | --- |
| Name (30 max) | `Sunny Barn Farm` |
| Subtitle (30 max) | `Animal sounds & little games` |
| Bundle ID | `com.hamzav.sunnybarnfarm` (change it in `ios/tools/make-project.rb` if you want another, before the first upload) |
| SKU | `sunnybarnfarm-ios` |
| Primary language | English (U.S.) |
| Primary category | Games, with subcategories Family and Educational. Or Education. **You decide** |
| Kids Category | **Recommended: tick "Made for Kids" and choose "5 and under".** The game's own start screen says "Ages 1–5", and Apple's rule 5.1.4 says an app that is *not* in the Kids Category may not use words or pictures in its name, subtitle, icon, screenshots or description that show it is mainly for children; this listing does. Once ticked it can never be unticked for this app. The game meets the Kids rules: no adverts, no purchases, no links out of the app, no data collected, and the privacy policy opens inside the app. |
| Content rights | "Yes, it contains third-party content and I have the rights": the sound recordings are CC0 and CC BY, credited in the app (Settings > Sunny Barn Farm > Credits and licences). |
| Copyright | `2026 AI Applications and Solutions` |
| Price | **You decide** |

## Version 1.0

**Promotional text (170 max)**

```
Tap a cow and she moos right back! Meet twelve farm friends, play nine gentle games and count the sleepy animals in the big red barn.
```

**Description (4000 max)**

```
A sunny little farm where every animal answers back.

Tap the cow and she moos. Tap the pig and he oinks. Tap again and your farm friend does a trick. Sunny Barn Farm is a calm, cheerful first game for little ones, with a warm narrator who says every name and explains every game out loud.

WHAT LITTLE ONES LEARN
• Animal names and the sounds they make
• Counting, with the narrator counting along
• Shapes and matching
• Listening and remembering
• Tapping and dragging with small fingers

12 FARM FRIENDS
Cows, horses, pigs, sheep, a goat, chickens, a rooster, ducks, a dog, cats, a frog and a sleepy owl. Each one has its own real recorded call, and a warm narrator says its name.

9 LITTLE GAMES
• Tractor Ride: drive the tractor, scoop up the hay and bring it home to the barn
• Runaway Piglets: catch the cheeky piglets before they get away
• Muddy Pig Bath: scrub the muddiest pig on the farm until he shines
• Veggie Patch: match each vegetable to its shape
• Hide & Seek: who is peeking out from behind the tree?
• Star Animals: join the stars and watch an animal appear in the night sky
• Farm Band: make music with the animals, then copy the rooster's tune
• Listen!: who made that sound?
• Egg Hunt: find the eggs hiding around the farm

DAY AND NIGHT
Tap the moon and the sun goes down. The animals wander into the big red barn to sleep. Tap each one to count along with the narrator, then try the "How many?" quiz.

GOLD STARS TO COLLECT
Finish a game and win a shiny gold star. Stars are saved for next time, and a big win sets off fireworks.

MADE FOR LITTLE HANDS
• Tap or drag, nothing else to learn
• A friendly narrator explains every game out loud
• A wrong guess gets a kind "let's count together"
• Big buttons and big animals

Turn the sound on and come and say hello!
```

**Optional extra paragraph for parents.** Every line is true of the app as it is today, and it is what
parents look for first. Paste it above the last line of the description only if you mean to keep the app
this way: if adverts or purchases are ever added, it has to come out in the same update.

```
FOR GROWN-UPS
• No adverts and no in-app purchases
• No sign-up, and nothing is collected about your child
• Everything is inside the app, so it plays without an internet connection
```

**Keywords (100 max, comma separated)**

```
toddler,preschool,kids,baby,learning,counting,shapes,cow,pig,tractor,puzzle,music,educational,horse
```

Customers never see the keywords. They leave out every word already in the name and subtitle (sunny, barn,
farm, animal, sounds, little, games), because Apple searches those anyway and repeating them wastes space.

**What's New**

App Store Connect does not ask for this on a first version. For the first update:

```
Thank you for playing Sunny Barn Farm! This update makes the farm run more smoothly.
```

**Why this text passes review**

| Apple's rule | How the text keeps to it |
| --- | --- |
| 2.3.1, 2.3.3: describe only what the app really does | Every animal, game and feature named is in the build |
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
• No adverts, no in-app purchases, no analytics, no third-party SDKs, no links out of the app.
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
