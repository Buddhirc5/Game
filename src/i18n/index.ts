import { config } from '../app/config'

export type Lang = 'en' | 'si' | 'ta'
const ny = config.theme === 'newyear'

const en = {
  headline: ny ? 'New Year,\non your table.' : 'Christmas,\non your table.',
  sub: 'Point your phone at a table and watch a tree grow out of a gift box.',
  subDesk: 'A tree that grows out of a gift box. Decorate it, open the gifts and call Santa.',
  start: ny ? 'Bring New Year to my table' : 'Bring Christmas to my table',
  start3d: 'Step inside',
  in3d: 'Continue in 3D',
  privacy: 'We use your camera only to show the tree. Nothing is recorded or uploaded.',
  footer: 'Created by Branch TSM Department',
  scanQr: 'Scan to see it on your own table',
  loading: 'Wrapping your tree',
  scan: 'Move your phone slowly over the table',
  scanTip: 'Try a table with a pattern, or add more light.',
  place: 'Tap to place your tree',
  skip: 'Skip',
  greeting: ny ? 'Happy New Year 2027 from Pan Asia Bank' : 'Merry Christmas from Pan Asia Bank',
  greetingShort: ny ? 'Happy New Year 2027' : 'Merry Christmas',
  decorate: 'Decorate', lights: 'Lights', photo: 'Photo', magic: 'Magic', more: 'More',
  red: 'Red ball', gold: 'Gold ball', bell: 'Bell', cane: 'Candy cane', flake: 'Snowflake', angel: 'Angel', ginger: 'Gingerbread man', lantern: 'Star lantern',
  decorAll: 'Decorate for me', undo: 'Undo', dragTip: 'Drag one onto the tree, or tap to hang it',
  classic: 'Classic', snowy: 'Snowy', goldTree: 'Gold', treeStyle: 'Tree',
  warm: 'Warm', multi: 'Colour', twinkle: 'Twinkle', chase: 'Chase',
  santa: 'Call Santa', gift: 'Open a gift', cinema: 'Snow globe', tuktuk: 'Tuk-tuk Santa', shake: 'Shake', candles: 'Candles', train: 'Train horn', village: 'Village', snowman: 'Snowman', game: 'Catch the gifts', fireworks: 'Fireworks',
  snow: 'Snow', off: 'Off', light: 'Light', heavy: 'Heavy',
  again: 'Place again', bigger: 'Bigger', smaller: 'Smaller', left: 'Turn left', right: 'Turn right', view: 'Size and angle',
  mute: 'Mute', unmute: 'Turn sound on', language: 'Language', credits: 'Credits', close: 'Close', home: 'Start again', restart: 'Replay the opening',
  save: 'Save', share: 'Share', retake: 'Retake', clip: 'Record a video', stop: 'Stop recording', photoReady: 'Your photo is ready', clipReady: 'Your video is ready',
  saved: 'Saved to your downloads', shareText: ny ? 'Happy New Year! See mine and make your own:' : 'Merry Christmas! See my tree and grow your own:',
  hint1: 'Tap the tree to change its lights', hint2: 'Tap a gift to open it', hint3: 'Everyone on the table does something. Try them.',
  noCam: 'Your camera is off, so we set the tree up in our room instead.',
  noAr: 'AR is not available on this phone, so we set the tree up in our room instead.',
  inappTitle: 'Open this in your browser', inappBody: 'This app cannot use the camera here. Copy the link and open it in Safari or Chrome, or carry on in 3D.',
  copy: 'Copy link', copied: 'Link copied',
  gameHow: 'Move the sack to catch the gifts. Gold ones count three.', score: 'Score', best: 'Best', playAgain: 'Play again', done: 'Done', timeLeft: 'seconds left', wellDone: 'Well caught!',
  soundOn: 'Sound', countdown: 'until 2027 in Colombo', days: 'days',
  steps: 'Three quick steps', allowStart: 'Allow and start', allow: 'Allow', music: 'Background song', low: 'Low', high: 'High',
  askMotion: 'Motion', askCamera: 'Camera',
  ios1: 'Allow motion', ios1b: 'So the tree stays still when you move', ios2: 'Allow the camera', ios2b: 'So you can see your own table', ios3: 'Point at a table and tap', ios3b: 'Your tree grows right there',
  and1: 'Allow the camera', and1b: 'Choose “While visiting the site”', and2: 'Move over your table', and2b: 'Slowly, until the snowflake ring appears', and3: 'Tap to place your tree', and3b: 'It grows right there',
  blocked: 'The camera is blocked', tryAgain: 'Try again',
  iosFix1: 'Tap the page button beside the address', iosFix2: 'Open Website Settings and set Camera to Allow', iosFix3: 'Come back, tap Try again and allow motion too',
  andFix1: 'Tap the icon on the left of the address', andFix2: 'Open Permissions and turn Camera on', andFix3: 'Come back and tap Try again',
  shoot: 'Photo or video', snap: 'Take a photo', timer: 'Timer', frame: 'Photo style', framed: ny ? 'Greeting card' : 'Christmas card', full: 'Full picture',
  clipOn: 'Recording. Tap things to make them move!', clipFail: 'This phone could not record the video. Its own screen recorder will work.',
}
export type Key = keyof typeof en

// NEEDS NATIVE REVIEW: every Sinhala string below.
const si: Partial<Record<Key, string>> = {
  headline: ny ? 'අලුත් අවුරුද්ද,\nඔබේ මේසය මත.' : 'නත්තල,\nඔබේ මේසය මත.',
  sub: 'දුරකථනය මේසයකට යොමු කරන්න. තෑගි පෙට්ටියකින් නත්තල් ගසක් වැඩෙනු බලන්න.',
  subDesk: 'තෑගි පෙට්ටියකින් වැඩෙන නත්තල් ගසක්. එය සරසන්න, තෑගි විවෘත කරන්න, සැන්ටා කැඳවන්න.',
  start: ny ? 'අලුත් අවුරුද්ද මගේ මේසයට' : 'නත්තල මගේ මේසයට ගෙනෙන්න', start3d: 'ඇතුළු වන්න', in3d: '3D ලෙස ඉදිරියට',
  privacy: 'කැමරාව භාවිත කරන්නේ ගස පෙන්වීමට පමණයි. කිසිවක් පටිගත කරන්නේ හෝ යවන්නේ නැත.',
  footer: 'නිර්මාණය: Branch TSM Department', scanQr: 'ඔබේ මේසය මත බැලීමට ස්කෑන් කරන්න',
  loading: 'ඔබේ ගස සූදානම් කරමින්', scan: 'දුරකථනය මේසය දෙසට සෙමින් චලනය කරන්න', scanTip: 'රටාවක් ඇති මේසයක් හෝ වැඩි ආලෝකයක් උත්සාහ කරන්න.', place: 'ගස තැබීමට තට්ටු කරන්න', skip: 'මඟ හරින්න',
  greeting: ny ? 'සුබ නව වසරක් වේවා!' : 'සුබ නත්තලක් වේවා!', greetingShort: ny ? 'සුබ නව වසරක් වේවා!' : 'සුබ නත්තලක් වේවා!',
  decorate: 'සරසන්න', lights: 'විදුලි', photo: 'ඡායාරූපය', magic: 'මැජික්', more: 'තවත්',
  red: 'රතු බෝලය', gold: 'රන් බෝලය', bell: 'සීනුව', cane: 'කැන්ඩි කේන්', flake: 'හිම පියල්ල', angel: 'සුරදූතයා', ginger: 'ඉඟුරු බිස්කට්', lantern: 'තරු කූඩුව',
  decorAll: 'මා වෙනුවෙන් සරසන්න', undo: 'අහෝසි', dragTip: 'ගස මතට ඇද දමන්න, නැතිනම් තට්ටු කරන්න',
  classic: 'සම්ප්‍රදායික', snowy: 'හිම', goldTree: 'රන්', treeStyle: 'ගස', warm: 'උණුසුම්', multi: 'වර්ණ', twinkle: 'දිලිසෙන', chase: 'දුවන',
  santa: 'සැන්ටා කැඳවන්න', gift: 'තෑග්ගක් අරින්න', cinema: 'හිම ගෝලය', tuktuk: 'ටුක්ටුක් සැන්ටා', shake: 'සොලවන්න', candles: 'ඉටිපන්දම්', train: 'දුම්රිය නළාව', village: 'ගම්මානය', snowman: 'හිම මිනිසා', game: 'තෑගි අල්ලන්න', fireworks: 'ගිනිකෙළි',
  snow: 'හිම', off: 'නැත', light: 'මඳක්', heavy: 'තද', again: 'නැවත තබන්න', bigger: 'විශාල', smaller: 'කුඩා', left: 'වමට', right: 'දකුණට', view: 'ප්‍රමාණය සහ කෝණය',
  mute: 'නිහඬ', unmute: 'හඬ සක්‍රිය කරන්න', language: 'භාෂාව', credits: 'ස්තුතිය', close: 'වසන්න', home: 'මුල සිට', restart: 'ආරම්භය නැවත බලන්න',
  save: 'සුරකින්න', share: 'බෙදාගන්න', retake: 'නැවත ගන්න', clip: 'වීඩියෝවක් ගන්න', stop: 'නවත්වන්න', photoReady: 'ඔබේ ඡායාරූපය සූදානම්', clipReady: 'ඔබේ වීඩියෝව සූදානම්', saved: 'සුරකින ලදී',
  hint1: 'විදුලි වෙනස් කිරීමට ගස තට්ටු කරන්න', hint2: 'තෑග්ගක් තට්ටු කර අරින්න', hint3: 'මේසය මත සියල්ල තට්ටු කර බලන්න.',
  noCam: 'කැමරාව අක්‍රියයි. ඒ නිසා ගස අපේ කාමරයේ තැබුවා.', noAr: 'මෙම දුරකථනයේ AR නැත. ඒ නිසා ගස අපේ කාමරයේ තැබුවා.',
  inappTitle: 'බ්‍රව්සරයෙන් අරින්න', inappBody: 'මෙහි කැමරාව භාවිත කළ නොහැක. සබැඳිය පිටපත් කර Safari හෝ Chrome හි අරින්න, නැතිනම් 3D ලෙස ඉදිරියට යන්න.', copy: 'සබැඳිය පිටපත් කරන්න', copied: 'පිටපත් විය',
  gameHow: 'තෑගි ඇල්ලීමට මල්ල චලනය කරන්න. රන් තෑග්ගට ලකුණු තුනයි.', score: 'ලකුණු', best: 'හොඳම', playAgain: 'නැවත', done: 'අවසන්', wellDone: 'නියමයි!', soundOn: 'හඬ',
  steps: 'පියවර තුනයි', allowStart: 'අවසර දී අරඹන්න', allow: 'Allow', music: 'පසුබිම් ගීතය', low: 'අඩු', high: 'වැඩි',
  askMotion: 'චලනය', askCamera: 'කැමරාව',
  ios1: 'චලනයට අවසර දෙන්න', ios1b: 'ඔබ ගමන් කරන විට ගස නොසෙල්වී තිබීමට', ios2: 'කැමරාවට අවසර දෙන්න', ios2b: 'ඔබේ මේසය පෙනීමට', ios3: 'මේසයකට යොමු කර තට්ටු කරන්න', ios3b: 'ගස එතැනම වැඩේ',
  and1: 'කැමරාවට අවසර දෙන්න', and1b: '“While visiting the site” තෝරන්න', and2: 'මේසය මතින් ගෙන යන්න', and2b: 'හිම වළල්ල පෙනෙන තුරු සෙමින්', and3: 'ගස තැබීමට තට්ටු කරන්න', and3b: 'ගස එතැනම වැඩේ',
  blocked: 'කැමරාව අවහිර කර ඇත', tryAgain: 'නැවත උත්සාහ කරන්න',
  iosFix1: 'ලිපිනය අසල ඇති පිටු බොත්තම තට්ටු කරන්න', iosFix2: 'Website Settings අරින්න, Camera සඳහා Allow තෝරන්න', iosFix3: 'ආපසු පැමිණ නැවත උත්සාහ කරන්න, චලනයටද අවසර දෙන්න',
  andFix1: 'ලිපිනයේ වම් පස ඇති අයිකනය තට්ටු කරන්න', andFix2: 'Permissions අරින්න, Camera සක්‍රිය කරන්න', andFix3: 'ආපසු පැමිණ නැවත උත්සාහ කරන්න',
  shoot: 'ඡායාරූපය හෝ වීඩියෝව', snap: 'ඡායාරූපයක් ගන්න', timer: 'කාල ගණකය', frame: 'ඡායාරූප විලාසය', framed: 'සුබපැතුම් පත', full: 'සම්පූර්ණ රූපය',
  clipOn: 'පටිගත වෙමින්. දේවල් තට්ටු කර බලන්න!', clipFail: 'මෙම දුරකථනයට වීඩියෝව පටිගත කළ නොහැකි විය. දුරකථනයේ තිර පටිගත කිරීම භාවිත කරන්න.',
}

// NEEDS NATIVE REVIEW: every Tamil string below.
const ta: Partial<Record<Key, string>> = {
  headline: ny ? 'புத்தாண்டு,\nஉங்கள் மேசையில்.' : 'கிறிஸ்துமஸ்,\nஉங்கள் மேசையில்.',
  sub: 'உங்கள் தொலைபேசியை மேசையை நோக்கிப் பிடியுங்கள். பரிசுப் பெட்டியிலிருந்து ஒரு மரம் வளர்வதைப் பாருங்கள்.',
  subDesk: 'பரிசுப் பெட்டியிலிருந்து வளரும் மரம். அதை அலங்கரியுங்கள், பரிசுகளைத் திறவுங்கள், சாண்டாவை அழையுங்கள்.',
  start: ny ? 'புத்தாண்டை என் மேசைக்கு' : 'கிறிஸ்துமஸை என் மேசைக்கு', start3d: 'உள்ளே வாருங்கள்', in3d: '3D இல் தொடரவும்',
  privacy: 'மரத்தைக் காட்ட மட்டுமே கேமரா பயன்படுகிறது. எதுவும் பதிவு செய்யப்படாது, அனுப்பப்படாது.',
  footer: 'உருவாக்கம்: Branch TSM Department', scanQr: 'உங்கள் மேசையில் காண ஸ்கேன் செய்யுங்கள்',
  loading: 'உங்கள் மரம் தயாராகிறது', scan: 'தொலைபேசியை மேசைமேல் மெதுவாக நகர்த்துங்கள்', scanTip: 'வடிவமுள்ள மேசை அல்லது அதிக வெளிச்சத்தை முயலுங்கள்.', place: 'மரத்தை வைக்கத் தட்டவும்', skip: 'தவிர்',
  greeting: ny ? 'இனிய புத்தாண்டு நல்வாழ்த்துக்கள்!' : 'இனிய கிறிஸ்துமஸ் நல்வாழ்த்துக்கள்!', greetingShort: ny ? 'இனிய புத்தாண்டு நல்வாழ்த்துக்கள்!' : 'இனிய கிறிஸ்துமஸ் நல்வாழ்த்துக்கள்!',
  decorate: 'அலங்கரி', lights: 'விளக்குகள்', photo: 'புகைப்படம்', magic: 'மாயம்', more: 'மேலும்',
  red: 'சிவப்புப் பந்து', gold: 'தங்கப் பந்து', bell: 'மணி', cane: 'மிட்டாய்', flake: 'பனித்துளி', angel: 'தேவதை', ginger: 'இஞ்சி பிஸ்கட்', lantern: 'நட்சத்திர விளக்கு',
  decorAll: 'எனக்காக அலங்கரி', undo: 'செயல்தவிர்', dragTip: 'மரத்தின் மேல் இழுக்கவும் அல்லது தட்டவும்',
  classic: 'பாரம்பரியம்', snowy: 'பனி', goldTree: 'தங்கம்', treeStyle: 'மரம்', warm: 'இதமான', multi: 'வண்ணம்', twinkle: 'மின்னும்', chase: 'ஓடும்',
  santa: 'சாண்டாவை அழை', gift: 'பரிசைத் திற', cinema: 'பனி உருண்டை', tuktuk: 'டுக்டுக் சாண்டா', shake: 'குலுக்கு', candles: 'மெழுகுவர்த்தி', train: 'ரயில் ஒலி', village: 'கிராமம்', snowman: 'பனிமனிதன்', game: 'பரிசுகளைப் பிடி', fireworks: 'வாணவேடிக்கை',
  snow: 'பனி', off: 'இல்லை', light: 'லேசான', heavy: 'அதிக', again: 'மீண்டும் வை', bigger: 'பெரிதாக்கு', smaller: 'சிறிதாக்கு', left: 'இடது', right: 'வலது', view: 'அளவும் கோணமும்',
  mute: 'ஒலியை நிறுத்து', unmute: 'ஒலியை இயக்கு', language: 'மொழி', credits: 'நன்றிகள்', close: 'மூடு', home: 'மீண்டும் தொடங்கு', restart: 'தொடக்கத்தை மீண்டும் காண்',
  save: 'சேமி', share: 'பகிர்', retake: 'மீண்டும் எடு', clip: 'காணொளி எடு', stop: 'நிறுத்து', photoReady: 'உங்கள் படம் தயார்', clipReady: 'உங்கள் காணொளி தயார்', saved: 'சேமிக்கப்பட்டது',
  hint1: 'விளக்குகளை மாற்ற மரத்தைத் தட்டவும்', hint2: 'பரிசைத் தட்டித் திறக்கவும்', hint3: 'மேசையில் உள்ள அனைத்தையும் தட்டிப் பாருங்கள்.',
  noCam: 'கேமரா இயங்கவில்லை. எனவே மரத்தை எங்கள் அறையில் வைத்தோம்.', noAr: 'இந்தத் தொலைபேசியில் AR இல்லை. எனவே மரத்தை எங்கள் அறையில் வைத்தோம்.',
  inappTitle: 'உலாவியில் திறக்கவும்', inappBody: 'இங்கே கேமராவைப் பயன்படுத்த முடியாது. இணைப்பை நகலெடுத்து Safari அல்லது Chrome இல் திறக்கவும், அல்லது 3D இல் தொடரவும்.', copy: 'இணைப்பை நகலெடு', copied: 'நகலெடுக்கப்பட்டது',
  gameHow: 'பரிசுகளைப் பிடிக்கப் பையை நகர்த்துங்கள். தங்கப் பரிசுக்கு மூன்று புள்ளிகள்.', score: 'புள்ளிகள்', best: 'சிறந்தது', playAgain: 'மீண்டும்', done: 'முடிந்தது', wellDone: 'அருமை!', soundOn: 'ஒலி',
  steps: 'மூன்று எளிய படிகள்', allowStart: 'அனுமதித்துத் தொடங்கு', allow: 'Allow', music: 'பின்னணிப் பாடல்', low: 'குறைவு', high: 'அதிகம்',
  askMotion: 'அசைவு', askCamera: 'கேமரா',
  ios1: 'அசைவை அனுமதிக்கவும்', ios1b: 'நீங்கள் நகரும்போது மரம் அசையாமல் இருக்க', ios2: 'கேமராவை அனுமதிக்கவும்', ios2b: 'உங்கள் மேசையைக் காண', ios3: 'மேசையை நோக்கித் தட்டவும்', ios3b: 'மரம் அங்கேயே வளரும்',
  and1: 'கேமராவை அனுமதிக்கவும்', and1b: '“While visiting the site” ஐத் தேர்ந்தெடுக்கவும்', and2: 'மேசைமேல் நகர்த்தவும்', and2b: 'பனி வளையம் தோன்றும் வரை மெதுவாக', and3: 'மரத்தை வைக்கத் தட்டவும்', and3b: 'அது அங்கேயே வளரும்',
  blocked: 'கேமரா தடுக்கப்பட்டுள்ளது', tryAgain: 'மீண்டும் முயலவும்',
  iosFix1: 'முகவரிக்கு அருகிலுள்ள பக்கப் பொத்தானைத் தட்டவும்', iosFix2: 'Website Settings திறந்து Camera க்கு Allow தேர்ந்தெடுக்கவும்', iosFix3: 'திரும்பி வந்து மீண்டும் முயலவும், அசைவையும் அனுமதிக்கவும்',
  andFix1: 'முகவரியின் இடப்பக்க ஐகானைத் தட்டவும்', andFix2: 'Permissions திறந்து Camera ஐ இயக்கவும்', andFix3: 'திரும்பி வந்து மீண்டும் முயலவும்',
  shoot: 'படம் அல்லது காணொளி', snap: 'படம் எடு', timer: 'நேரக்கணிப்பு', frame: 'பட வடிவம்', framed: 'வாழ்த்து அட்டை', full: 'முழுப் படம்',
  clipOn: 'பதிவாகிறது. பொருட்களைத் தட்டிப் பாருங்கள்!', clipFail: 'இந்தத் தொலைபேசியால் காணொளியைப் பதிவு செய்ய முடியவில்லை. அதன் திரைப் பதிவைப் பயன்படுத்தவும்.',
}
export const GREETINGS = ny
  ? { en: 'Happy New Year 2027', si: 'සුබ නව වසරක් වේවා!', ta: 'இனிய புத்தாண்டு நல்வாழ்த்துக்கள்!' }
  : { en: 'Merry Christmas', si: 'සුබ නත්තලක් වේවා!', ta: 'இனிய கிறிஸ்துமஸ் நல்வாழ்த்துக்கள்!' }

const all = { en, si, ta }
const KEY = 'cotyt.lang.v1'
let lang: Lang = (() => { try { const l = localStorage.getItem(KEY); if (l === 'si' || l === 'ta') return l } catch { /* private mode */ } return 'en' })()
export const getLang = () => lang
export const t = (k: Key): string => all[lang][k] ?? en[k]

/** Fills every [data-t] and [data-l] (aria-label) in the page. */
export function applyLang(l: Lang = lang) {
  lang = l
  try { localStorage.setItem(KEY, l) } catch { /* private mode */ }
  document.documentElement.lang = l
  document.querySelectorAll<HTMLElement>('[data-t]').forEach(e => { e.textContent = t(e.dataset.t as Key) })
  document.querySelectorAll<HTMLElement>('[data-l]').forEach(e => { e.setAttribute('aria-label', t(e.dataset.l as Key)); e.title = '' })
  document.querySelectorAll<HTMLElement>('[data-lang]').forEach(e => e.setAttribute('aria-pressed', String(e.dataset.lang === l)))
}
