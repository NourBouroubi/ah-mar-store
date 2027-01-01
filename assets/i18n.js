// Three languages: Arabic (default, RTL), French and English (LTR).
// Arabic unless the visitor asks otherwise: ?lang= in the link, or the
// language they picked last in the menu. The browser's language is ignored.

export const LANGS = { ar: "العربية", fr: "Français", en: "English" };
const KEY = "ahmar_lang";

function pick() {
  const fromUrl = new URLSearchParams(location.search).get("lang");
  if (fromUrl && LANGS[fromUrl]) return fromUrl;
  try {
    const saved = localStorage.getItem(KEY);
    if (saved && LANGS[saved]) return saved;
  } catch {}
  return "ar";
}

export const lang = pick();
document.documentElement.lang = lang;
document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";

export function setLang(code) {
  try { localStorage.setItem(KEY, code); } catch {}
  const url = new URL(location.href);
  url.searchParams.delete("lang");
  location.replace(url.toString());
}

const D = {
  // ---- layout ----
  quiz: { ar: "المسابقة", fr: "Quiz", en: "Quiz" },
  quizPoints: { ar: "نقاطي في المسابقة", fr: "Mes points du quiz", en: "My quiz points" },
  store: { ar: "المتجر", fr: "Boutique", en: "Store" },
  signIn: { ar: "تسجيل الدخول", fr: "Se connecter", en: "Sign in" },
  myAccount: { ar: "حسابي", fr: "Mon compte", en: "My account" },
  footerLine: { ar: "اقرأ كتبك في تطبيق أحمر على Android وiPhone وiPad.", fr: "Lisez vos livres dans l'application Ahmar sur Android, iPhone et iPad.", en: "Read your books in the Ahmar app on Android, iPhone and iPad." },
  terms: { ar: "الشروط", fr: "Conditions", en: "Terms" },
  privacy: { ar: "الخصوصية", fr: "Confidentialité", en: "Privacy" },
  refund: { ar: "الاسترجاع", fr: "Remboursement", en: "Refunds" },
  contact: { ar: "تواصل معنا", fr: "Contact", en: "Contact" },
  payMethods: { ar: "وسائل الدفع", fr: "Moyens de paiement", en: "Payment methods" },
  edahabia: { ar: "الذهبية", fr: "Edahabia", en: "Edahabia" },

  // ---- home ----
  metaTitle: { ar: "متجر أحمر — كتب إلكترونية تقرؤها في تطبيق أحمر", fr: "Boutique Ahmar — des ebooks à lire dans l'application Ahmar", en: "Ahmar Store — ebooks you read in the Ahmar app" },
  heroA: { ar: "كتب عربية جديدة،", fr: "De nouveaux livres arabes,", en: "New Arabic books," },
  heroB: { ar: "تقرؤها في تطبيق أحمر على كل أجهزتك.", fr: "à lire dans l'application Ahmar, sur tous vos appareils.", en: "to read in the Ahmar app on all your devices." },
  heroP: { ar: "ادفع بالبطاقة الذهبية أو CIB، ويصل الكتاب إلى مكتبتك في التطبيق خلال ثوانٍ.", fr: "Payez par carte Edahabia ou CIB : le livre arrive dans votre bibliothèque en quelques secondes.", en: "Pay with an Edahabia or CIB card and the book lands in your in-app library within seconds." },
  step1: { ar: "سجّل دخولك بحساب التطبيق نفسه", fr: "Connectez-vous avec votre compte de l'application", en: "Sign in with your app account" },
  step2: { ar: "اختر كتابك وادفع", fr: "Choisissez et payez", en: "Pick a book and pay" },
  step3: { ar: "افتح التطبيق واقرأ", fr: "Ouvrez l'application et lisez", en: "Open the app and read" },
  iosTitle: { ar: "تستعمل iPhone أو iPad؟", fr: "Vous êtes sur iPhone ou iPad ?", en: "On iPhone or iPad?" },
  iosBody: { ar: "اشترِ الكتاب من هنا، وافتحه من مكتبتك في هذا الموقع واقرأه مباشرة، دون أي تطبيق.", fr: "Achetez le livre ici, ouvrez-le depuis votre bibliothèque sur ce site et lisez-le directement, sans application.", en: "Buy the book here, open it from your library on this site and read it straight away, no app needed." },
  paperTitle: { ar: "يّاش على الورق", fr: "Yash en papier", en: "Yash in print" },
  paperBody: { ar: "الجزء الثاني والثالث بنسخة ورقية وإهداء باسمك، توصيل EMS لكل الولايات.", fr: "Tomes 2 et 3 en papier, dédicacés à votre nom, livrés par EMS partout en Algérie.", en: "Parts two and three in print, dedicated to you, delivered by EMS across Algeria." },
  paperCta: { ar: "اطلب نسختك", fr: "Commander", en: "Order" },
  search: { ar: "ابحث عن كتاب أو كاتب", fr: "Rechercher un livre ou un auteur", en: "Search books or authors" },
  categories: { ar: "التصنيفات", fr: "Catégories", en: "Categories" },
  all: { ar: "الكل", fr: "Tous", en: "All" },
  inLibrary: { ar: "في مكتبتك", fr: "Dans votre bibliothèque", en: "In your library" },
  noMatch: { ar: "لا توجد كتب مطابقة.", fr: "Aucun livre ne correspond.", en: "No matching books." },
  loadFail: { ar: "تعذّر تحميل الكتب. تحقّق من اتصالك ثم أعد تحميل الصفحة.", fr: "Impossible de charger les livres. Vérifiez votre connexion puis rechargez.", en: "Couldn't load the books. Check your connection and reload." },

  // ---- book ----
  notFound: { ar: "الكتاب غير موجود", fr: "Livre introuvable", en: "Book not found" },
  notFoundP: { ar: "ربما أُزيل من المتجر أو أن الرابط غير صحيح.", fr: "Il a peut-être été retiré ou le lien est incorrect.", en: "It may have been removed, or the link is wrong." },
  browse: { ar: "تصفّح الكتب", fr: "Parcourir les livres", en: "Browse books" },
  pages: { ar: "صفحة", fr: "pages", en: "pages" },
  ebook: { ar: "كتاب إلكتروني", fr: "Livre numérique", en: "Ebook" },
  about: { ar: "عن الكتاب", fr: "À propos du livre", en: "About this book" },
  owned: { ar: "هذا الكتاب في مكتبتك", fr: "Ce livre est dans votre bibliothèque", en: "This book is in your library" },
  readInApp: { ar: "اقرأه في تطبيق أحمر", fr: "Lire dans l'application Ahmar", en: "Read in the Ahmar app" },
  readOnlyApp: { ar: "القراءة متاحة في التطبيق فقط، بالحساب نفسه.", fr: "La lecture se fait uniquement dans l'application, avec le même compte.", en: "Reading happens only in the app, with the same account." },
  free: { ar: "مجاني", fr: "Gratuit", en: "Free" },
  noteFree: { ar: "يُضاف إلى مكتبتك مجاناً ويبقى فيها. يُقرأ في تطبيق أحمر.", fr: "Ajouté gratuitement à votre bibliothèque, pour toujours. Se lit dans l'application Ahmar.", en: "Added to your library for free, for good. Read it in the Ahmar app." },
  notePaid: { ar: "دفعة واحدة، والكتاب لك إلى الأبد. يُقرأ في تطبيق أحمر.", fr: "Un seul paiement, le livre est à vous pour toujours. Se lit dans l'application Ahmar.", en: "One payment, yours forever. Read it in the Ahmar app." },
  signInToBuy: { ar: "سجّل الدخول للشراء", fr: "Connectez-vous pour acheter", en: "Sign in to buy" },
  signInToAdd: { ar: "سجّل الدخول لإضافته إلى مكتبتك", fr: "Connectez-vous pour l'ajouter", en: "Sign in to add it" },
  sameAccount: { ar: "استعمل الحساب نفسه الذي في التطبيق، ليصل الكتاب إلى مكتبتك.", fr: "Utilisez le même compte que dans l'application pour que le livre arrive dans votre bibliothèque.", en: "Use the same account as in the app so the book reaches your library." },
  addToLibrary: { ar: "أضفه إلى مكتبتي", fr: "Ajouter à ma bibliothèque", en: "Add to my library" },
  payMethod: { ar: "طريقة الدفع", fr: "Moyen de paiement", en: "Payment method" },
  edahabiaSub: { ar: "بريد الجزائر", fr: "Algérie Poste", en: "Algérie Poste" },
  cibSub: { ar: "البطاقة البنكية", fr: "Carte bancaire", en: "Bank card" },
  cardIntl: { ar: "بطاقة دولية", fr: "Carte internationale", en: "International card" },
  cardIntlSub: { ar: "Visa · Mastercard بالدولار", fr: "Visa · Mastercard en dollars", en: "Visa · Mastercard in USD" },
  paddleNote: {
    ar: "الدفع بالبطاقة الدولية تتولّاه Paddle.com، وهي البائع الرسمي لهذه الطلبات. قد تُضاف ضريبة بلدك عند الدفع.",
    fr: "Les paiements par carte internationale sont traités par Paddle.com, revendeur officiel de ces commandes. La TVA de votre pays peut s'ajouter.",
    en: "International card payments are handled by Paddle.com, the merchant of record for these orders. Your country's sales tax may be added at checkout.",
  },
  securePaddle: { ar: "دفع آمن عبر Paddle", fr: "Paiement sécurisé via Paddle", en: "Secure payment by Paddle" },
  pay: { ar: "ادفع", fr: "Payer", en: "Pay" },
  securePay: { ar: "دفع آمن عبر SlickPay", fr: "Paiement sécurisé via SlickPay", en: "Secure payment by SlickPay" },
  instant: { ar: "يصل الكتاب فوراً", fr: "Livraison immédiate", en: "Instant delivery" },
  iosShort: { ar: "على iPhone وiPad يمكنك شراء هذا الكتاب من داخل التطبيق عبر App Store.", fr: "Sur iPhone et iPad, vous pouvez acheter ce livre dans l'application via l'App Store.", en: "On iPhone and iPad, you can buy this book inside the app through the App Store." },
  payFail: { ar: "تعذّر بدء الدفع. حاول مرة أخرى بعد قليل.", fr: "Impossible de lancer le paiement. Réessayez dans un instant.", en: "Couldn't start the payment. Please try again shortly." },

  // ---- on iPhone, where books are read on the site ----
  // "…Ios" takes the place of the plain text there.
  heroBIos: { ar: "تشتريها وتقرؤها هنا على هاتفك.", fr: "à acheter et à lire ici même.", en: "to buy and read right here." },
  heroPIos: { ar: "ادفع بالبطاقة الذهبية أو CIB، ويصل الكتاب إلى مكتبتك خلال ثوانٍ وتبدأ القراءة.", fr: "Payez par carte Edahabia ou CIB : le livre arrive dans votre bibliothèque en quelques secondes.", en: "Pay with an Edahabia or CIB card and the book lands in your library in seconds." },
  step1Ios: { ar: "سجّل دخولك", fr: "Connectez-vous", en: "Sign in" },
  step3Ios: { ar: "افتح مكتبتك واقرأ", fr: "Ouvrez votre bibliothèque et lisez", en: "Open your library and read" },
  footerLineIos: { ar: "اشترِ كتابك واقرأه هنا على iPhone وiPad.", fr: "Achetez et lisez vos livres ici, sur iPhone et iPad.", en: "Buy and read your books here on iPhone and iPad." },
  readNow: { ar: "اقرأ الآن", fr: "Lire maintenant", en: "Read now" },
  signInShort: { ar: "دخول", fr: "Entrer", en: "Sign in" },
  goBack: { ar: "رجوع", fr: "Retour", en: "Back" },
  refresh: { ar: "تحديث", fr: "Actualiser", en: "Refresh" },
  readHere: { ar: "يفتح هنا مباشرة، ولا تحتاج إلى أي تطبيق.", fr: "S'ouvre ici même, sans aucune application.", en: "Opens right here, no app needed." },
  notePaidWeb: { ar: "دفعة واحدة، والكتاب لك إلى الأبد. تقرؤه هنا على هاتفك مباشرة.", fr: "Un seul paiement, le livre est à vous pour toujours. Se lit ici même, sur votre téléphone.", en: "One payment, yours forever. Read it right here on your phone." },
  noteFreeWeb: { ar: "يُضاف إلى مكتبتك مجاناً ويبقى فيها. تقرؤه هنا على هاتفك مباشرة.", fr: "Ajouté gratuitement à votre bibliothèque. Se lit ici même, sur votre téléphone.", en: "Added to your library for free. Read it right here on your phone." },
  sameAccountWeb: { ar: "إن كان لك حساب في أحمر فاستعمله نفسه، لتجد كل كتبك.", fr: "Si vous avez déjà un compte Ahmar, utilisez-le pour retrouver vos livres.", en: "If you already have an Ahmar account, use it to find all your books." },
  donePWeb: { ar: "كتابك جاهز. اضغط وابدأ القراءة.", fr: "Votre livre est prêt. Touchez pour commencer.", en: "Your book is ready. Tap to start reading." },

  installTitle: { ar: "أضف أحمر إلى شاشة هاتفك", fr: "Ajoutez Ahmar à votre écran d'accueil", en: "Add Ahmar to your Home Screen" },
  installP: { ar: "مرة واحدة، ثم يفتح مثل أي تطبيق.", fr: "Une seule fois ; il s'ouvre ensuite comme une application.", en: "Just once. After that it opens like any other app." },
  startHere: { ar: "ابدأ من هنا", fr: "Commencez ici", en: "Start here" },
  stepDots: { ar: "اضغط النقاط الثلاث", fr: "Touchez les trois points", en: "Tap the three dots" },
  stepDotsMore: { ar: "بجانب عنوان الموقع. إن رأيت زر المشاركة هناك، فاضغطه وانتقل إلى الخطوة 3.", fr: "À côté de l'adresse. Si vous y voyez déjà le bouton Partager, touchez-le et passez à l'étape 3.", en: "Next to the address. If you already see the Share button there, tap it and go to step 3." },
  stepLines: { ar: "اضغط الخطوط الثلاثة", fr: "Touchez les trois lignes", en: "Tap the three lines" },
  stepLinesMore: { ar: "داخل خانة عنوان الموقع. إن رأيت زر المشاركة أسفل الشاشة، فاضغطه وانتقل إلى الخطوة 3.", fr: "Dans la barre d'adresse. Si vous voyez déjà le bouton Partager en bas, touchez-le et passez à l'étape 3.", en: "Inside the address bar. If you already see the Share button at the bottom, tap it and go to step 3." },
  stepShare: { ar: "اضغط {x}", fr: "Touchez {x}", en: "Tap {x}" },
  stepShareBar: { ar: "اضغط زر المشاركة أسفل الشاشة", fr: "Touchez le bouton Partager en bas de l'écran", en: "Tap the Share button at the bottom" },
  stepSharePad: { ar: "اضغط زر المشاركة أعلى الشاشة", fr: "Touchez le bouton Partager en haut de l'écran", en: "Tap the Share button at the top" },
  stepArrow: { ar: "اضغط السهم الصغير", fr: "Touchez la petite flèche", en: "Tap the small arrow" },
  stepArrowMore: { ar: "آخر زر في الصف، وبه تظهر بقية القائمة.", fr: "Le dernier bouton de la rangée ; il ouvre le reste de la liste.", en: "The last button in the row; it opens the rest of the list." },
  stepAdd: { ar: "اضغط {x}", fr: "Touchez {x}", en: "Tap {x}" },
  stepAddMore: { ar: "انزل في القائمة قليلًا حتى تراها.", fr: "Faites défiler un peu la liste.", en: "Scroll down the list a little to find it." },
  stepOk: { ar: "اضغط {x}", fr: "Touchez {x}", en: "Tap {x}" },
  stepOkMore: { ar: "إن رأيت زرًا أخضر فاتركه كما هو.", fr: "Laissez l'interrupteur vert activé.", en: "If you see a green switch, leave it on." },
  stepOpen: { ar: "افتح أحمر من شاشة هاتفك", fr: "Ouvrez Ahmar depuis l'écran d'accueil", en: "Open Ahmar from your Home Screen" },
  stepOpenMore: { ar: "ادخل بحسابك نفسه، وستجد كتبك.", fr: "Avec le même compte, vous retrouverez vos livres.", en: "Use the same account and your books are there." },
  inAppTitle: { ar: "افتح المتجر في سفاري", fr: "Ouvrez la boutique dans Safari", en: "Open the store in Safari" },
  inAppP: { ar: "أنت الآن داخل متصفح تطبيق آخر، والإضافة إلى الشاشة تتم من سفاري.", fr: "Vous êtes dans le navigateur d'une autre application ; l'ajout se fait depuis Safari.", en: "You're inside another app's browser; adding to the Home Screen works from Safari." },
  openSafari: { ar: "افتح في سفاري", fr: "Ouvrir dans Safari", en: "Open in Safari" },
  copyLink: { ar: "نسخ الرابط", fr: "Copier le lien", en: "Copy link" },
  copied: { ar: "نُسخ الرابط. ألصقه في سفاري.", fr: "Lien copié. Collez-le dans Safari.", en: "Link copied. Paste it in Safari." },
  pushTitle: { ar: "لا يفتك جديد أحمر", fr: "Ne manquez rien d'Ahmar", en: "Don't miss what's new" },
  pushP: { ar: "كتاب جديد، مسابقة، بثّ مباشر، أو ردّ على تعليقك: يصلك إشعار على هاتفك.", fr: "Nouveau livre, concours, direct ou réponse à votre commentaire : recevez une notification.", en: "New books, contests, live streams, replies to your comments: get a notification." },
  quizEntryOpen: { ar: "الدخول مفتوح", fr: "Entrée ouverte", en: "Entry is open" },
  quizEntryEnds: { ar: "يُغلق الدخول بعد", fr: "Fin des entrées dans", en: "Entry closes in" },
  quizEntryOver: { ar: "أُغلق الدخول، يمكنك المشاهدة", fr: "Entrées closes, vous pouvez regarder", en: "Entry closed, you can watch" },
  quizSoon: { ar: "موعد المسابقة القادمة يُعلن قريباً", fr: "La date du prochain concours sera annoncée bientôt", en: "The next contest will be announced soon" },
  bell: { ar: "الإشعارات", fr: "Notifications", en: "Notifications" },
  bellNone: { ar: "لا إشعارات بعد. حين يردّ عليك أحد تجده هنا.", fr: "Aucune notification. Les réponses qu'on vous fait apparaîtront ici.", en: "Nothing yet. Replies to you will appear here." },
  bellAll: { ar: "اعتبرها كلها مقروءة", fr: "Tout marquer comme lu", en: "Mark all as read" },
  giftFor: { ar: "هدية لك", fr: "Un cadeau pour vous", en: "A gift for you" },
  giftFrom: { ar: "من", fr: "De la part de", en: "From" },
  giftOpen: { ar: "افتح الهدية", fr: "Ouvrir le cadeau", en: "Open the gift" },
  giftSignIn: { ar: "ادخل بحسابك لتفتحها", fr: "Connectez-vous pour l'ouvrir", en: "Sign in to open it" },
  giftMine: { ar: "الكتاب في مكتبتك الآن", fr: "Le livre est dans votre bibliothèque", en: "The book is in your library" },
  giftOpened: { ar: "فُتحت هذه الهدية", fr: "Ce cadeau a été ouvert", en: "This gift has been opened" },
  giftOther: { ar: "هذه الهدية لحساب آخر. ادخل بالبريد الذي أُرسلت إليه.", fr: "Ce cadeau est destiné à un autre compte. Connectez-vous avec l'adresse à laquelle il a été envoyé.", en: "This gift is for another account. Sign in with the address it was sent to." },
  giftNone: { ar: "تعذر العثور على هذه الهدية", fr: "Cadeau introuvable", en: "This gift could not be found" },
  pushOn: { ar: "فعّل الإشعارات", fr: "Activer", en: "Turn on" },
  pushDone: { ar: "الإشعارات مفعّلة", fr: "Notifications activées", en: "Notifications are on" },
  pushDoneGuest: { ar: "بقيت خطوة: سجّل دخولك لتصلك الإشعارات.", fr: "Encore une étape : connectez-vous pour les recevoir.", en: "One more step: sign in to receive them." },
  pushLater: { ar: "لاحقًا", fr: "Plus tard", en: "Later" },
  pushNo: { ar: "لم تُفعّل الإشعارات. تجدها في إعدادات iPhone، ثم الإشعارات، ثم أحمر.", fr: "Non activées. Réglages iPhone > Notifications > Ahmar.", en: "Not turned on. See iPhone Settings > Notifications > Ahmar." },
  pushFail: { ar: "تعذّر التفعيل الآن. حاول بعد قليل.", fr: "Activation impossible. Réessayez.", en: "Couldn't turn them on. Please try again." },

  // ---- account ----
  signInTitle: { ar: "تسجيل الدخول", fr: "Connexion", en: "Sign in" },
  signInP: { ar: "استعمل الحساب نفسه الذي في تطبيق أحمر، ليصل كل كتاب تشتريه إلى مكتبتك هناك.", fr: "Utilisez le même compte que dans l'application Ahmar pour retrouver chaque achat dans votre bibliothèque.", en: "Use the same account as in the Ahmar app so every purchase lands in your library there." },
  oauthError: { ar: "لم يكتمل تسجيل الدخول. حاول مرة أخرى.", fr: "La connexion n'a pas abouti. Réessayez.", en: "Sign-in didn't complete. Please try again." },
  apple: { ar: "المتابعة بحساب Apple", fr: "Continuer avec Apple", en: "Continue with Apple" },
  appleFail: { ar: "لم يكتمل الدخول بحساب Apple. حاول مرة أخرى.", fr: "La connexion avec Apple n'a pas abouti. Réessayez.", en: "Sign in with Apple did not finish. Try again." },
  google: { ar: "المتابعة بحساب Google", fr: "Continuer avec Google", en: "Continue with Google" },
  orEmail: { ar: "أو برمز يصل إلى بريدك", fr: "ou avec un code par e-mail", en: "or with a code by email" },
  email: { ar: "البريد الإلكتروني", fr: "Adresse e-mail", en: "Email address" },
  sendCode: { ar: "أرسل الرمز", fr: "Envoyer le code", en: "Send code" },
  codeLabel: { ar: "الرمز المكوّن من 6 أرقام", fr: "Code à 6 chiffres", en: "6-digit code" },
  confirm: { ar: "تأكيد", fr: "Confirmer", en: "Confirm" },
  changeEmail: { ar: "تغيير البريد", fr: "Changer d'adresse", en: "Change email" },
  sentTo: { ar: "أرسلنا رمزاً إلى", fr: "Code envoyé à", en: "We sent a code to" },
  tooMany: { ar: "محاولات كثيرة. انتظر دقيقة ثم أعد المحاولة.", fr: "Trop de tentatives. Patientez une minute.", en: "Too many attempts. Wait a minute and retry." },
  sendFail: { ar: "تعذّر إرسال الرمز. تحقّق من البريد وأعد المحاولة.", fr: "Envoi impossible. Vérifiez l'adresse et réessayez.", en: "Couldn't send the code. Check the address and retry." },
  badCode: { ar: "الرمز غير صحيح أو انتهت صلاحيته.", fr: "Code incorrect ou expiré.", en: "Wrong or expired code." },
  myLibrary: { ar: "مكتبتي", fr: "Ma bibliothèque", en: "My library" },
  openApp: { ar: "افتح التطبيق", fr: "Ouvrir l'application", en: "Open the app" },
  signOut: { ar: "تسجيل الخروج", fr: "Se déconnecter", en: "Sign out" },
  emptyLib: { ar: "مكتبتك فارغة حالياً.", fr: "Votre bibliothèque est vide.", en: "Your library is empty." },
  readApp: { ar: "اقرأ في التطبيق", fr: "Lire dans l'app", en: "Read in the app" },

  // ---- success / failed / 404 ----
  doneTitle: { ar: "تمّ! الكتاب في مكتبتك", fr: "C'est fait ! Le livre est dans votre bibliothèque", en: "Done! The book is in your library" },
  doneP: { ar: "ينتظرك الآن في تطبيق أحمر. افتح التطبيق بالحساب نفسه وابدأ القراءة.", fr: "Il vous attend dans l'application Ahmar. Ouvrez-la avec le même compte et bonne lecture.", en: "It's waiting in the Ahmar app. Open the app with the same account and start reading." },
  slowTitle: { ar: "تمّ الدفع، والكتاب في الطريق", fr: "Paiement reçu, le livre arrive", en: "Paid — your book is on its way" },
  slowP: { ar: "قد يستغرق التأكيد دقيقة. سيظهر الكتاب في مكتبتك داخل التطبيق تلقائياً، ولا حاجة للدفع مرة أخرى.", fr: "La confirmation peut prendre une minute. Le livre apparaîtra automatiquement ; inutile de payer à nouveau.", en: "Confirmation can take a minute. The book will appear in the app by itself — no need to pay again." },
  waitTitle: { ar: "نؤكّد الدفع…", fr: "Confirmation du paiement…", en: "Confirming your payment…" },
  waitP: { ar: "لحظات فقط، لا تغلق الصفحة.", fr: "Quelques secondes, ne fermez pas la page.", en: "Just a moment, keep this page open." },
  backToApp: { ar: "العودة إلى التطبيق", fr: "Retour à l'application", en: "Back to the app" },
  failTitle: { ar: "لم تكتمل عملية الدفع", fr: "Le paiement n'a pas abouti", en: "Payment not completed" },
  failP: { ar: "لم يُقتطع أي مبلغ. يمكنك المحاولة مرة أخرى أو اختيار بطاقة أخرى.", fr: "Aucun montant n'a été débité. Réessayez ou utilisez une autre carte.", en: "You weren't charged. Try again or use another card." },
  tryAgain: { ar: "حاول مرة أخرى", fr: "Réessayer", en: "Try again" },
  backToStore: { ar: "العودة إلى المتجر", fr: "Retour à la boutique", en: "Back to the store" },
  pageMissing: { ar: "الصفحة غير موجودة", fr: "Page introuvable", en: "Page not found" },
  pageMissingP: { ar: "ربما تغيّر الرابط أو أُزيلت الصفحة.", fr: "Le lien a peut-être changé.", en: "The link may have changed." },
  bought: { ar: "تمّ الشراء", fr: "Achat confirmé", en: "Purchase complete" },
  // ---- live ----
  live: { ar: "مباشر", fr: "Direct", en: "Live" },
  liveTitle: { ar: "البث المباشر", fr: "Diffusions en direct", en: "Live broadcasts" },
  liveNow: { ar: "مباشر الآن", fr: "En direct", en: "Live now" },
  recording: { ar: "تسجيل", fr: "Enregistrement", en: "Recording" },
  noLive: { ar: "لا يوجد بث حالياً. عُد لاحقاً!", fr: "Aucune diffusion pour le moment.", en: "Nothing on air right now. Check back soon!" },
  liveError: { ar: "تعذّر تحميل البث. حاول مجدداً.", fr: "Impossible de charger les diffusions.", en: "Couldn't load broadcasts. Try again." },
  streamGone: { ar: "هذا البث غير متاح", fr: "Diffusion indisponible", en: "This broadcast isn't available" },
  streamEnded: { ar: "انتهى البث", fr: "La diffusion est terminée", en: "The broadcast has ended" },
  listen: { ar: "استمع الآن", fr: "Écouter", en: "Listen now" },
  paused: { ar: "البث متوقف مؤقتاً", fr: "Diffusion en pause", en: "Broadcast paused" },
  waitingHost: { ar: "في انتظار المذيع…", fr: "En attente de l'animateur…", en: "Waiting for the host…" },
  joinFailed: { ar: "تعذّر الاتصال بالبث.", fr: "Connexion à la diffusion impossible.", en: "Couldn't connect to the broadcast." },
  liveAppOnly: { ar: "هذا البث متاح في تطبيق أحمر فقط.", fr: "Cette diffusion n'est disponible que dans l'application.", en: "This broadcast is only available in the app." },
  writeComment: { ar: "اكتب تعليقاً…", fr: "Écrire un commentaire…", en: "Write a comment…" },
  send: { ar: "إرسال", fr: "Envoyer", en: "Send" },
  signInToComment: { ar: "سجّل الدخول للتعليق", fr: "Connectez-vous pour commenter", en: "Sign in to comment" },
  signInToListen: { ar: "سجّل الدخول للاستماع إلى البث", fr: "Connectez-vous pour écouter la diffusion", en: "Sign in to listen to the broadcast" },
  signInToWatch: { ar: "سجّل الدخول لمشاهدة التسجيل", fr: "Connectez-vous pour regarder l'enregistrement", en: "Sign in to watch the recording" },
  recordingFailed: { ar: "تعذّر تشغيل التسجيل.", fr: "Lecture impossible.", en: "Couldn't play the recording." },
  noComments: { ar: "لا تعليقات بعد", fr: "Pas encore de commentaires", en: "No comments yet" },
  pinned: { ar: "مثبّت", fr: "Épinglé", en: "Pinned" },
  readerBadge: { ar: "قارئ", fr: "Lecteur", en: "Reader" },
  slowDown: { ar: "مهلاً، انتظر لحظة", fr: "Doucement, un instant", en: "Slow down a moment" },
  blockedHere: { ar: "لا يمكنك التعليق في هذا البث", fr: "Vous ne pouvez pas commenter ici", en: "You can't comment on this broadcast" },
  commentFailed: { ar: "لم يُرسل التعليق، حاول مجدداً", fr: "Commentaire non envoyé, réessayez", en: "Comment not sent, try again" },
  // ---- the installed store: channel tab ----
  channel: { ar: "القناة", fr: "Canal", en: "Channel" },
  quizOnAir: { ar: "المسابقة مباشرة الآن", fr: "Le quiz est en direct", en: "The quiz is live now" },
  quizJoin: { ar: "ادخل", fr: "Entrer", en: "Join" },
  comments: { ar: "التعليقات", fr: "Commentaires", en: "Comments" },
  addComment: { ar: "أضف تعليقًا", fr: "Ajouter un commentaire", en: "Add a comment" },
  chEmpty: { ar: "لا توجد منشورات بعد", fr: "Pas encore de publications", en: "No posts yet" },
  chFirst: { ar: "كن أول من يعلّق.", fr: "Soyez le premier à commenter.", en: "Be the first to comment." },
  chSearch: { ar: "ابحث في المنشورات", fr: "Rechercher dans les publications", en: "Search the posts" },
  noMatchCh: { ar: "لا توجد نتائج مطابقة.", fr: "Aucun résultat.", en: "No matching posts." },
  chPinned: { ar: "مثبّت", fr: "Épinglé", en: "Pinned" },
  chShare: { ar: "مشاركة", fr: "Partager", en: "Share" },
  chStar: { ar: "نجمة من القناة", fr: "Étoile du canal", en: "Starred by the channel" },
  chOlder: { ar: "تعليقات أقدم", fr: "Commentaires plus anciens", en: "Older comments" },
  chClosed: { ar: "التعليقات مغلقة على هذا المنشور.", fr: "Les commentaires sont fermés.", en: "Comments are closed on this post." },
  chBlocked: { ar: "لا يمكنك التعليق. تواصل مع الدعم إذا كنت تعتقد أن هذا خطأ.", fr: "Vous ne pouvez pas commenter. Contactez-nous si c'est une erreur.", en: "You can't comment. Contact us if you think this is a mistake." },
  chDelete: { ar: "حذف", fr: "Supprimer", en: "Delete" },
  chDeleteAsk: { ar: "هل تريد حذف هذا التعليق؟ لا يمكن التراجع.", fr: "Supprimer ce commentaire ? C'est définitif.", en: "Delete this comment? This can't be undone." },
  chLoadFail: { ar: "تعذّر تحميل القناة. تحقق من اتصالك وحاول مرة أخرى.", fr: "Impossible de charger le canal. Vérifiez votre connexion.", en: "Couldn't load the channel. Check your connection." },
  reply: { ar: "رد", fr: "Répondre", en: "Reply" },
  replyTo: { ar: "ردًا على", fr: "Réponse à", en: "Replying to" },
  edit: { ar: "تعديل", fr: "Modifier", en: "Edit" },
  edited: { ar: "مُعدّل", fr: "modifié", en: "edited" },
  today: { ar: "اليوم", fr: "Aujourd'hui", en: "Today" },
  yesterday: { ar: "أمس", fr: "Hier", en: "Yesterday" },
  pollOne: { ar: "اختر إجابة واحدة", fr: "Une seule réponse", en: "Pick one answer" },
  pollMany: { ar: "يمكنك اختيار أكثر من إجابة", fr: "Plusieurs réponses possibles", en: "Pick as many as you like" },
  pollClosed: { ar: "انتهى التصويت", fr: "Vote terminé", en: "Voting closed" },
  pollVotes: { ar: "صوت", fr: "votes", en: "votes" },
  close: { ar: "إغلاق", fr: "Fermer", en: "Close" },
  cancel: { ar: "إلغاء", fr: "Annuler", en: "Cancel" },
  // ---- the installed store: a book's comments and discussion ----
  btTalks: { ar: "النقاشات", fr: "Discussions", en: "Discussions" },
  btAuthor: { ar: "المؤلف", fr: "Auteur", en: "Author" },
  btSignIn: { ar: "سجّل الدخول للمشاركة", fr: "Connectez-vous pour participer", en: "Sign in to take part" },
  btWrite: { ar: "اكتب رسالة…", fr: "Écrire un message…", en: "Write a message…" },
  btLoadFail: { ar: "تعذّر التحميل. تحقق من اتصالك وحاول مرة أخرى.", fr: "Chargement impossible. Vérifiez votre connexion.", en: "Couldn't load. Check your connection." },
  btSpam: { ar: "لا يُسمح بالروابط ولا بتكرار الحرف نفسه كثيرًا.", fr: "Les liens et les lettres répétées ne sont pas acceptés.", en: "Links and long repeated letters aren't allowed." },
  btSpoiler: { ar: "تحذير: حرق أحداث!", fr: "Attention, spoiler !", en: "Spoiler alert!" },
  btReveal: { ar: "إظهار التعليق", fr: "Afficher", en: "Show it" },
  btStar: { ar: "أعجبني", fr: "J'aime", en: "Like" },
  btReplies: { ar: "عرض الردود", fr: "Voir les réponses", en: "View replies" },
  btHide: { ar: "إخفاء الردود", fr: "Masquer les réponses", en: "Hide replies" },
  btTop: { ar: "الأفضل", fr: "Les meilleurs", en: "Top" },
  btNew: { ar: "الأحدث", fr: "Les plus récents", en: "Newest" },
  btMore: { ar: "المزيد من التعليقات", fr: "Plus de commentaires", en: "More comments" },
  btOlder: { ar: "رسائل أقدم", fr: "Messages plus anciens", en: "Older messages" },
  btFirst: { ar: "كن أول من يبدأ النقاش.", fr: "Lancez la discussion.", en: "Be the first to start the discussion." },
  btLocked: { ar: "أجب عن أسئلة قصيرة عن الكتاب لدخول النقاش", fr: "Répondez à quelques questions sur le livre pour entrer", en: "Answer a few questions about the book to join" },
  btAllRight: { ar: "النقاش قد يكشف أحداث الكتاب، لذلك يجب أن تكون كل الإجابات صحيحة.", fr: "La discussion peut révéler l'histoire : toutes les réponses doivent être justes.", en: "The discussion may reveal the story, so every answer must be right." },
  btTries: { ar: "المحاولات المتبقية", fr: "Essais restants", en: "Tries left" },
  btStart: { ar: "ابدأ", fr: "Commencer", en: "Start" },
  btQuestion: { ar: "السؤال", fr: "Question", en: "Question" },
  btWrong: { ar: "إجابة غير صحيحة", fr: "Mauvaise réponse", en: "Wrong answer" },
  btGoOn: { ar: "متابعة", fr: "Continuer", en: "Continue" },
  btNoTries: { ar: "انتهت محاولاتك الآن", fr: "Plus d'essais pour le moment", en: "No tries left for now" },
  btWait: { ar: "يمكنك المحاولة من جديد بعد", fr: "Réessayez dans", en: "You can try again in" },
};

export const onIphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

export function t(key) {
  const entry = (onIphone && D[key + "Ios"]) || D[key];
  if (!entry) return key;
  return entry[lang] ?? entry.ar;
}

/** Fills every [data-i18n] element, and [data-i18n-ph] placeholders. */
export function applyStatic(root = document) {
  root.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  root.querySelectorAll("[data-lang]").forEach((el) => { el.hidden = el.dataset.lang !== lang; });
}
