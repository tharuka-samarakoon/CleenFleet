# CleenFleet browser test • C-04

මේ test එකට local demo data පමණක් භාවිත කරන්න. Report එකක් හෝ shift එකක් save කළොත් ඒක local database එකේ ඉතිරි වෙනවා. කලින් දත්ත තියෙනවා නම් reset කරන්න එපා.

## 1. Demo එක අරඹන්න

Node.js 22 හෝ ඉහළ version එකක් ඕන. මේ laptop එකේ dependencies සහ build දැනට තියෙනවා.

```bash
cd ~/project/cleenfeet/CleenFleet
npm run demo
```

Terminal එක විවෘතව තබන්න. Fresh clone එකක මුලින් `npm ci` කරන්න. Code වෙනස් කළ පසු `npm run demo -- --build` භාවිත කරන්න. Demo එක දැනටමත් run වෙනවා නම් දෙවැනි වතාවට start කරන්න එපා.

`supabase/local/.data/demo.json` file එකේ **password** අගය විතරක් logins තුනටම භාවිත කරන්න. File එක, secret එක හෝ password එක screen recording එකට ගන්න එපා.

| Tab | Login | මුලින් පෙනිය යුතු දේ |
| --- | --- | --- |
| [Resident](http://localhost:8081) | resident@demo.lk | C-04, Flower Road, stop 6 |
| [Driver](http://localhost:8082) | DR-204 | Kasun Perera, C-04, GT-104 |
| [Council](http://localhost:3000) | admin@demo.lk | Fleet overview සහ complaints |

මේවා මුල් demo assignments. වෙනස් නම් Council එකෙන් අද assignment එක බලන්න. Driver සහ Resident එකම route එකේ සිටිය යුතුයි. කලින් shift එකක් active නම් ඒකෙන් ඉදිරියට යන්න.

## 2. එකම journey එක tabs තුනෙන් බලන්න

- [ ] **Resident** • Home එකේ අද waste type සහ pickup window ලියාගන්න. Schedule එකේ අද දවසත් සසඳන්න. Track screen එක open කරන්න.
- [ ] **Driver** • Log In → Use employee ID and password. වැරදි password එකක් දුන්නාම camera එකට යන්න බැරි බව බලන්න. හරි password එකෙන් check-in කරන්න. Camera එක වැඩ නැත්නම් “Camera isn't working” තෝරන්න. අනුමැතිය ලැබෙන තුරු shift එක පටන් ගන්න බැරි විය යුතුයි.
- [ ] **Council** • Driver verification → DR-204 → Approve driver. Driver app එකේ Open driver dashboard → Start shift. Crew සහ truck check එක සම්පූර්ණ කරන්න. Location step එකේ Demo GPS ON → Allow GPS & start shift → Go live & begin route. Profile → Try a scenario තුළත් Demo GPS තියෙනවා.
- [ ] **Live tracking** • Driver tab එක visible තබා Resident සහ Council වෙනම windows වලින් බලන්න. C-04 live වෙලා GT-104 position එක සහ ETA refresh නොකර වෙනස් විය යුතුයි. Map tiles නොපෙනේ නම් status සහ location time වෙනස් වෙනවද වෙනම බලන්න.
- [ ] **Stops** • Demo GPS එක ඊළඟ stop එක වෙත තත්පර 3කට වරක් ගමන් කරනවා. එතැන නැවතුණාම Driver → Mark this stop හරහා collected ලෙස සටහන් කරන්න. Stop 1–5 පිළිවෙළින් කරගෙන යන්න. Progress වැඩි වෙලා ඊළඟ stop එක වෙනස් විය යුතුයි. Flower Road ළඟදී 500 m සීමාව ඇතුළට ආ විට Resident alert එක එක වරක් පමණක් එනවද බලන්න.
- [ ] **Delay** • Driver එකෙන් විනාඩි 15ක delay එකක් යවා Resident සහ Council දෙකේම update එක බලන්න. පරණ ETA එකම පෙන්වනවා නම් වේලාවන් ලියාගන්න.
- [ ] **Report** • Resident → Report → Missed collection. Demo photo එකක් සහ location එක තහවුරු කර submit කරන්න. RPT අංකය ලියාගන්න. My Reports එකෙන් එම අංකයම බලන්න. Missed option එක තවම නැත්නම් pickup පසු නැවත බලන්න.
- [ ] **Council** • Complaints තුළ එම අංකය සොයන්න. Photo සහ address බලලා C-04 වෙත අනාගත වෙලාවක් දී assign කරන්න. Driver පැත්තේ දිනයයි වෙලාවයි පරීක්ෂා කරන්න. නියමිත වෙලාවට කලින් Driver හෝ Council පැත්තෙන් resolve කරන්න බැරි විය යුතුයි. දැන්ම ගන්න නම් active crew එකට Change → Dispatch now → Dispatch follow-up තෝරන්න. අවශ්‍ය proof photo එක එක්කර resolve කරන්න. Resident පැත්තේ status සහ notification තහවුරු කරන්න. “Not fixed” තේරුවොත් ticket එක නැවත open විය යුතුයි. ඉන්පසු Council එකෙන් නැවත resolve කරන්න.
- [ ] **Finish** • ඉතිරි stops, drop-off සහ shift අවසන් කරන්න. Council සහ Resident දෙකේම live movement නතර විය යුතුයි. Reload කර report එක තවමත් තිබෙනවාද බලන්න.

## 3. Visual සහ error checks

Chrome DevTools → Toggle device toolbar භාවිත කරන්න. එක් එක් screen එකේ screenshot එකට test ID එක යොදන්න.

| ID | ක්‍රියාව | Pass වෙන්න ඕන දේ |
| --- | --- | --- |
| V1 | Resident 360×800 සහ 390×844. Home, Track, Report බලන්න | Bottom tabs වලින් buttons වැහෙන්නේ නැහැ. Map එකෙන් back වෙන්න පුළුවන් |
| V2 | Driver 320×568. English, සිංහල, தமிழ் මාරු කර බලන්න | දිග button labels කැපෙන්නේ නැහැ. Scroll කර primary action එකට යන්න පුළුවන් |
| V3 | Council 390×844, 1024×768, 1366×768. Login, Fleet, Complaints බලන්න | Page එක පැත්තට ඇදීමක් නැහැ. Table scroll කළත් Assign button එකට ළඟා වෙන්න පුළුවන් |
| V4 | Driver tab එකේ Network → Offline කර stop එකක් mark කරන්න. නැවත Online කරන්න | Pending state පෙනෙනවා. තත්පර 10–20කට පසු sync වෙලා count එක එක වරක් පමණක් වැඩි වෙනවා |
| V5 | වෙනම private window එකක DR-219 යොදා බලන්න. වෙනම resident ලෙස resident3@demo.lk බලන්න | මුල් seed එකේ DR-219 ට route නැහැ. C-06 resident ට කලින් C-04 private report එක පෙනෙන්නේ නැහැ |
| V6 | Offline report එකක් Keep as Draft කර වෙනත් resident කෙනෙක් ලෙස එම device එකෙන් login වෙන්න | අනෙක් කෙනාට draft එක නොපෙනේ. මුල් ගිණුමට නැවත ආ විට draft එක පෙනේ |
| V7 | අද schedule නැති route එකක Start extra shift තෝරන්න | අනුමැතියත් waste type එකත් අවශ්‍යයි. Resident Home, Track සහ Collection Details වල refresh කළ පසුවත් එම වර්ගයම පෙන්වයි |
| V8 | අද missed pickup එකක් resolve කර, stops ඉතිරිව තිබියදී shift එක අවසන් කර drop-off කරන්න | Driver Map එකේ Shift ended early සහ මුල් resident ගේ Home එකේ Collected today පෙන්වයි |

**දෝෂයක් ආවොත්** test ID, browser, screen size, language, route, වෙලාව, කළ පියවර, බලාපොරොත්තු වූ දේ, ලැබුණු දේ සහ screenshot එක ලියා තබන්න. Refresh කළ පසු පමණක් update වුණා නම් realtime check එක fail ලෙස ලකුණු කරන්න.

**Connection refused** ආවොත් terminal එකේ පළමු error එක බලන්න. Ports 3000, 8081, 8082 සහ 54321 අවශ්‍යයි. `EADDRINUSE` ආවොත් කලින් demo එක run වෙනවද බලන්න. අවසන් වූ පසු demo terminal එකේ Ctrl+C දෙන්න.

## 4. Entry screens 7ක screenshots එකවර ගන්න

මේ laptop එකේ Python Playwright සහ Chromium තිබෙනවා. Demo එක running තියෙද්දී වෙන terminal එකක මේ commands දෙන්න.

```bash
cd ~/project/cleenfeet/CleenFleet
python3 scripts/visual_check.py
```

Terminal එකේ මුලින් පෙන්වන temporary folder එකේ PNG files බලන්න. Script එක fresh browser sessions භාවිත කරනවා. Login වෙන්නේ නැහැ. Page errors හෝ horizontal overflow තිබුණොත් terminal එකේ පෙන්වනවා. Screenshot එකක් ලැබුණත් text clipping, contrast සහ button overlap වෙනම බලන්න. Login පසු screens සඳහා ඉහත manual checks කරන්න.
