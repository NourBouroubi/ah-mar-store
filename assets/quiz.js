// The live contest, for people without the Android app (iPhone, computer).
//  * GET  /quiz/now      is anything on air, what comes next
//  * GET  /quiz/next.ics the same date as a calendar entry
//  * WS   /quiz/ws       the contest itself: state in, answers out
//  * GET  /quiz/rewards  what points can open; POST /quiz/redeem spends them
// The server decides everything -- when a question opens and closes, who was
// right, how many points. This page only draws the last state it was sent, so
// a reload or a dropped connection lands exactly where everyone else is.

import { CFG, api, getUser, coverUrl, openInAppUrl, signInWithGoogle, pushState, esc, toast, ICON, t, lang } from "/assets/app.js?v=20270101a";
import { crowds, lamps, score, clashScore, fives, championSide } from "/assets/duel.js?v=20261225e";
import { Film } from "/assets/ads.js?v=20270101a";
import { Arena, fruit, loadSounds, playSound } from "/assets/arena.js?v=20261225e";

const BASE = CFG.endpoint.replace(/\/v1$/, "/quiz");
const STREAM_SDK = "/assets/vendor/stream-video-client-1.61.1.js";

const L = {
  title: ["مسابقة أحمر", "Le quiz Ahmar", "The Ahmar quiz"],
  onAir: ["المسابقة على الهواء الآن", "Le quiz est en direct", "The quiz is on air now"],
  onAirP: ["{n} في المسابقة الآن. السؤال يظهر للجميع في اللحظة نفسها.", "{n} joueurs connectés. La question s'affiche pour tous au même instant.", "{n} people are in. The question appears for everyone at the same moment."],
  enter: ["ادخل المسابقة", "Entrer dans le quiz", "Enter the quiz"],
  signInPlay: ["سجّل الدخول للمشاركة", "Se connecter pour jouer", "Sign in to play"],
  next: ["المسابقة القادمة", "Prochain quiz", "Next quiz"],
  soon: ["لم يُحدَّد موعد المسابقة القادمة بعد.", "La date du prochain quiz n'est pas encore fixée.", "The next quiz hasn't been scheduled yet."],
  toCalendar: ["ضع الموعد في تقويم هاتفك", "Ajouter la date au calendrier", "Add the date to your calendar"],
  toCalendarWhy: ["يذكّرك التقويم قبل البداية بعشر دقائق.", "Votre calendrier vous le rappelle dix minutes avant.", "Your calendar reminds you ten minutes before."],
  myPoints: ["رصيدي من النقاط", "Mes points", "My points"],
  rankAll: ["ترتيبي العام: {n}", "Classement général : {n}", "Overall rank: {n}"],
  rewards: ["افتح بنقاطك", "À débloquer avec vos points", "Open with your points"],
  points: ["نقطة", "points", "points"],
  widget: ["ويدجت الشاشة الرئيسية", "Widget d'écran d'accueil", "Home-screen widget"],
  androidOnly: ["لتطبيق أندرويد", "Pour l'application Android", "For the Android app"],
  open: ["افتح", "Débloquer", "Open"],
  owned: ["عندك", "Obtenu", "Yours"],
  missing: ["ينقصك {n} نقطة", "Il vous manque {n} points", "{n} points to go"],
  sure: ["تأكيد: {n} نقطة", "Confirmer : {n} points", "Confirm: {n} points"],
  got: ["تم! ستجده في التطبيق بالحساب نفسه.", "C'est fait ! Retrouvez-le dans l'application avec le même compte.", "Done! You'll find it in the app with the same account."],
  gotSoon: ["سُجّل طلبك، وسيصلك خلال دقائق.", "Demande enregistrée, livraison dans quelques minutes.", "Saved. It will arrive within minutes."],
  gaveBack: ["تعذّر الفتح، وعادت نقاطك إليك.", "Échec : vos points ont été rendus.", "That didn't work, so your points were returned."],
  contactAsk: ["رقم هاتفك أو حسابك، لنتواصل معك ونسلّمك الجائزة", "Votre numéro ou compte, pour vous remettre le prix", "Your phone number or account, so we can bring you the prize"],
  contactOnly: ["لا يراه إلا صاحب المسابقة، ويُمحى بعد التسليم.", "Visible seulement par l'organisateur, effacé après la remise.", "Only the contest owner sees it, and it is erased after delivery."],
  contactShort: ["اكتب رقمًا أو حسابًا كاملًا.", "Écrivez un numéro ou un compte complet.", "Write a full number or account."],
  prizeWaiting: ["بانتظار التسليم", "À remettre", "On its way"],
  willReach: ["مبروك! سنتواصل معك لتسليم الجائزة.", "Félicitations ! Nous vous contacterons pour la remise.", "Congratulations! We will contact you to hand over the prize."],
  prizeGone: ["نفدت هذه الجائزة.", "Ce prix n'est plus disponible.", "This prize has run out."],
  alreadyHave: ["هذه عندك بالفعل.", "Vous l’avez déjà.", "You already have this."],
  leftOver: ["بقي منها {n}", "Il en reste {n}", "{n} left"],
  priceMoved: ["تغيّر السعر، حدّثنا القائمة.", "Le prix a changé, liste actualisée.", "The price changed. The list is updated."],
  topAll: ["المتصدرون", "Classement", "Leaderboard"],
  how1: ["كل إجابة صحيحة تكسبك نقاط السؤال، والأسئلة الأخيرة أغلى. خذ وقتك في القراءة، فالسرعة لا تزيد النقاط.", "Chaque bonne réponse rapporte les points de la question, et les dernières valent plus. Prenez votre temps : la vitesse ne rapporte rien.", "Every right answer earns the question's points, and the last questions are worth more. Take your time: speed earns nothing extra."],
  rules: ["أجب صحيحاً عن سؤالين من أول ثلاثة لتتأهل، وعن الثلاثة كلها لتكسب الجوكر.", "Deux bonnes réponses sur les trois premières pour continuer, trois pour gagner le joker.", "Get two of the first three questions right to go on, and all three to earn the joker."],
  rulesReturn: ["ومن خرج يعيده السؤال السابع.", "Si vous sortez, la question sept vous ramène.", "If you drop out, question seven brings you back."],
  through: ["تأهلت!", "Vous continuez !", "You are through!"],
  inside: ["المتأهلون", "Qualifiés", "Qualified"],
  returned: ["العائدون", "Revenus", "Came back"],
  outside: ["المقصيون", "Éliminés", "Out"],
  outNow: ["أُقصي {n}", "{n} éliminés", "{n} out"],
  throughNote: ["تتابع اللعب من السؤال الرابع.", "Vous continuez à la question quatre.", "You play on from question four."],
  jokerWon: ["وكسبت الجوكر: يحذف إجابتين خاطئتين، مرة واحدة، قبل السؤال الأخير.", "Et vous gagnez le joker : il retire deux mauvaises réponses, une fois, avant la dernière question.", "And you earned the joker: it removes two wrong answers, once, before the last question."],
  fallen: ["أُقصيت من المسابقة", "Élimination", "You are out of the contest"],
  noReturn: ["لم تنجح العودة", "Pas de retour cette fois", "No way back this time"],
  rightOf: ["أجبت صحيحاً عن {n} من {m}", "Bonnes réponses : {n} sur {m}", "You got {n} of {m} right"],
  seeAnswer: ["شاهد الإجابة الصحيحة", "Voir la bonne réponse", "See the right answer"],
  chance: ["أجب صحيحاً عن السؤال {n} وتعود. نقاطك محفوظة.", "Réussissez la question {n} et vous revenez. Vos points sont gardés.", "Get question {n} right and you are back. Your points are kept."],
  outForGood: ["تتابع بقية الأسئلة، ونقاطك محفوظة.", "Vous pouvez suivre la suite, vos points sont gardés.", "You can watch the rest, and your points are kept."],
  back: ["عدت إلى المسابقة!", "Vous revoilà !", "You are back in!"],
  backNote: ["تلعب حتى السؤال الأخير.", "Vous jouez jusqu'à la dernière question.", "You play until the last question."],
  returnQuestion: ["سؤال العودة", "Question de retour", "The way back"],
  returnNote: ["أجب صحيحاً وتعود إلى المسابقة.", "Répondez juste et vous revenez.", "Get it right and you are back in."],
  lastQuestion: ["السؤال الأخير", "Dernière question", "Last question"],
  joker: ["الجوكر", "Joker", "Joker"],
  jokerUse: ["الجوكر: احذف إجابتين خاطئتين", "Joker : retirer deux mauvaises réponses", "Joker: remove two wrong answers"],
  jokerUse1: ["الجوكر: احذف إجابة خاطئة", "Joker : retirer une mauvaise réponse", "Joker: remove a wrong answer"],
  jokerDone: ["بقيت إجابتان، إحداهما صحيحة.", "Il reste deux réponses, dont une bonne.", "Two answers are left, and one is right."],
  sharePic: ["شارك صورة تأهلك", "Partager votre image", "Share your picture"],
  cardThrough: ["تأهلتُ", "Je continue !", "I went through"],
  cardIn: ["في «{n}»", "à « {n} »", "in “{n}”"],
  cardApp: ["تطبيق أحمر", "L'application Ahmar", "The Ahmar app"],
  cardBook: ["رواية ياش", "Le roman Yash", "Yash, the novel"],
  pickTitle: ["اختر فريقك", "Choisissez votre équipe", "Pick your side"],
  pickWhy: ["أفضل خمسة رجال يواجهون أفضل خمس نساء، ومن يفوز ينقذ جماعته.", "Les cinq meilleurs hommes affrontent les cinq meilleures femmes, et le vainqueur sauve les siens.", "The five best men meet the five best women, and the winners save their own."],
  man: ["رجل", "Homme", "Man"],
  woman: ["امرأة", "Femme", "Woman"],
  men: ["الرجال", "Hommes", "Men"],
  women: ["النساء", "Femmes", "Women"],
  mySide_m: ["أنت مع الرجال", "Vous êtes avec les hommes", "You are with the men"],
  mySide_w: ["أنتِ مع النساء", "Vous êtes avec les femmes", "You are with the women"],
  change: ["تغيير", "Changer", "Change"],
  rescue: ["مواجهة الإنقاذ", "Le duel de sauvetage", "The rescue"],
  final: ["المواجهة النهائية", "Le duel final", "The final"],
  rescueWhy: ["الفريق الأكثر صواباً يعيد من خرج من جماعته.", "L'équipe qui a le plus de bonnes réponses ramène ses éliminés.", "The side with more right answers brings its own back."],
  finalWhy: ["الفريق الأكثر صواباً يفوز بالسهرة، وأفضل لاعبيه هو البطل.", "L'équipe qui a le plus de bonnes réponses gagne la soirée, et son meilleur joueur est le champion.", "The side with more right answers wins the evening, and its best player is the champion."],
  out_m: ["المقصيون: {n}", "Éliminés : {n}", "Out: {n}"],
  out_w: ["المقصيات: {n}", "Éliminées : {n}", "Out: {n}"],
  youFight: ["أنت تمثّل فريقك!", "Vous représentez votre équipe !", "You stand for your side!"],
  cheer: ["يجيب ممثلو الفريقين فقط.", "Seuls les représentants répondent.", "Only the two fives answer."],
  rescueQ: ["سؤال الإنقاذ", "Question de sauvetage", "The rescue question"],
  rescueQ2: ["سؤال الإنقاذ الثاني", "Deuxième question de sauvetage", "The second rescue question"],
  rescued_m: ["الرجال أنقذوا جماعتهم", "Les hommes ont sauvé les leurs", "The men saved their own"],
  rescued_w: ["النساء أنقذن جماعتهن", "Les femmes ont sauvé les leurs", "The women saved their own"],
  rescued_both: ["تعادل، ويعود الجميع", "Égalité, tout le monde revient", "A tie, so everyone comes back"],
  cameBack_m: ["عادوا إلى المسابقة: {n}", "Revenus dans le quiz : {n}", "Back in the contest: {n}"],
  cameBack_w: ["عُدن إلى المسابقة: {n}", "Revenues dans le quiz : {n}", "Back in the contest: {n}"],
  cameBack_both: ["عادوا إلى المسابقة: {n}", "Revenus dans le quiz : {n}", "Back in the contest: {n}"],
  tie: ["تعادل! سؤال ثانٍ يحسمها.", "Égalité ! Une deuxième question décidera.", "A tie! A second question decides."],
  savedYou: ["أنقذك فريقك!", "Votre équipe vous a sauvé !", "Your side saved you!"],
  won_m: ["فاز الرجال بالسهرة", "Les hommes gagnent la soirée", "The men win the evening"],
  won_w: ["فازت النساء بالسهرة", "Les femmes gagnent la soirée", "The women win the evening"],
  won_both: ["تعادل الفريقان", "Match nul", "A draw"],
  byTime: ["تعادلا في الصواب، ففاز الأسرع.", "À égalité, le plus rapide l'emporte.", "Level on answers, so the faster side won."],
  champ_m: ["بطل السهرة", "Champion de la soirée", "Champion of the evening"],
  champ_w: ["بطلة السهرة", "Championne de la soirée", "Champion of the evening"],
  waitP: ["ابقَ هنا. سيظهر السؤال الأول وحده.", "Restez ici, la première question apparaîtra toute seule.", "Stay here. The first question will appear by itself."],
  question: ["السؤال {n} من {m}", "Question {n} sur {m}", "Question {n} of {m}"],
  tapOne: ["خذ وقتك. النقاط نفسها حتى آخر ثانية.", "Prenez votre temps. Les points sont les mêmes jusqu'à la fin.", "Take your time. The points are the same to the last second."],
  sent: ["وصلت. يمكنك تغييرها حتى ينتهي الوقت.", "Reçue. Vous pouvez la changer jusqu'à la fin du temps.", "It is in. You can change it until time is up."],
  lateChange: ["انتهى الوقت قبل التغيير، فبقيت إجابتك السابقة.", "Temps écoulé avant le changement : votre première réponse reste.", "Time ran out before the change, so your earlier answer stands."],
  checking: ["نتحقق من حسابك، لحظة…", "Vérification de votre compte…", "Checking your account, one moment…"],
  adWord: ["إشهار", "Publicité", "Ad"],
  adSound: ["اضغط لتشغيل الصوت", "Touchez pour le son", "Tap for sound"],
  sending: ["نرسل إجابتك…", "Envoi de votre réponse…", "Sending your answer…"],
  locked: ["انتهى الوقت. من أصاب؟", "Temps écoulé. Qui a trouvé ?", "Time's up. Who got it?"],
  missed: ["لم تُجب عن هذا السؤال.", "Vous n'avez pas répondu à cette question.", "You didn't answer this one."],
  tooLate: ["انتهى الوقت قبل وصول إجابتك.", "Le temps était écoulé avant votre réponse.", "Time ran out before your answer arrived."],
  wrong: ["ليست هذه المرة", "Pas cette fois", "Not this time"],
  noPts: ["لم تُجب", "Pas de réponse", "No answer"],
  voided: ["أُلغي هذا السؤال ولا يُحتسب لأحد.", "Question annulée, elle ne compte pour personne.", "This question was cancelled and counts for no one."],
  board: ["الترتيب", "Classement", "Standings"],
  you: ["أنت", "Vous", "You"],
  score: ["نقاطك", "Vos points", "Your points"],
  rankN: ["المركز {n}", "Rang {n}", "Rank {n}"],
  over: ["انتهت المسابقة", "Le quiz est terminé", "The quiz is over"],
  overP: ["أضفنا {n} نقطة إلى رصيدك.", "{n} points ajoutés à votre solde.", "{n} points were added to your balance."],
  toRewards: ["ماذا تفتح نقاطي؟", "Que puis-je débloquer ?", "What can my points open?"],
  leave: ["خروج", "Quitter", "Leave"],
  leaveSure: ["اضغط مرة أخرى للخروج", "Appuyez encore pour quitter", "Tap again to leave"],
  reconnect: ["انقطع الاتصال، نعيد المحاولة…", "Connexion perdue, nouvelle tentative…", "Connection lost, trying again…"],
  soundOff: ["الصوت متوقف. اضغط لتشغيله", "Le son est coupé. Touchez pour l'activer", "Sound is off. Tap to turn it on"],
  online: ["{n} متصل", "{n} en ligne", "{n} online"],
  answeredOf: ["أجاب {n} من {m}", "{n} réponses sur {m}", "{n} of {m} answered"],
  questionWord: ["السؤال", "Question", "Question"],
  right: ["إجابة صحيحة", "Bonne réponse", "Right"],
  moved: ["المركز {n}، وكنت في المركز {m}", "Rang {n}, vous étiez {m}", "Rank {n}, up from {m}"],
  presenter: ["المقدّم", "Animateur", "Presenter"],
  sayHint: ["اكتب تعليقاً", "Écrire un commentaire", "Write a comment"],
  send: ["أرسل", "Envoyer", "Send"],
  quiet: ["كن أول من يعلّق. تُغلق التعليقات عند ظهور السؤال.", "Commentez en premier. Les commentaires se ferment à chaque question.", "Be the first to comment. Comments close when a question appears."],
  slow: ["تمهّل ثواني ثم أرسل.", "Attendez quelques secondes.", "Wait a few seconds, then send."],
  chatClosed: ["أُغلقت التعليقات الآن.", "Les commentaires sont fermés.", "Comments are closed now."],
  muted: ["أوقف المقدّم تعليقاتك في هذه المسابقة.", "L'animateur a bloqué vos commentaires pour ce quiz.", "The presenter has stopped your comments in this quiz."],
  noLinks: ["الروابط غير مسموحة هنا.", "Les liens ne sont pas autorisés ici.", "Links are not allowed here."],
  report: ["أبلغ المقدّم", "Signaler à l'animateur", "Report to the presenter"],
  reported: ["وصل البلاغ إلى المقدّم.", "L'animateur est prévenu.", "The presenter has been told."],
  hide: ["أخفِ تعليقاته", "Masquer ses commentaires", "Hide their comments"],
  voteTitle: ["ما موضوع المسابقة؟", "Quel sera le thème du quiz ?", "What should the quiz be about?"],
  voteHint: ["صوّت، ويمكنك تغيير رأيك قبل البداية.", "Votez. Vous pouvez changer d'avis avant le début.", "Vote. You can change your mind before it starts."],
  voteClosed: ["أُغلق التصويت.", "Le vote est terminé.", "Voting is closed."],
  votes: ["عدد الأصوات: {n}", "Votes : {n}", "Votes: {n}"],
  topicIs: ["الموضوع: {n}", "Thème : {n}", "Topic: {n}"],
  entryCloses: ["تُغلق المشاركة بعد", "Fin des inscriptions dans", "Entry closes in"],
  entryOpen: ["المشاركة مفتوحة، ادخل قبل إغلاقها.", "Les inscriptions sont ouvertes, entrez avant la fin.", "Entry is open. Come in before it closes."],
  entryIn: ["أُغلقت المشاركة، وأنت بين المتسابقين.", "Inscriptions closes, et vous jouez.", "Entry is closed, and you are playing."],
  entryLate: ["أُغلقت المشاركة. تتابع الأسئلة وتعلّق، دون إجابة.", "Inscriptions closes. Vous pouvez suivre et commenter, sans répondre.", "Entry is closed. You can watch and comment, but not answer."],
  entryClosed: ["أُغلقت المشاركة، ويمكنك المتابعة والتعليق.", "Inscriptions closes. Vous pouvez encore suivre et commenter.", "Entry is closed. You can still watch and comment."],
  watch: ["تابع المسابقة", "Suivre le quiz", "Watch the quiz"],
  watcher: ["متفرّج", "Spectateur", "Watching"],
  watchNote: ["الإجابة لمن دخل قبل إغلاق المشاركة.", "Seuls ceux entrés à temps peuvent répondre.", "Only those who entered in time can answer."],
  rightIs: ["الإجابة الصحيحة", "La bonne réponse", "The right answer"],
  fail: ["تعذّر الاتصال، حاول مجدداً.", "Connexion impossible, réessayez.", "Couldn't connect, please try again."],
};
const tr = (k, v = {}) => L[k][{ ar: 0, fr: 1, en: 2 }[lang] ?? 0].replace(/\{(\w)\}/g, (_, x) => v[x] ?? "");
const nf = new Intl.NumberFormat(lang === "ar" ? "ar-DZ" : lang === "fr" ? "fr-FR" : "en-US");
const KEYS = lang === "ar" ? ["أ", "ب", "ج", "د"] : ["A", "B", "C", "D"];

document.title = tr("title");
const hub = document.getElementById("hub");
const studio = document.getElementById("studio");
const userP = getUser();

/* ------------------------------------------------------------------ */
/* Talking to the contest server                                         */
/* ------------------------------------------------------------------ */

let token = null; // the contest server's own token, once it knows us

async function credential(fresh) {
  if (token && !fresh) return token;
  token = null;
  if (!(await userP)) return null;
  return (await api("/account/jwts", { method: "POST", body: {} })).jwt;
}

async function call(path, { method = "GET", body, auth = true } = {}, again = false) {
  const headers = {};
  if (body) headers["Content-Type"] = "application/json";
  if (auth) headers.Authorization = `Bearer ${await credential(again)}`;
  const res = await fetch(BASE + path, { method, headers, body: body && JSON.stringify(body) });
  if (res.status === 401 && auth && !again) return call(path, { method, body, auth }, true);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || res.status), { code: data.error });
  if (data.token) token = data.token;
  return data;
}

/* ------------------------------------------------------------------ */
/* The hub: next contest, points, rewards                                */
/* ------------------------------------------------------------------ */

let hubTimer = null;

async function renderHub() {
  clearInterval(hubTimer);
  studio.hidden = true;
  document.body.classList.remove("in-studio");
  hub.innerHTML = `<div class="hub"><section class="hub-hero" id="hero"><div class="hub-top"><h1>${tr("title")}</h1><p>${tr("how1")}</p></div></section>
    <section id="pts"></section><section id="rw"></section><section id="tp"></section></div>`;
  drawHero();
  hubTimer = setInterval(() => { if (!document.hidden) drawHero(); }, 10000);
  const user = await userP;
  if (user) drawRewards();
  call("/top", { auth: false }).then(({ top }) => {
    if (!top.length) return;
    document.getElementById("tp").innerHTML = `<h2>${tr("topAll")}</h2><ol class="hub-list">${top.slice(0, 20).map((r) =>
      `<li><span>${nf.format(r.rank)}</span><span dir="auto">${esc(r.name)}</span><span class="p">${nf.format(r.points)}</span></li>`).join("")}</ol>`;
  }).catch(() => {});
}

// 151000 ms -> 2:31
const mmss = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

// Whether coming in now still means playing.
let entryEnds = 0; // by this device's clock; 0 while no countdown runs
function entryLine() {
  const el = document.getElementById("entry");
  if (!el) return;
  const left = Math.max(0, entryEnds - Date.now()), go = document.getElementById("enter");
  el.innerHTML = !entryEnds ? tr("entryOpen") : left ? `${tr("entryCloses")} <bdi>${mmss(left)}</bdi>` : tr("entryClosed");
  if (entryEnds && !left && go?.dataset.in) go.textContent = tr("watch");
}
setInterval(entryLine, 250);

let heroKey = "", myTopic = null, voteCounts = null;

async function drawHero() {
  let s;
  try { s = await call("/now", { auth: false }); } catch { return; }
  const user = await userP, hero = document.getElementById("hero");
  if (!hero) return;
  const v = s.live ? null : s.vote;
  if (v && user && myTopic?.game !== v.id) {
    myTopic = { game: v.id, topic: "" };
    try { myTopic.topic = (await call(`/vote/${encodeURIComponent(v.id)}`)).topic; } catch {}
  }
  const mine = v && myTopic?.topic ? v.topics.indexOf(myTopic.topic) : -1;
  if (v && voteCounts) v.counts = voteCounts;
  voteCounts = null;
  entryEnds = s.live?.entryAt ? s.live.entryAt - s.now + Date.now() : 0;
  entryLine();
  const key = JSON.stringify([s.live, s.next, v, mine]);
  if (key === heroKey && hero.dataset.k) return; // nothing moved: leave the page alone
  heroKey = hero.dataset.k = key;
  const join = (label) => `<button class="key" id="enter">${label}</button>`;
  const when = (at) => new Intl.DateTimeFormat(lang === "ar" ? "ar-DZ" : lang === "fr" ? "fr-FR" : "en-GB", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(at));
  let top;
  if (s.live) top = `<h1>${tr("onAir")}</h1><p dir="auto">${esc(s.live.title)}</p><p><b id="entry"></b></p>${s.live.online > 1 ? `<p>${tr("onAirP", { n: nf.format(s.live.online) })}</p>` : ""}${join(tr(user ? "enter" : "signInPlay"))}`;
  else top = `${s.next ? `<p>${tr("next")}</p><h1 dir="auto">${esc(s.next.title)}</h1><p><b>${esc(when(s.next.startsAt))}</b></p>${s.next.startsAt > s.now && pushState() !== "granted" ? `<a class="hub-cal" href="${BASE}/next.ics">${tr("toCalendar")}</a><p class="hub-calwhy">${tr("toCalendarWhy")}</p>` : ""}` : `<h1>${tr("title")}</h1>${v ? "" : `<p>${tr("soon")}</p>`}`}
    ${v ? `<h2>${tr("voteTitle")}</h2><p>${tr("voteHint")}</p>${voteList(v, mine < 0 ? null : mine)}${mine < 0 ? "" : `<p>${tr("votes", { n: nf.format(v.counts.reduce((a, b) => a + b, 0)) })}</p>`}` : ""}${user ? "" : join(tr("signInPlay"))}`;
  hero.innerHTML = `<div class="hub-top">${top}</div><div class="hub-rind"><svg class="s-curve" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="c" d="M0 0Q50 156 100 0V100H0Z"/><path class="g" d="M0 22Q50 178 100 22V101H0Z"/></svg><p>${tr("how1")}</p><p>${tr("rules")} ${tr("rulesReturn")}</p></div>`;
  const signIn = () => { location.href = "/account.html?next=/quiz.html"; };
  const go = document.getElementById("enter");
  if (go && s.live && user) go.dataset.in = 1;
  entryLine();
  if (go) go.onclick = () => (user ? enter() : signIn());
  for (const b of hero.querySelectorAll("[data-v]")) {
    b.onclick = async () => {
      if (!user) return signIn();
      const topic = v.topics[Number(b.dataset.v)];
      if (topic === myTopic?.topic) return;
      try { voteCounts = (await castVote(v.id, topic)).counts; myTopic = { game: v.id, topic }; }
      catch (e) { toast(tr(e.code === "vote_closed" ? "voteClosed" : "fail")); }
      drawHero();
    };
  }
}

async function drawRewards() {
  const pts = document.getElementById("pts"), rw = document.getElementById("rw");
  let me, r;
  try { me = await call("/me"); r = await call("/rewards"); }
  catch { rw.innerHTML = `<p class="muted">${tr("fail")}</p>`; return; }
  pts.innerHTML = `<div class="hub-pts"><div><span class="muted">${tr("myPoints")}</span><b>${nf.format(r.balance)}</b></div>
    ${me.wallet.rank ? `<span class="muted">${tr("rankAll", { n: nf.format(me.wallet.rank) })}</span>` : ""}</div>`;
  const item = (kind, id, title, sub, cost, owned, art, p = {}) => {
    const short = Math.max(0, cost - r.balance);
    return `<div class="rw-i">${art}<div><h3 dir="auto">${esc(title)}</h3><span class="muted">${nf.format(cost)} ${tr("points")}${sub ? ` · ${sub}` : ""}</span>
      ${owned ? "" : short ? `<div class="rw-bar"><i style="width:${Math.min(100, (r.balance / cost) * 100)}%"></i></div><small class="muted">${tr("missing", { n: nf.format(short) })}</small>` : ""}</div>
      ${owned ? `<span class="muted">${p.waiting ? tr("prizeWaiting") : `✓ ${tr("owned")}`}</span>` : short ? "" : `<button class="btn btn-primary btn-sm" data-kind="${kind}" data-id="${esc(id)}" data-cost="${cost}">${tr("open")}</button>`}
      ${p.kind === "thing" && !owned && !short ? `<label class="rw-c" hidden>${tr("contactAsk")}<input maxlength="200" dir="auto" autocomplete="tel"><small class="muted">${tr("contactOnly")}</small></label>` : ""}</div>`;
  };
  rw.innerHTML = `<h2>${tr("rewards")}</h2><div class="rw">${(r.prizes || []).map((p) => item("prize", p.id, p.name,
    [esc(p.note), p.kind === "audiobook" ? tr("androidOnly") : "", p.left > 0 && !p.owned ? tr("leftOver", { n: nf.format(p.left) }) : ""].filter(Boolean).join(" · "), p.cost, p.owned,
    p.picture ? `<img src="${BASE}/prizes/${esc(p.picture)}" alt="" loading="lazy">` : `<span class="ph"></span>`, p)).join("")}
    ${r.books.map((b) => item("book", b.id, b.title, "", b.cost, b.owned,
    b.cover ? `<img src="${coverUrl(b.cover, 120)}" alt="" loading="lazy">` : `<span class="ph"></span>`)).join("")}
    ${r.widget.cost ? item("widget", "", tr("widget"), tr("androidOnly"), r.widget.cost, r.widget.owned, `<span class="ph">${ICON.phone}</span>`) : ""}</div>`;
  for (const b of rw.querySelectorAll("button[data-kind]")) {
    const ask = b.parentElement.querySelector(".rw-c");
    b.onclick = async () => {
      if (ask && ask.hidden) { ask.hidden = false; ask.querySelector("input").focus(); return; }
      const contact = ask ? ask.querySelector("input").value.trim() : "";
      if (ask && contact.length < 6) { toast(tr("contactShort")); return; }
      if (!b.dataset.sure) { // points are earned over weeks: one tap must not spend them
        b.dataset.sure = 1;
        b.textContent = tr("sure", { n: nf.format(b.dataset.cost) });
        setTimeout(() => { if (b.isConnected && !b.disabled) { delete b.dataset.sure; b.textContent = tr("open"); } }, 4000);
        return;
      }
      b.disabled = true;
      try {
        const x = await call("/redeem", { method: "POST", body: { kind: b.dataset.kind, book: b.dataset.id, cost: Number(b.dataset.cost), ...(contact && { contact }) } });
        toast(tr({ done: "got", pending: "gotSoon", refunded: "gaveBack", waiting: "willReach" }[x.status]));
      } catch (e) { toast(tr({ price_changed: "priceMoved", prize_gone: "prizeGone", need_contact: "contactShort", already_owned: "alreadyHave", already_redeemed: "alreadyHave" }[e.code] || "fail")); }
      drawRewards();
    };
  }
}

/* ------------------------------------------------------------------ */
/* The studio                                                            */
/* ------------------------------------------------------------------ */

// Drawn from the Ahmar logo, the same as in the app: red flesh for the stage,
// green rind for the audience, seeds for the questions, the bookmark for the
// clock. The rind rises with the comments and drops when a question comes up.

let ws = null, inside = false, retry = 0, retryTimer = null;
let state = null, me = null;
let offset = 0, bestRtt = Infinity; // server clock minus ours
let tapped = null;                  // { q, c, ms, r }: the latest tap on the question on screen
let drawn = "", scene = "";
let chat = [], results = {}, rankBefore = null;

const serverNow = () => Date.now() + offset;
const still = matchMedia("(prefers-reduced-motion: reduce)");
const $ = (id) => document.getElementById(id);
const REACT = ["👏", "🍓", "🥦", "🍉"]; // clapping, and the fruit the app reacts with
const SEED = "M0-10C3.2-3.5 3.2 5.8 0 10C-3.2 5.8-3.2-3.5 0-10Z";
const seed = (cls = "", attr = "") => `<svg class="seed ${cls}" viewBox="-4 -11 8 22" aria-hidden="true" ${attr}><path d="${SEED}"/></svg>`;

// The joker: a slice of the same watermelon. Used, it has a bite out of it for
// each answer it took away.
const wedge = (r) => { const x = r * Math.sin(.56), y = 2 + r * Math.cos(.56); return `M50 2L${50 + x} ${y}A${r} ${r} 0 0 1 ${50 - x} ${y}Z`; };
let bites = 0;
const slice = (cls = "", bitten = false) => {
  const id = `bite${++bites}`;
  return `<svg class="slice ${cls}" viewBox="0 0 100 100" aria-hidden="true">${bitten ? `<mask id="${id}"><rect x="-10" y="-10" width="120" height="120" fill="#fff"/><circle cx="78" cy="41" r="19"/><circle cx="13" cy="54" r="19"/></mask>` : ""}
    <g ${bitten ? `mask="url(#${id})"` : ""}><path class="o" d="${wedge(96)}"/><path class="g" d="${wedge(96)}"/><path class="c" d="${wedge(84.5)}"/><path class="r" d="${wedge(77.8)}"/>
    ${[[0, .36], [-.24, .6], [.24, .6], [0, .68]].map(([a, f]) => `<path class="s" transform="translate(${50 + Math.sin(a) * 96 * f} ${2 + Math.cos(a) * 96 * f}) rotate(${-a * 57.3}) scale(.62)" d="${SEED}"/>`).join("")}</g></svg>`;
};

const face = (big) => {
  const src = state?.image || "/assets/logo-192.png";
  const seeds = Array.from({ length: 11 }, (_, i) =>
    `<g transform="rotate(${(i * 360) / 11}) translate(0 -43)"><path d="${SEED}" style="--k:${(0.55 + 0.45 * Math.abs(Math.sin(i * 2.4 + 1))).toFixed(2)}"/></g>`).join("");
  return `<div class="s-face${big ? " big" : ""}"><svg viewBox="-50 -50 100 100" aria-hidden="true">${seeds}</svg><img src="${esc(src)}" alt="" onerror="this.onerror=null;this.src='/assets/logo-192.png'"></div>`;
};

let hidden = new Set();
try { hidden = new Set(JSON.parse(localStorage.getItem("quiz_hidden_people") || "[]")); } catch {}

function enter() {
  if (inside) return;
  inside = true;
  clearInterval(hubTimer);
  state = me = tapped = rankBefore = settled = null;
  jokerSent = repick = false;
  wantSide = null;
  drawn = scene = "";
  chat = [];
  results = {};
  studio.hidden = false;
  document.body.classList.add("in-studio");
  studio.className = "studio";
  studio.innerHTML = `<div class="s-top"><div id="s-face"></div>
      <div class="s-host"><b id="s-name" dir="auto"></b><small id="s-count"></small></div>
      <div id="s-joker" role="img" aria-label="${tr("joker")}" hidden>${slice()}</div><div class="s-score" id="s-score" hidden><b id="s-pts">0</b><small id="s-rank"></small></div>
      <button class="s-out" id="s-out">${tr("leave")}</button></div>
    <div class="s-seeds" id="s-seeds" role="img"></div>
    <div class="s-net" id="s-net" role="status" hidden>${tr("reconnect")}</div><div class="s-net" id="s-check" role="status" hidden>${tr("checking")}</div>
    <div class="s-entry" id="s-entry" hidden></div>
    <button class="s-net s-sound" id="s-sound" hidden></button>
    <div class="s-stage"><div class="s-body" id="s-body"><div class="spinner" style="margin:auto"></div></div></div>
    <div class="s-floats" id="s-floats" aria-hidden="true"></div>
    <section class="s-rind" id="s-rind"><svg class="s-curve" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="c" d="M0 0Q50 156 100 0V100H0Z"/><path class="g" d="M0 22Q50 178 100 22V101H0Z"/></svg>
      <p class="s-crowd" id="s-crowd"></p>
      <div class="s-chat" id="s-chat"><p class="c-quiet" id="c-quiet">${tr("quiet")}</p><ol class="c-list" id="c-list" aria-live="polite"></ol>
        <p class="c-why" id="c-why" role="status" hidden></p>
        <form class="c-form" id="c-form"><div class="c-react">${REACT.map((e, i) => `<button type="button" data-r="${i}">${e}</button>`).join("")}</div>
          <div class="c-field"><input id="c-text" maxlength="200" autocomplete="off" enterkeyhint="send" placeholder="${tr("sayHint")}" aria-label="${tr("sayHint")}"><button id="c-send">${tr("send")}</button></div></form></div></section>`;
  const out = $("s-out");
  out.onclick = () => {
    if (!state || state.phase === "finished" || out.dataset.sure) return exit();
    out.dataset.sure = 1;
    out.textContent = tr("leaveSure");
    setTimeout(() => { if (out.isConnected) { delete out.dataset.sure; out.textContent = tr("leave"); } }, 3000);
  };
  $("c-form").onsubmit = (e) => { e.preventDefault(); say(); };
  for (const b of studio.querySelectorAll("[data-r]")) b.onclick = () => react(Number(b.dataset.r));
  fit();
  unlockAudio(); // inside the tap, or iPhone Safari stays silent
  held = "";
  film.want = film.key = "";
  studio.append(film.box);
  film.unlock();
  connect();
  wake();
}

function exit() {
  inside = false;
  clearTimeout(retryTimer);
  ws?.close();
  ws = null;
  hush();
  film.stop();
  try { if (navigator.audioSession) navigator.audioSession.type = "auto"; } catch {}
  lamp?.release().catch(() => {});
  lamp = null;
  renderHub();
}

// iPhone Safari lays the keyboard over the page: stay inside what is visible,
// or the comment box ends up behind it.
function fit() {
  const v = window.visualViewport;
  if (!v || !inside) return;
  studio.style.height = `${v.height}px`;
  studio.style.transform = v.offsetTop ? `translateY(${v.offsetTop}px)` : "";
  studio.classList.toggle("typing", innerHeight - v.height > 120 || (v.height < 420 && document.activeElement === $("c-text")));
}
window.visualViewport?.addEventListener("resize", fit);
window.visualViewport?.addEventListener("scroll", fit);

async function connect(fresh = false) {
  if (!inside) return;
  let cred = null;
  try { cred = await credential(fresh); } catch { return again(); }
  if (!inside) return;
  const s = ws = new WebSocket(BASE.replace(/^http/, "ws") + "/ws");
  let pings = null, beat = null;
  // A dead line can keep a new connection waiting for a minute.
  const slow = setTimeout(() => { if (s === ws && s.readyState === 0) { s.onclose = null; s.close(); again(); } }, state && hurry() ? 4000 : 12000);
  s.onopen = () => {
    clearTimeout(slow);
    heardAt = askedAt = performance.now();
    s.send(JSON.stringify({ t: "hello", token: cred || "" }));
    bestRtt = Infinity;
    const ping = () => s.readyState === 1 && s.send(JSON.stringify({ t: "ping", at: Date.now() }));
    let n = 0;
    pings = setInterval(() => { ping(); if (++n >= 5) clearInterval(pings); }, 350);
    beat = setInterval(ping, 20000);
  };
  s.onmessage = (e) => { if (s === ws) { heardAt = performance.now(); hear(JSON.parse(e.data)); } };
  s.onclose = () => {
    clearTimeout(slow);
    clearInterval(pings); clearInterval(beat);
    if (s === ws && inside) again();
  };
}

/* On a phone line that died without a word a tap goes nowhere. While a question
   runs the server is asked all the time, and a silence, or a tap nobody
   confirms, opens a new connection long before the time is up. */
let heardAt = 0, askedAt = 0, tapAt = 0, renewedAt = -9999, renewals = 0, denied = 0, held = "";
const hurry = () => Boolean(state) && (["ready", "open"].includes(stage()) || sending());
function renew(fresh = false) {
  renewals++;
  renewedAt = performance.now();
  if (ws) { ws.onclose = null; ws.close(); }
  clearTimeout(retryTimer);
  connect(fresh);
}
setInterval(() => {
  if (!inside || ws?.readyState !== 1 || !hurry()) return;
  const now = performance.now();
  if (now - askedAt > 1200) { askedAt = now; send({ t: "ping", at: Date.now() }); }
  if (!(sending() && now - tapAt > 1500) && now - heardAt < 3500) return;
  if (renewals < 4 && now - renewedAt > 2500) renew();
}, 100);

const send = (m) => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };

function again() {
  $("s-net").hidden = false;
  clearTimeout(retryTimer);
  // Spread out: if the server restarted, everyone is doing this at once.
  retryTimer = setTimeout(connect, Math.min(hurry() ? 700 : 8000, 400 * 2 ** retry++) * (0.5 + Math.random()));
}

// A phone coming back from a call or the lock screen should not wait for its
// dead connection to notice.
document.addEventListener("visibilitychange", () => {
  if (document.hidden || !inside) return;
  wake();
  // The phone also stopped the sounds, the voice and the film.
  unlockAudio();
  for (const a of audioEls.values()) a.el.play().catch(() => blocked(a.el));
  film.resume();
  if (!ws || ws.readyState > 1) { clearTimeout(retryTimer); retry = 0; connect(); return; }
  // It may only look alive: no answer in 2 seconds means a new one.
  const asked = performance.now(), was = ws;
  send({ t: "ping", at: Date.now() });
  setTimeout(() => {
    if (!inside || ws !== was || heardAt >= asked) return;
    was.onclose = null; was.close();
    clearTimeout(retryTimer); connect();
  }, 2000);
});

function hear(m) {
  switch (m.t) {
    case "auth":
      if (m.ok) { token = m.token; denied = 0; $("s-check").hidden = true; }
      else if (token) { ws.onclose = null; ws.close(); connect(true); }
      else {
        // Signed in, but the check failed. Staying like this would leave keys
        // that press and answers that are refused.
        $("s-check").hidden = false;
        clearTimeout(retryTimer);
        retryTimer = setTimeout(() => { ws.onclose = null; ws.close(); connect(true); }, Math.min(8000, 1500 * 2 ** denied++));
      }
      break;
    case "pong": {
      const rtt = Date.now() - m.at;
      if (rtt <= bestRtt + 20) { bestRtt = Math.min(bestRtt, rtt); offset = m.now + rtt / 2 - Date.now(); }
      break;
    }
    case "state":
      retry = 0;
      $("s-net").hidden = true;
      if (bestRtt === Infinity) offset = m.now - Date.now();
      if (state && (state.game !== m.game || state.q?.i !== m.q?.i)) { tapped = null; jokerSent = false; renewals = 0; if (me) me.choice = me.gained = me.cut = undefined; }
      if (state && state.game !== m.game) { results = {}; rankBefore = null; }
      state = m;
      if (m.teams && audioCtx) loadSounds(audioCtx);
      if (!m.chat) { chat = []; drawChat(); }
      draw();
      // At the end the voice stays: the presenter is still saying goodbye.
      if (m.channel && m.phase !== "finished") sound(m);
      // A tap whose reply was lost with the connection is sent again.
      if (sending() && m.q?.i === tapped.q) sendTap();
      film.follow(m.ad);
      if (held && m.ad?.id === held) send({ t: "ad", x: held });
      if (jokerSent && m.phase === "open") send({ t: "joker", q: m.q.i });
      break;
    case "me":
      if (state?.q?.correct != null && m.gained != null) {
        if (me && me.gained == null) rankBefore = me.score ? me.rank : null;
        if (!state.q.void) results[state.q.n] = m.gained > 0;
      }
      settled = state?.q?.correct != null ? state.q.n : null;
      me = m;
      // A choice whose reply was lost with the connection is sent again.
      if (wantSide && m.pick && m.side !== wantSide) { me.side = wantSide; send({ t: "side", x: wantSide }); }
      draw();
      break;
    case "count":
      if (state) { state.online = m.online; state.answered = m.answered; drawCount(); }
      break;
    case "vote":
      if (state) { state.vote = m.vote; draw(); }
      break;
    case "sides":
      if (state) { state.sides = m.sides; draw(); }
      break;
    case "duel": // a fighter has answered; not yet what
      if (state?.duel) { shoves(state.duel, m.duel); state.duel = m.duel; state.answered = [...m.duel.m, ...m.duel.w].filter((f) => f.done).length; draw(); }
      break;
    case "side":
      if (m.r === "ok") { if (me) me.side = m.side; }
      else { if (me) me.side = sideBefore; toast(tr("fail")); }
      wantSide = null;
      draw();
      break;
    case "ack":
      if (m.q === state?.q?.i) {
        if (me) me.choice = m.have >= 0 ? m.have : undefined;
        // Only the reply to the latest tap settles it.
        if (tapped && m.c === tapped.c) {
          // The tap is kept and goes out again once the account is known.
          if (m.r === "sign_in" && renewals < 4) { token = null; renew(true); } else tapped.r = m.r;
        }
        draw();
      }
      break;
    case "joker":
      if (m.q === state?.q?.i && me) {
        jokerSent = false;
        if (m.r === "ok") { me.cut = m.cut; me.choice = m.have >= 0 ? m.have : undefined; }
        if (m.r === "ok" || m.r === "used") me.joker = "used";
        draw();
      }
      break;
    case "chat":
      if (m.all) chat = [];
      chat = chat.concat(m.add).filter((c) => !m.del?.includes(c.i)).slice(-120);
      drawChat();
      if (m.re) floats(m.re);
      break;
    case "said":
      said(m.r);
      break;
    case "idle":
      if (!state) toast(tr("over"));
      exit();
      break;
  }
}

/* ---- entry: whoever is in before the countdown ends plays ---- */

const watching = () => me?.in === false;
// Not playing this question: came late, or did not qualify.
const benched = () => (me?.plays ?? me?.in) === false;

function drawEntry() {
  const el = $("s-entry");
  if (!el || !state) return;
  el.hidden = state.phase !== "lobby" || !state.entryAt;
  if (el.hidden) return;
  const left = Math.max(0, state.entryAt - serverNow());
  el.className = `s-entry${left > 10000 ? "" : left || watching() ? " hot" : " in"}`;
  const html = left ? `<span>${tr("entryCloses")}</span> <b dir="ltr">${mmss(left)}</b>` : `<span>${tr(watching() ? "entryLate" : "entryIn")}</span>`;
  if (el.dataset.k !== html) { el.dataset.k = html; el.innerHTML = html; }
}
setInterval(() => { if (inside) drawEntry(); }, 250);

/* ---- the answer: it can change until time is up ---- */

const sending = () => Boolean(tapped) && tapped.r === null && ["open", "locked"].includes(state?.phase);
const choice = () => (sending() ? tapped.c : me?.choice ?? null);

function sendTap() { tapAt = performance.now(); send({ t: "answer", q: tapped.q, c: tapped.c, ms: tapped.ms }); }

function tap(c) {
  if (stage() !== "open" || benched() || c === choice() || me?.cut?.includes(c)) return;
  tapped = { q: state.q.i, c, ms: Math.round(serverNow() - state.q.openAt), r: null };
  navigator.vibrate?.(15);
  sendTap();
  draw();
}

/* ---- men against women ---- */

// The two fruits keep one canvas: the screens change around it.
let arena = null, clashAt = 0;
const CLASH = 3900; // the fruits alone, before the names come
function seat(move, winner) {
  const s = $("a-slot");
  if (!s) return;
  arena ??= new Arena({ flip: lang !== "ar", still: still.matches, sound: (n, v) => { playSound(audioCtx, n, v); if (v === 1) navigator.vibrate?.(40); } });
  s.append(arena.canvas);
  if (move === "rest") arena.rest(); else if (move) arena.play(move, winner); else arena.run();
}
// Answers come in: each one is a shove from that side.
function shoves(before, now) {
  if (!arena || !$("a-slot")) return;
  const n = (d, k) => d[k].filter((f) => f.done).length, lean = n(now, "m") - n(now, "w");
  for (const k of ["m", "w"]) if (n(now, k) > n(before, k)) arena.bump(k, lean);
}

const film = new Film({ base: `${BASE}/ads`, now: () => serverNow(), label: tr("adWord"), ask: tr("adSound"), held: (id) => { held = id; send({ t: "ad", x: id }); } });

let wantSide = null, sideBefore = "", repick = false;
const sideNames = { m: tr("men"), w: tr("women") };

function pick(x) {
  if (!me?.pick) return;
  repick = false;
  if (me.side !== x) {
    sideBefore = me.side;
    wantSide = me.side = x; // shown at once
    navigator.vibrate?.(15);
    send({ t: "side", x });
  }
  draw();
}

const picking = () => Boolean(state.teams && me?.pick && (!me.side || repick) && state.phase === "lobby");
const pickButtons = () => `<div class="pick"><button class="m" data-side="m">${fruit("m")}${tr("man")}</button><button class="w" data-side="w">${fruit("w")}${tr("woman")}</button></div>`;
// Someone who came in while a question ran is asked at the next pause.
const latePick = () => (state.teams && me?.pick && !me.side && state.phase !== "lobby" ? `<div class="pick-late"><p>${tr("pickTitle")}</p>${pickButtons()}</div>` : "");
function wirePick(body) {
  for (const b of body.querySelectorAll("[data-side]")) b.onclick = () => pick(b.dataset.side);
  $("s-repick")?.addEventListener("click", () => { repick = true; draw(); });
}

function drawPick(body) {
  body.innerHTML = `<div class="s-pick"><h1>${tr("pickTitle")}</h1><p>${tr("pickWhy")}</p>${pickButtons()}${crowds(state.sides, sideNames, nf)}</div>`;
  wirePick(body);
}

// What a duel came to, in one line.
const outcome = (d) => (d.winner ? tr(`${d.kind === "rescue" ? "rescued" : "won"}_${d.winner}`) : d.kind === "rescue" && d.of > 1 && d.n === 1 && state.phase !== "open" ? tr("tie") : "");
const champion = (d) => (d.champion ? `<div class="champ ${championSide(d)}">${fruit(championSide(d))}<div><span>${tr(`champ_${championSide(d)}`)}</span><strong dir="auto">${esc(d.champion)}</strong></div></div>` : "");

function drawDuel(body, fresh) {
  const opening = !state.duel.n;
  if (opening && fresh) {
    clashAt = performance.now();
    setTimeout(() => { drawn = ""; if (inside) draw(); }, CLASH);
  }
  if (opening && !still.matches && performance.now() - clashAt < CLASH - 20) {
    if (fresh) { body.innerHTML = `<div class="s-duel"><h1>${tr(state.duel.kind)}</h1><div class="a-slot big" id="a-slot"></div></div>`; seat("enter"); }
    return;
  }
  const d = state.duel, said = outcome(d), s = state.sides;
  const foot = d.kind === "rescue" && !d.winner && s ? { m: tr("out_m", { n: nf.format(s.mOut) }), w: tr("out_w", { n: nf.format(s.wOut) }) } : null;
  const note = d.winner ? (d.kind === "rescue" ? (d.saved ? tr(`cameBack_${d.winner}`, { n: nf.format(d.saved) }) : "") : d.byTime ? tr("byTime") : "") : me?.fights ? tr("youFight") : said ? "" : tr(`${d.kind}Why`);
  body.innerHTML = `<div class="s-duel"><h1>${said || tr(d.kind)}</h1>${note ? `<p class="${me?.fights && !d.winner ? "you" : ""}">${note}</p>` : ""}${champion(d)}${fives(d, sideNames, nf, { foot, mine: me?.fights ? me.name : null })}</div>`;
  if (d.winner && d.kind === "final" && scene !== burst.last) { burst.last = scene; burst(); }
}

/* ---- the joker: the server picks the wrong answers, this page never knows ---- */

let jokerSent = false; // the joker was asked for and the answer is on its way
const canJoker = () => stage() === "open" && !benched() && me?.joker === "ready" && !jokerSent && !state.q.last && state.q.options.length > 2;

function useJoker() {
  if (!canJoker()) return;
  jokerSent = true;
  navigator.vibrate?.(30);
  send({ t: "joker", q: state.q.i });
  draw();
}

/* ---- the talk between questions ---- */

function say() {
  const el = $("c-text"), x = el.value.trim();
  if (!x || el.dataset.busy) return;
  el.dataset.busy = 1;
  send({ t: "say", x, n: 1 });
  clearTimeout(say.t);
  say.t = setTimeout(() => said("offline"), 6000);
}

function said(r) {
  clearTimeout(say.t);
  const el = $("c-text"), why = $("c-why");
  if (!el) return;
  delete el.dataset.busy;
  if (r === "ok") el.value = "";
  why.hidden = r === "ok";
  why.textContent = r === "ok" ? "" : tr({ slow: "slow", closed: "chatClosed", muted: "muted", link: "noLinks" }[r] || "fail");
}

// Taps are sent together: an excited thumb is one message, not twenty.
const taps = [0, 0, 0, 0];
let tapTimer = null;
function react(i) {
  taps[i]++;
  tapTimer ??= setTimeout(() => {
    tapTimer = null;
    taps.forEach((n, c) => { if (n) send({ t: "react", c, n }); taps[c] = 0; });
  }, 600);
}

function floats(counts) {
  const box = $("s-floats");
  if (!box || still.matches) return;
  counts.forEach((n, i) => {
    // A crowd looks like a crowd at a dozen; more only costs frames.
    for (let k = 0; k < Math.min(n, 12) && box.childElementCount < 40; k++) {
      const s = document.createElement("span");
      s.textContent = REACT[i];
      s.style.left = `${4 + Math.random() * 86}%`;
      box.append(s);
      const h = box.clientHeight * 0.8, dx = Math.random() * 28 - 14;
      s.animate([{ transform: "translate(0, 0)", opacity: 0 }, { opacity: 1, offset: 0.08 }, { transform: `translate(${dx}px, ${-h * 0.7}px)`, opacity: 1, offset: 0.7 }, { transform: `translate(${-dx}px, ${-h}px)`, opacity: 0 }],
        { duration: 1900 + Math.random() * 900, delay: Math.random() * 450, fill: "backwards" }).onfinish = () => s.remove();
    }
  });
}

function drawChat() {
  const list = $("c-list");
  if (!list) return;
  const shown = chat.filter((c) => !hidden.has(c.u));
  $("c-quiet").hidden = shown.length > 0;
  const low = list.scrollHeight - list.scrollTop - list.clientHeight < 60;
  const keep = new Set(shown.map((c) => String(c.i)));
  for (const li of [...list.children]) if (!keep.has(li.dataset.i)) li.remove();
  const have = new Set([...list.children].map((li) => li.dataset.i));
  for (const c of shown) {
    if (have.has(String(c.i))) continue;
    const mine = c.u && c.u === me?.as;
    const li = document.createElement("li");
    li.dataset.i = c.i;
    if (c.h) li.className = "h";
    const name = mine ? tr("you") : c.h ? `${c.n} (${tr("presenter")})` : c.n;
    li.innerHTML = `${mine || c.h ? `<b dir="auto">${esc(name)}</b>` : `<button class="who" dir="auto">${esc(name)}</button>`} <span>${esc(c.x)}</span>`;
    li.querySelector(".who")?.addEventListener("click", () => about(li, c));
    list.append(li);
  }
  if (low) list.scrollTop = list.scrollHeight;
}

// Pressing a name offers what can be done about them.
function about(li, c) {
  const open = li.querySelector(".act");
  if (open) return open.remove();
  const p = document.createElement("div");
  p.className = "act";
  p.innerHTML = `<button>${tr("report")}</button><button>${tr("hide")}</button>`;
  const [flag, hide] = p.children;
  flag.onclick = () => { send({ t: "flag", c: c.i }); p.remove(); toast(tr("reported")); };
  hide.onclick = () => {
    hidden.add(c.u);
    try { localStorage.setItem("quiz_hidden_people", JSON.stringify([...hidden])); } catch {}
    drawChat();
  };
  li.append(p);
  p.scrollIntoView({ block: "nearest" });
}

/* ---- drawing ---- */

function drawCount() {
  if (!$("s-count") || !state) return;
  const st = stage(), n = tr("online", { n: nf.format(state.online) });
  $("s-count").textContent = n;
  // In the question that brings people back they are playing too.
  const out = state.q?.return || state.q?.duel ? 0 : outside();
  $("s-crowd").textContent = st === "open" || st === "locked" ? tr("answeredOf", { n: nf.format(state.answered), m: nf.format(state.able ?? state.players) }) + (out ? `\u2003${tr("outNow", { n: nf.format(out) })}` : "") : n;
}

// What part of the question's life this screen is in, by the server's clock.
function stage() {
  if (state.phase !== "open") return state.phase;
  const now = serverNow();
  return now < state.q.openAt ? "ready" : now < state.q.closeAt ? "open" : "locked";
}

// A number that rolls from what it was to what it is.
function roll(el, to) {
  const from = Number(el.dataset.v || to);
  el.dataset.v = to;
  if (from === to || still.matches) { el.textContent = nf.format(to); return; }
  const t0 = performance.now();
  const step = (t) => {
    if (Number(el.dataset.v) !== to || !el.isConnected) return;
    const k = Math.min(1, (t - t0) / 900);
    el.textContent = nf.format(Math.round(from + (to - from) * (1 - (1 - k) ** 3)));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function draw() {
  if (!state) return;
  const st = stage(), q = state.q, lobby = st === "lobby";
  const asking = ["ready", "open", "locked"].includes(st), duel = st === "finished" ? null : state.duel;
  $("s-name").textContent = state.host || state.title;
  const f = $("s-face"), fkey = lobby ? "" : state.image || "logo";
  if (f.dataset.k !== fkey) { f.dataset.k = fkey; f.innerHTML = lobby ? "" : face(false); }
  drawCount();
  drawEntry();
  const sh = JSON.stringify([state.total, state.played, asking && !q?.duel, results, lobby]);
  if ($("s-seeds").dataset.k !== sh) {
    $("s-seeds").dataset.k = sh;
    $("s-seeds").hidden = lobby;
    $("s-seeds").setAttribute("aria-label", tr("question", { n: state.played, m: state.total }));
    $("s-seeds").innerHTML = Array.from({ length: state.total }, (_, i) => {
      const n = i + 1, now = asking && !q?.duel && n === state.played;
      return seed(n > state.played ? "" : now ? "now" : results[n] ? "ok" : "no");
    }).join("");
  }
  if (me && !lobby) {
    $("s-score").hidden = false;
    $("s-pts").hidden = watching();
    if (!watching()) roll($("s-pts"), me.score);
    $("s-rank").textContent = watching() ? tr("watcher") : me.score ? tr("rankN", { n: nf.format(me.rank) }) : tr("score");
  }
  $("s-joker").hidden = lobby || me?.joker !== "ready";
  const talk = Boolean(state.chat) && !asking;
  studio.classList.toggle("told", talk && (deciding() || Boolean(duel)));
  studio.classList.toggle("fell", fallen());
  studio.classList.toggle("dark", Boolean(duel) || picking());
  if (studio.classList.contains("talk") !== talk) {
    studio.classList.toggle("talk", talk);
    if (!talk) $("c-text").blur();
    $("c-why").hidden = true;
    if (!still.matches) $("s-rind").animate([{ transform: `translateY(${talk ? 60 : 40}%)` }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.2, .8, .2, 1)" });
  }

  const mine = choice();
  const next = picking() ? "pick" : st === "board" && duel ? `duel${duel.kind}${duel.n}${duel.winner || ""}` : ["open", "locked"].includes(st) ? `ask${q.i}` : fallen() ? `fall${q.i}` : ["ready", "reveal"].includes(st) ? st + q.i : st;
  const key = JSON.stringify([next, st, state.teams && [me?.side, me?.pick, me?.fights, me?.saved, me?.champion, repick, lobby ? state.sides : 0, state.duel], mine, watching(), benched(), me?.place, me?.joker, me?.cut, canJoker(), deciding() && [state.through, state.back, state.players], tapped?.r, me?.gained, q?.correct, q?.void, lobby ? [state.vote, state.topic, me?.vote, state.title] : 0,
    ["board", "finished"].includes(st) ? [state.board, me?.score, me?.rank, me?.balance] : 0]);
  if (key === drawn) return;
  drawn = key;
  const body = $("s-body"), fresh = next !== scene;
  scene = next;
  if (fresh) {
    body.parentElement.scrollTop = 0;
    body.classList.remove("in");
    void body.offsetWidth; // so the entrance plays again
    body.classList.add("in");
  }
  body.classList.toggle("ask", next.startsWith("ask"));
  if (picking()) drawPick(body);
  else if (lobby) drawLobby(body);
  else if (st === "board" && duel) drawDuel(body, fresh);
  else if (st === "ready" && q.duel) { body.innerHTML = `<div class="s-ready duel"><p>${q.duel === "final" ? tr("final") : tr(duel?.n > 1 ? "rescueQ2" : "rescueQ")}</p><div class="a-slot big" id="a-slot"></div><p>${me?.fights ? tr("youFight") : q.duel === "final" && duel ? tr("question", { n: nf.format(duel.n), m: nf.format(duel.of) }) : tr("rescueWhy")}</p></div>`; seat(fresh && "start"); }
  else if (st === "ready") body.innerHTML = `<div class="s-ready"><p>${tr(q.return ? "returnQuestion" : q.last ? "lastQuestion" : "questionWord")}</p><b>${nf.format(q.n)}</b><p>${nf.format(q.points)} ${tr("points")}</p>${q.return && me?.place === "out" ? `<small>${tr("returnNote")}</small>` : ""}</div>`;
  else if (next.startsWith("ask")) drawQuestion(body, st, q, mine, fresh);
  else if (fallen()) drawFall(body);
  else if (st === "reveal") drawReveal(body, q, fresh);
  else drawBoard(body, st);
}

function voteList(v, mine, chosen = "") {
  const total = v.counts.reduce((a, b) => a + b, 0), open = v.open !== false;
  return `<div class="v-list">${v.topics.map((x, i) => {
    const picked = chosen ? x === chosen : i === mine, show = mine != null || !open;
    const pc = total ? Math.round((v.counts[i] / total) * 100) : 0;
    return `<button class="key v-key${picked ? " picked" : ""}" data-v="${i}" aria-pressed="${picked}" ${open ? "" : "disabled"}>${show ? `<i style="--w:${pc / 100}"></i>` : ""}<span dir="auto">${esc(x)}</span>${show ? `<b dir="ltr">${pc}%</b>` : ""}</button>`;
  }).join("")}</div>`;
}

const castVote = (game, topic) => call(`/vote/${encodeURIComponent(game)}`, { method: "POST", body: { topic } });

function drawLobby(body) {
  const v = state.vote;
  body.innerHTML = `<div class="s-lobby">${face(!v && !state.teams)}<h1 dir="auto">${v?.open ? tr("voteTitle") : esc(state.title)}</h1>
    <p>${v ? (v.open ? tr("voteHint") : tr("topicIs", { n: esc(state.topic) })) : tr("waitP")}</p>${!v && state.cuts ? `<p class="s-rules">${tr("rules")}${state.returns ? ` ${tr("rulesReturn")}` : ""}</p>` : ""}${v ? voteList(v, me?.vote, state.topic) : ""}${state.teams ? `<div class="s-sides">${crowds(state.sides, sideNames, nf)}${me?.side ? `<p>${tr(`mySide_${me.side}`)}${me.pick ? `<button id="s-repick">${tr("change")}</button>` : ""}</p>` : ""}</div>` : ""}</div>`;
  wirePick(body);
  for (const b of body.querySelectorAll("[data-v]:not([disabled])")) {
    b.onclick = async () => {
      const i = Number(b.dataset.v), before = me?.vote;
      if (!me || i === before) return;
      me.vote = i; // shown at once; the counts follow
      draw();
      try { const r = await castVote(state.game, v.topics[i]); if (state?.vote) { state.vote.counts = r.counts; draw(); } }
      catch { me.vote = before; draw(); toast(tr("fail")); }
    };
  }
}

const textSize = (s) => (s.length <= 45 ? 34 : s.length <= 95 ? 28 : s.length <= 170 ? 23 : 19);

function drawQuestion(body, st, q, mine, fresh) {
  if (fresh) {
    body.innerHTML = `<div class="q-top"><h2 dir="auto" style="--fs:${textSize(q.text)}px">${esc(q.text)}</h2>
        <div class="q-ribbon" id="clock" role="timer"><i></i><span></span></div></div>${q.duel ? `<div class="a-slot" id="a-slot"></div>` : ""}<div id="q-duel"></div>
      <div class="q-opts"><button class="key j-key" id="j-key" hidden>${slice()}<span>${tr(q.options.length > 3 ? "jokerUse" : "jokerUse1")}</span></button>${q.options.map((o, i) => `<button class="key" data-i="${i}"><b>${KEYS[i]}</b><span dir="auto">${esc(o)}</span></button>`).join("")}<p class="s-note" id="s-note" role="status"></p></div>`;
    for (const b of body.querySelectorAll("[data-i]")) {
      b.onclick = () => tap(Number(b.dataset.i));
      // As the finger lands, not when it lifts: a thumb that slides, or lifts
      // after the bell, still counts. Where the page scrolls it may mean that.
      b.onpointerdown = () => { const p = body.parentElement; if (p.scrollHeight <= p.clientHeight + 1) tap(Number(b.dataset.i)); };
    }
    $("j-key").onclick = useJoker;
    seat("rest");
  }
  if (q.duel && state.duel) $("q-duel").innerHTML = lamps(state.duel, sideNames);
  const open = st === "open" && !benched(), cut = me?.cut || [];
  $("j-key").hidden = !canJoker();
  for (const b of body.querySelectorAll("[data-i]")) {
    const on = Number(b.dataset.i) === mine;
    b.classList.toggle("picked", on);
    b.setAttribute("aria-pressed", on);
    // What the joker took keeps its place, so nothing moves under the thumb.
    const gone = cut.includes(Number(b.dataset.i));
    if (gone && !b.classList.contains("gone")) { b.classList.add("gone"); b.querySelector("b").innerHTML = slice("", true); }
    b.disabled = !open || gone;
  }
  const late = tapped && ["closed", "early"].includes(tapped.r);
  const back = state.returns || 0;
  $("s-note").textContent = q.duel && benched() ? tr("cheer") : benched() && !watching() ? (back > q.n ? tr("chance", { n: nf.format(back) }) : tr("outForGood"))
    : tr(watching() ? "watchNote" : late ? (mine == null ? "tooLate" : "lateChange") : sending() ? "sending" : !open ? (mine == null ? "missed" : "locked") : mine == null ? (me?.place === "out" ? "returnNote" : cut.length ? "jokerDone" : "tapOne") : "sent");
  clock();
}

// The room's news comes before this person's own line, which for that moment is
// still the old one: someone who just came back would be told they are out.
let settled = null, sawFall = "";
const deciding = () => stage() === "reveal" && !state.q.duel && state.cuts > 0 && (!me || settled === state.q.n) && (state.played === state.cuts || state.played === state.returns);
const fallKey = () => `${state.game}/${state.played}`;
const fallen = () => deciding() && me?.place === "out" && sawFall !== fallKey();
const outside = () => (state.through ? Math.max(0, state.players - state.through - (state.back || 0)) : 0);

// How many are in and how many are out, for everyone in the room.
const tally = (big = false) => `<div class="tally${big ? " big" : ""}">${[["inside", state.through], ["returned", state.back], ["outside", outside()]]
  .filter(([k, n]) => n || k !== "returned").map(([k, n]) => `<div class="${k}"><b>${nf.format(n)}</b><span>${tr(k)}</span></div>`).join("")}</div>`;

// Out of the contest: said once, on the whole screen, before the answer.
function drawFall(body) {
  const first = state.played === state.cuts;
  body.innerHTML = `<div class="s-fall"><div role="status">${slice("", true)}<h2>${tr(first ? "fallen" : "noReturn")}</h2>${first ? `<p>${tr("rightOf", { n: nf.format(me.correct || 0), m: nf.format(state.cuts) })}</p>` : ""}</div>${tally(true)}
    <p class="s-next">${first && state.returns ? tr("chance", { n: nf.format(state.returns) }) : tr("outForGood")}</p></div><button class="key" id="s-seen"><span>${tr("seeAnswer")}</span></button>`;
  $("s-seen").onclick = () => { sawFall = fallKey(); draw(); $("c-list").scrollTop = $("c-list").scrollHeight; };
}

// What the third and the seventh question decided for who is still in.
function verdict() {
  const first = state.played === state.cuts;
  if (me?.place === "through" && first) return { first, title: tr("through"), note: tr(me.joker === "ready" ? "jokerWon" : "throughNote") };
  return me?.place === "back" ? { title: tr("back"), note: tr("backNote") } : null;
}

const shareIcon = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M7.5 7.5 12 3l4.5 4.5M5 12v8h14v-8"/></svg>`;
const shareBtn = () => `<button class="s-share" id="s-share">${shareIcon}${tr("sharePic")}</button>`;

function drawVerdict() {
  if (!deciding()) return "";
  const v = verdict();
  if (!v) return tally();
  return `<div class="r-told good" role="status"><div class="r-say"><div><strong>${v.title}</strong><p>${v.note}</p></div>${v.first && me.joker === "ready" ? slice() : ""}</div>${tally()}${v.first ? shareBtn() : ""}</div>`;
}

// Nothing tells how it went before the fruits have met.
const clearly = () => `<div class="d-say">`;
const wait = () => (still.matches ? 0 : Math.max(0, 700 - (performance.now() - clashAt)));

// A duel question answered: the score between the sides, and who it brought back.
function duelTold(d) {
  const said = outcome(d), saved = me?.saved && d.kind === "rescue" && d.winner;
  return `<div class="d-told" role="status">${clashScore(d, sideNames, nf)}${clearly()}${saved ? `<strong>${tr(d.winner === "both" ? "back" : "savedYou")}</strong><p>${tr("backNote")}</p>` : said ? `<strong>${said}</strong>${d.byTime ? `<p>${tr("byTime")}</p>` : d.saved ? `<p>${tr(`cameBack_${d.winner}`, { n: nf.format(d.saved) })}</p>` : ""}` : ""}${champion(d)}</div></div>`;
}

function drawReveal(body, q, fresh) {
  const g = me?.gained, mine = me?.choice, won = !q.void && g > 0;
  const total = (q.counts || []).reduce((a, b) => a + b, 0);
  const moved = won && rankBefore && me.rank < rankBefore ? `<small>${tr("moved", { n: nf.format(me.rank), m: nf.format(rankBefore) })}</small>` : "";
  if (q.duel && fresh) clashAt = performance.now();
  const hit = q.duel && !q.void && mine != null && mine === q.correct;
  body.style.setProperty("--wait", `${q.duel ? wait() : 0}ms`);
  body.innerHTML = `${latePick()}${q.duel && state.duel ? duelTold(state.duel) : drawVerdict()}${q.duel ? clearly() : ""}<div class="r-head" role="status">${won ? `<b class="gain" dir="ltr">+${nf.format(g)}</b><div><strong>${tr("right")}</strong>${moved}</div>`
      : `<strong class="${q.void ? "void" : "miss"}">${tr(q.void ? "voided" : hit ? "right" : benched() ? "rightIs" : mine == null ? "noPts" : "wrong")}</strong>`}</div>
    <p class="r-q" dir="auto">${esc(q.text)}</p>
    <ul class="r-opts">${q.options.map((o, i) => {
      const n = q.counts?.[i] || 0, right = !q.void && i === q.correct, wrong = !q.void && !right && i === mine;
      if (q.duel && state.duel?.winner && !right && !wrong) return ""; // the result is the news here
      return `<li class="${right ? "right" : wrong ? "wrong" : ""}"><i style="--w:${total ? n / total : 0}"></i><b>${right ? "✓" : wrong ? "✕" : KEYS[i]}</b><span dir="auto">${esc(o)}</span><em>${nf.format(n)}</em></li>`;
    }).join("")}</ul>${q.explain ? `<p class="r-why" dir="auto">${esc(q.explain)}</p>` : ""}${q.duel ? "</div>" : ""}`;
  if (q.duel) seat(fresh && "final", state.duel?.winner);
  $("s-share")?.addEventListener("click", sharePicture);
  wirePick(body);
  if ((won || hit || (q.duel && me?.saved && state.duel?.winner)) && scene !== burst.last) { burst.last = scene; setTimeout(() => inside && burst(), q.duel ? wait() : 0); }
}

/* ---- the picture of qualifying: shared for the pride of it, it earns nothing ---- */

const picture = (src) => new Promise((ok) => {
  const i = new Image();
  i.onload = () => ok(i);
  i.onerror = () => ok(null);
  i.src = src;
});

async function drawCard() {
  const W = 1080, H = 1350, ar = lang === "ar", c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d"), css = getComputedStyle(studio), col = (n) => css.getPropertyValue(n).trim();
  const [logo, cover] = await Promise.all([picture("/assets/logo-192.png"), picture("/assets/yash-1.jpg"), document.fonts?.ready]);
  g.direction = ar ? "rtl" : "ltr";
  g.fillStyle = col("--flesh"); g.fillRect(0, 0, W, H);
  // seeds, with the joker for who earned it and the app's own mark for the rest
  const seedPath = new Path2D(SEED);
  g.fillStyle = col("--seed");
  for (let i = 0; i < 11; i++) { g.save(); g.translate(W / 2, 226); g.rotate((i * Math.PI * 2) / 11); g.translate(0, -184); g.scale(2.9, 2.9); g.fill(seedPath); g.restore(); }
  if (me.joker) {
    g.save(); g.translate(W / 2 - 113, 113); g.scale(2.26, 2.26);
    const full = new Path2D(wedge(96));
    g.lineJoin = "round"; g.lineWidth = 8.6; g.strokeStyle = col("--page"); g.stroke(full);
    for (const [r, k] of [[96, "--rind"], [84.5, "--page"], [77.8, "--flesh"]]) { g.fillStyle = col(k); g.fill(new Path2D(wedge(r))); }
    g.fillStyle = col("--seed");
    for (const [a, f] of [[0, .36], [-.24, .6], [.24, .6], [0, .68]]) { g.save(); g.translate(50 + Math.sin(a) * 96 * f, 2 + Math.cos(a) * 96 * f); g.rotate(-a); g.scale(.62, .62); g.fill(seedPath); g.restore(); }
    g.restore();
  } else if (logo) g.drawImage(logo, W / 2 - 125, 101, 250, 250);
  const fam = css.fontFamily;
  const text = (s, size, x, y, align = "center", max = W - 120) => {
    g.font = `700 ${size}px ${fam}`; g.textAlign = align; g.fillStyle = col("--page");
    while (g.measureText(s).width > max && s.length > 2) s = s.replace(/…?$/, "").slice(0, -1) + "…";
    g.fillText(s, x, y);
    return g.measureText(s).width;
  };
  text(tr("cardThrough"), ar ? 190 : 128, W / 2, 630);
  text(tr("cardIn", { n: state.title }), 50, W / 2, 745);
  text(me.name, 72, W / 2, 850);
  const rind = (y, k) => { g.fillStyle = col(k); g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(W / 2, y + 92, W, y); g.lineTo(W, H); g.lineTo(0, H); g.fill(); };
  rind(950, "--page"); rind(970, "--rind");
  g.font = `700 62px ${fam}`;
  const wide = g.measureText(tr("cardApp")).width, all = wide + (cover ? 240 : 0), side = (W - all) / 2;
  const at = ar ? W - side : side, step = cover ? (ar ? -240 : 240) : 0, edge = ar ? "right" : "left";
  if (cover) {
    const x = ar ? at - 196 : at, y = 1052, box = (p) => { g.beginPath(); g.roundRect ? g.roundRect(x - p, y - p, 196 + 2 * p, 276 + 2 * p, 10 + p) : g.rect(x - p, y - p, 196 + 2 * p, 276 + 2 * p); };
    g.fillStyle = col("--page"); box(6); g.fill();
    g.save(); box(0); g.clip(); g.drawImage(cover, x, y, 196, 276); g.restore();
  }
  text(tr("cardApp"), 62, at + step, cover ? 1180 : 1210, edge);
  if (cover) text(tr("cardBook"), 44, at + step, 1246, edge);
  return new Promise((ok) => c.toBlob(ok, "image/png"));
}

async function sharePicture() {
  const b = $("s-share");
  if (b) b.disabled = true;
  try {
    const file = new File([await drawCard()], "ahmar-quiz.png", { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
    else { // a computer: the picture is saved instead
      const a = document.createElement("a");
      a.href = URL.createObjectURL(file); a.download = file.name; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    }
  } catch (e) { if (e.name !== "AbortError") toast(tr("fail")); }
  if (b?.isConnected) b.disabled = false;
}

// Seeds thrown up once, when the answer was right.
function burst() {
  const box = $("s-floats");
  if (still.matches) return;
  const w = box.clientWidth, h = box.clientHeight;
  for (let i = 0; i < 30; i++) {
    box.insertAdjacentHTML("beforeend", seed(`fly${i % 2 ? " pale" : ""}`));
    const s = box.lastElementChild, a = -Math.PI / 2 + (Math.random() - 0.5) * 2.3, v = 330 + Math.random() * 420, spin = (Math.random() - 0.5) * 900;
    const at = (t) => `translate(${w / 2 + Math.cos(a) * v * t}px, ${h * 0.34 + Math.sin(a) * v * t + 620 * t * t}px) rotate(${spin * t}deg)`;
    s.animate(Array.from({ length: 9 }, (_, k) => ({ transform: at((k / 8) * 1.5), opacity: k < 6 ? 1 : (8 - k) / 3 })), { duration: 1500, fill: "forwards" }).onfinish = () => s.remove();
  }
}

function drawBoard(body, st) {
  const over = st === "finished";
  const list = (state.board || []).filter((r) => r.score > 0), lead = list[0]?.score || 1;
  const at = me ? list.findIndex((r) => r.rank === me.rank && r.name === me.name && r.score === me.score) : -1;
  const row = (r, mine, wait) => `<li class="${r.rank === 1 ? "first" : mine ? "me" : ""}"><i style="--w:${Math.min(1, r.score / lead)};--d:${wait}ms"></i><b>${nf.format(r.rank)}</b>${r.side ? `<u class="${r.side}" role="img" aria-label="${sideNames[r.side]}"></u>` : ""}<span dir="auto">${esc(r.name)}${mine ? ` (${tr("you")})` : ""}</span><em>${nf.format(r.score)}</em></li>`;
  const btn = over ? `<button class="key s-rw" id="s-rw">${tr("toRewards")}</button>` : "";
  const d = over && state.duel?.winner ? state.duel : null;
  const result = d ? `<div class="d-told">${score(d, sideNames, nf)}<strong>${outcome(d)}</strong>${d.byTime ? `<p>${tr("byTime")}</p>` : ""}${champion(d)}</div>` : "";
  body.innerHTML = `${latePick()}${result}${over && me?.score ? `<div class="s-over"><p>${tr("over")}</p><b>${nf.format(me.score)}</b><p>${tr("overP", { n: nf.format(me.score) })}</p></div>${btn}${["through", "back"].includes(me.place) ? shareBtn() : ""}` : `<h1 class="b-title">${tr(over ? "over" : "board")}</h1>`}
    <ol class="s-board">${me?.score && at < 0 ? row({ ...me }, true, 0) : ""}${list.map((r, i) => row(r, i === at, (list.length - i) * 70)).join("")}</ol>${over && !me?.score ? btn : ""}`;
  wirePick(body);
  $("s-rw")?.addEventListener("click", exit);
  $("s-share")?.addEventListener("click", sharePicture);
}

function clock() {
  const el = $("clock");
  if (!el || !state?.q) return;
  const { openAt, closeAt } = state.q;
  const left = state.phase === "open" ? Math.max(0, closeAt - Math.max(serverNow(), openAt)) : 0;
  const s = Math.ceil(left / 1000), span = el.querySelector("span"), hot = left <= 5000;
  el.style.setProperty("--left", (left / Math.max(1, closeAt - openAt)).toFixed(4));
  el.classList.toggle("hot", hot);
  if (span.textContent !== String(s)) {
    span.textContent = s;
    if (hot && s > 0 && !still.matches) span.animate([{ transform: "scale(1.25)" }, { transform: "none" }], 220);
    if (s > 0 && s <= 3 && choice() == null && !benched()) navigator.vibrate?.(10);
  }
}

setInterval(() => {
  if (!inside || !state || state.phase !== "open") return;
  draw(); // crosses from "get ready" to open, and to closed, on the server's clock
  clock();
}, 100);

/* ---- the presenter's voice ---- */

let joinedTo = null, joining = false, rtc = null, rtcClient = null, audioCtx = null;
const audioEls = new Map();

function unlockAudio() {
  // Heard with the phone's side switch on silent too, like the app. iPhone only.
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch {}
  try { audioCtx ??= new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume().catch(() => {}); } catch {}
}

function soundLabel(k) {
  const b = document.getElementById("s-sound");
  if (b) { b.hidden = !k; b.textContent = k ? tr(k) : ""; }
}

async function sound(s = state) {
  if (!s?.channel || joining || joinedTo === s.channel) return;
  joining = true;
  hush();
  try {
    const { StreamVideoClient } = await import(STREAM_SDK);
    rtcClient = new StreamVideoClient({ apiKey: s.key, user: { type: "anonymous" } });
    const c = rtcClient.call("livestream", s.channel);
    try { await c.camera.disable(); await c.microphone.disable(); } catch {}
    await c.join();
    if (!inside) { c.leave().catch(() => {}); return; }
    rtc = c;
    joinedTo = s.channel;
    soundLabel(null);
    c.state.participants$.subscribe((ps) => {
      const others = ps.filter((p) => !p.isLocalParticipant);
      for (const p of others) {
        if (audioEls.has(p.sessionId)) continue;
        const a = new Audio(); a.autoplay = true;
        audioEls.set(p.sessionId, { el: a, unbind: c.bindAudioElement(a, p.sessionId) });
        a.addEventListener("loadedmetadata", () => a.play().catch(() => blocked(a)));
      }
      for (const [id, a] of audioEls) if (!others.some((p) => p.sessionId === id)) { a.unbind?.(); a.el.srcObject = null; audioEls.delete(id); }
      const host = others.find((p) => p.userId === "admin_host") || others[0];
      studio.style.setProperty("--level", Math.min(1, host?.audioLevel || 0).toFixed(2));
    });
  } catch (e) {
    // The contest is playable without the voice; one tap tries again.
    console.warn("audio", e);
    joinedTo = "failed:" + s.channel;
    soundLabel("soundOff");
    document.getElementById("s-sound").onclick = () => { joinedTo = null; unlockAudio(); sound(); };
  } finally { joining = false; }
}

// The browser refused to play without a tap: ask for one.
function blocked(a) {
  soundLabel("soundOff");
  document.getElementById("s-sound").onclick = () => { for (const x of audioEls.values()) x.el.play().catch(() => {}); a.play().then(() => soundLabel(null)).catch(() => {}); };
}

function hush() {
  for (const a of audioEls.values()) { a.unbind?.(); a.el.srcObject = null; }
  audioEls.clear();
  rtc?.leave().catch(() => {});
  rtcClient?.disconnectUser?.()?.catch?.(() => {});
  rtc = rtcClient = joinedTo = null;
  soundLabel(null);
}
addEventListener("pagehide", hush);

let lamp = null;
async function wake() { try { lamp = await navigator.wakeLock?.request("screen"); } catch {} }

renderHub();
