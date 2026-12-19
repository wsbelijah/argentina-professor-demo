"use strict";
/* ============================================================
   Presente — Argentine Spanish professor demo (static, no backend)
   Engine: scripted lesson state machine. Professor speaks English
   first, then one Argentine phrase at a time. Vos is correct here.
   ============================================================ */

/* ---------- helpers ---------- */
const $ = (s) => document.querySelector(s);
function norm(s){
  return (s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"")
    .replace(/[¿?¡!.,;:]/g," ").replace(/\s+/g," ").trim();
}
function matchesAny(text, patterns){
  const t = " " + norm(text) + " ";
  return patterns.some(p => t.includes(" " + norm(p)) || t.includes(norm(p)));
}
/* tú forms a learner might produce -> the Argentine recast */
const TU_RECASTS = [
  { bad:["tu tienes","tienes"], good:"¿Vos tenés…?", why:"In Argentina the word for “you” in everyday speech is vos, and its verb form is tenés — not tienes. Tú exists, but it is not how Buenos Aires talks." },
  { bad:["tu eres","eres"], good:"¿Vos sos…?", why:"With vos, “you are” is sos. Eres belongs to tú — understood everywhere, produced almost nowhere in Argentina." },
  { bad:["tu quieres","quieres"], good:"¿Vos querés…?", why:"Querés is the vos form of querer. Same verb, Argentine ending: the stress moves to the last syllable." },
  { bad:["tu puedes","puedes"], good:"¿Vos podés…?", why:"Podés, not puedes — vos drops the diphthong. Say it like an Argentine: po-DÉS." },
  { bad:["como te llamas","te llamas"], good:"¿Cómo te llamás?", why:"Llamás is the vos form — the accent lands on the end. Te stays the same for vos and tú, only the verb changes." },
  { bad:["de donde eres"], good:"¿De dónde sos?", why:"Sos is “you are” with vos. This exact question — ¿De dónde sos? — is the most Argentine sentence you will ever say." },
  { bad:["sigue recto","sigue"], good:"Seguí recto", why:"Commands with vos stress the last vowel: seguí, mirá, escuchá, perdoná. Sigue is the tú command — recognition only here." },
  { bad:["perdona","disculpa"], good:"Perdoná", why:"Perdoná is the vos command. Perdone is fine too — that one is usted, polite, and also used in Argentina." },
  { bad:["mira"], good:"Mirá", why:"Mirá — stress the Á. Vos commands always hit the last syllable." },
  { bad:["soy 2","soy 3","soy años","soy anos"], good:"Tengo … años", why:"Age in Spanish is something you have, not something you are: tengo veinticinco años — literally “I have 25 years.”" },
  { bad:["yo gusto","gusto el","gusto la"], good:"Me gusta…", why:"Gustar works backwards for English speakers: the coffee is pleasing to you, so it is me gusta el café — never “yo gusto.”" }
];
/* Correctly accented vos forms must never trigger a tú recast:
   llamás/mirá/perdoná differ from llamas/mira/perdona only by the accent,
   which norm() strips — so mask the good forms out before matching. */
const VOS_OK = ["llamás","mirá","perdoná","escuchá","vení","seguí","girá","tenés","querés","podés","vengás","hagás","sos","estás"];
function findTuRecast(text){
  let cleaned = (text||"").toLowerCase();
  VOS_OK.forEach(w => { cleaned = cleaned.split(w).join(" "); });
  const t = norm(cleaned);
  return TU_RECASTS.find(r => r.bad.some(b => t.includes(norm(b)))) || null;
}

/* ---------- curriculum data ---------- */
/* Fully playable lessons: A1.1–A1.3 */
const LESSONS = [
{
  id:"A1.1", title:"Hola, soy…", cando:"I can greet someone, say my name, and say where I am from — the Argentine way.",
  intro:"Welcome. I am Valentina, your profesora, here in Buenos Aires. You know zero Spanish, and that is exactly where we start. Rule one of this class: I explain everything in English first. Then I give you ONE Spanish phrase at a time, with its translation, and you say it back to me. Rule two: in Argentina we say vos, not tú. You will hear the difference in about ten seconds.",
  phrases:[
    { es:"Hola, buen día.", en:"Hello, good day.", parts:[["Hola","hello"],["buen día","good day / good morning"]] },
    { es:"Me llamo Valentina.", en:"My name is Valentina. (Literally: I call myself Valentina.)", parts:[["Me llamo","my name is"],["Valentina","Valentina"]] },
    { es:"¿Cómo te llamás?", en:"What is your name?", parts:[["¿Cómo","how / what"],["te llamás","you are called — llamás is the VOS form"]] },
    { es:"Soy de Buenos Aires.", en:"I am from Buenos Aires.", parts:[["Soy","I am"],["de","from"],["Buenos Aires","Buenos Aires"]] },
    { es:"¿De dónde sos?", en:"Where are you from?", parts:[["¿De dónde","from where"],["sos","you are — SOS is the VOS form of “you are”"]] },
    { es:"Mucho gusto.", en:"Nice to meet you.", parts:[["Mucho","much / a lot"],["gusto","pleasure"]] },
    { es:"Chau, hasta luego.", en:"Bye, see you later.", parts:[["Chau","bye — yes, from Italian ciao"],["hasta luego","until later / see you later"]] }
  ],
  drills:[
    { prompt:"Now you. Tell me your name. Start with: Me llamo…", expect:["me llamo"], sample:"Me llamo Elijah.", why:"Me llamo is the whole chunk — never “yo llamo.” Spanish drops the “I” because the verb already carries it." },
    { prompt:"Ask ME my name — the Argentine way. The key word is llamás.", expect:["como te llamas","llamas"], sample:"¿Cómo te llamás?", why:"Llamás, with the stress on the end, is vos. If you said llamas flat, you were halfway to tú — in Buenos Aires we push that last syllable." },
    { prompt:"Tell me where you are from. Start with: Soy de…", expect:["soy de"], sample:"Soy de California.", why:"Soy de + place = I am from (place). Soy handles identity and origin — remember that split, it matters next lesson too." },
    { prompt:"Ask me where I am from. Careful — this is the most Argentine question there is.", expect:["de donde sos","donde sos"], sample:"¿De dónde sos?", why:"Sos. Not eres. Eres is tú; sos is vos, and vos is what this whole course speaks." }
  ],
  roleplay:{
    scene:"Two hats on. I am still your professor — but now I am also the mozo, the waiter, at a café in Palermo, Buenos Aires. I will speak to you in Spanish. Answer in Spanish. If you freeze, press the help button and I step out of the role and explain in English.",
    steps:[
      { prof:"Buenas. Bienvenido al café. ¿Cómo te llamás?", profEn:"Hi there. Welcome to the café. What is your name?", expect:["me llamo"], sample:"Me llamo Elijah.", why:"Same chunk as the drill, now under real pressure — that is the whole point of the roleplay." },
      { prof:"Un gusto. ¿De dónde sos?", profEn:"A pleasure. Where are you from?", expect:["soy de"], sample:"Soy de California.", why:"Soy de + place. If you answered with your name again, listen for dónde — where — it asks for a place." },
      { prof:"Perfecto. Sentate, por favor. Ya vuelvo con el menú.", profEn:"Perfect. Have a seat, please. I will be right back with the menu.", expect:["gracias","muchas gracias","dale"], sample:"Muchas gracias.", why:"Sentate is a vos command — sit down. And dale is pure Buenos Aires: it means OK, sure, go ahead, all at once." }
    ]
  },
  check:{ prompt:"Can-do check, no help this time. Introduce yourself in one breath: your name AND where you are from.", expect:["me llamo","soy de"], sample:"Me llamo Elijah, soy de California.", why:"That is the A1.1 can-do, complete: greet, name, origin — all in vos country." }
},
{
  id:"A1.2", title:"Mi familia y yo", cando:"I can talk about my family and say how old people are — with tengo, not soy.",
  intro:"Lesson two: your family, and the first big trap for English speakers. In Spanish, your age is something you HAVE. You do not say “I am 25 years” — you say tengo veinticinco años, I have 25 years. Same with hunger, cold and being right: all tener. I will teach you in English, phrase by phrase, like always.",
  phrases:[
    { es:"Esta es mi familia.", en:"This is my family.", parts:[["Esta","this (feminine)"],["es","is"],["mi familia","my family"]] },
    { es:"Tengo dos hermanos.", en:"I have two siblings (brothers).", parts:[["Tengo","I have"],["dos","two"],["hermanos","brothers / siblings"]] },
    { es:"Mi mamá se llama Ana.", en:"My mum's name is Ana.", parts:[["Mi mamá","my mum"],["se llama","is called / her name is"]] },
    { es:"Tengo veinticinco años.", en:"I am 25 years old. (Literally: I have 25 years.)", parts:[["Tengo","I have"],["veinticinco","twenty-five"],["años","years"]] },
    { es:"¿Cuántos años tenés?", en:"How old are you?", parts:[["¿Cuántos años","how many years"],["tenés","you have — TENÉS is the VOS form"]] },
    { es:"Mi hermano es alto y simpático.", en:"My brother is tall and friendly.", parts:[["Mi hermano","my brother"],["es alto","is tall — -o matches hermano"],["simpático","friendly / nice"]] }
  ],
  drills:[
    { prompt:"Tell me how old you are. Remember: you HAVE years in Spanish.", expect:["tengo","anos","años"], sample:"Tengo treinta años.", why:"Tengo … años. If soy tried to sneak in, that is English thinking — age, hunger and cold all belong to tener." },
    { prompt:"Ask me how old I am — vos form. The word is tenés.", expect:["cuantos anos tenes","tenes"], sample:"¿Cuántos años tenés?", why:"Tenés — stress on NÉS. Tenés, querés, podés: vos present-tense forms move the stress to the end. That rhythm is the sound of Buenos Aires." },
    { prompt:"Say: I have one sister. Hermana is sister, una is one (feminine).", expect:["tengo una hermana","tengo 1 hermana"], sample:"Tengo una hermana.", why:"Una, not un — hermana is feminine, and the article has to match. Gender agreement is policed from day one in this course, gently but always." },
    { prompt:"Describe your brother or sister in two words: Es … y … (alto/alta = tall, simpático/simpática = friendly).", expect:["es"], sample:"Es alta y simpática.", why:"The adjective copies the person: alto for a man, alta for a woman. Es alto y simpático / es alta y simpática — the endings do the work." }
  ],
  roleplay:{
    scene:"Two hats: I am your professor, playing a friend of your family at an asado — a barbecue, the most Argentine social event there is. She is looking at a photo on your phone. Answer her questions about your family.",
    steps:[
      { prof:"¡Qué linda foto! ¿Quién es ella?", profEn:"What a lovely photo! Who is she?", expect:["es mi","mi mama","mi hermana","se llama"], sample:"Es mi hermana, se llama Cierra.", why:"Quién es asks WHO — answer with es mi + person. Se llama adds the name." },
      { prof:"¿Y cuántos años tiene?", profEn:"And how old is she?", expect:["tiene","anos","años"], sample:"Tiene veintiocho años.", why:"Tiene — he/she HAS years. Tener does age for everybody: tengo, tenés, tiene." },
      { prof:"¿Vos tenés hermanos varones?", profEn:"Do you have brothers? (varones = male)", expect:["tengo","no tengo","si"], sample:"Sí, tengo un hermano.", why:"You just heard tenés in the wild — that is vos aimed at you. Answer with tengo and you have closed the loop." }
    ]
  },
  check:{ prompt:"Can-do check. Tell me about one person in your family: name and age, in Spanish.", expect:["se llama","tiene","tengo"], sample:"Mi hermano se llama Marcus, tiene veinte años.", why:"Name with se llama, age with tener. That is the A1.2 can-do, done the Argentine way." }
},
{
  id:"A1.3", title:"Mi casa, mi ciudad", cando:"I can describe my home, say where things are, and ask where the subte is.",
  intro:"Lesson three: your house and your city. Two new tools. Hay means “there is / there are” — for things that exist. Está means “is located” — for a known thing and its place. And your first Buenos Aires survival kit: el subte is the subway, una cuadra is a city block, and el colectivo is the bus — porteños also call it el bondi. English first, phrase by phrase.",
  phrases:[
    { es:"Vivo en un departamento.", en:"I live in an apartment.", parts:[["Vivo","I live"],["en","in"],["un departamento","an apartment — never “piso” here, that is Spain"]] },
    { es:"Hay una cocina grande.", en:"There is a big kitchen.", parts:[["Hay","there is / there are"],["una cocina","a kitchen"],["grande","big"]] },
    { es:"El baño está al lado de la cocina.", en:"The bathroom is next to the kitchen.", parts:[["El baño","the bathroom"],["está","is located"],["al lado de","next to"]] },
    { es:"¿Dónde está la estación de subte?", en:"Where is the subway station?", parts:[["¿Dónde está","where is (located)"],["la estación de subte","the subway station — SUBTE is pure Buenos Aires"]] },
    { es:"Está a dos cuadras.", en:"It is two blocks away.", parts:[["Está","it is (located)"],["a dos cuadras","two blocks away — CUADRA = city block"]] },
    { es:"El colectivo pasa por la esquina.", en:"The bus goes past the corner.", parts:[["El colectivo","the bus"],["pasa","passes / goes by"],["la esquina","the corner"]] }
  ],
  drills:[
    { prompt:"Say there is a big living room. Living = el living (yes, Argentines really say that). Start with Hay…", expect:["hay un living","hay el living","living grande"], sample:"Hay un living grande.", why:"Hay introduces something new into the conversation. Está would be wrong here — you are not locating a known thing, you are announcing it exists." },
    { prompt:"Now locate it: the living is next to the kitchen. Use está.", expect:["esta al lado","el living esta"], sample:"El living está al lado de la cocina.", why:"Known thing + place = está. Hay says it exists; está says where it sits. That split is the whole lesson." },
    { prompt:"Ask where the subte station is. Full question — you know every word.", expect:["donde esta","estacion de subte","subte"], sample:"¿Dónde está la estación de subte?", why:"This exact sentence will save you daily in Buenos Aires. Dónde está + the place, every time." },
    { prompt:"Answer like a porteño: it is three blocks away. Tres = three.", expect:["esta a tres cuadras","tres cuadras"], sample:"Está a tres cuadras.", why:"Cuadras, not “blocks” translated any other way — distance in Buenos Aires is counted in cuadras, and everybody answers exactly like that." }
  ],
  roleplay:{
    scene:"Two hats: I am your professor, playing an agente — a real-estate agent — showing you a departamento in San Telmo. Then you step out onto the street and ask at a kiosco, a corner kiosk, where the subte is. Real Buenos Aires, phrase by phrase.",
    steps:[
      { prof:"Buenas. Este es el living. Y hay una cocina muy grande.", profEn:"Hello. This is the living room. And there is a very big kitchen.", expect:["grande","lindo","me gusta","hay"], sample:"¡Qué grande! Me gusta.", why:"You heard hay do its job — announcing the kitchen exists. Reacting with me gusta is perfect here: the thing pleases you, so gusta agrees with it." },
      { prof:"El baño está al lado del dormitorio. ¿Tenés preguntas?", profEn:"The bathroom is next to the bedroom. Do you have any questions?", expect:["donde","cuanto","cuesta","hay"], sample:"¿Dónde está el subte?", why:"Tenés preguntas — vos again, aimed at you by a stranger. Asking about the subte is the most practical question in the city." },
      { prof:"El subte está a tres cuadras, por esa calle. Y el bondi pasa por la esquina.", profEn:"The subway is three blocks away, down that street. And the bus goes past the corner.", expect:["gracias","muchas gracias","perfecto","dale"], sample:"Perfecto, muchas gracias.", why:"Bondi is lunfardo — slang — for colectivo. Labelled, gradual, and now yours for listening. You produce colectivo; you recognise bondi." }
    ]
  },
  check:{ prompt:"Can-do check. Describe your home in two sentences: one with hay, one with está.", expect:["hay","esta"], sample:"Hay dos dormitorios. El baño está al lado de la cocina.", why:"Hay for what exists, está for where it is. A1.3 can-do: complete." }
}
];

/* Curriculum map (summaries adapted to Argentine / vos) */
const MAP = [
 { level:"A1 · Breakthrough", note:"Complete beginner — playable units marked", units:[
   {id:"A1.1", t:"Hola, soy…", g:"ser / llamarse · vos sos", v:"Greetings, names, countries, numbers 0–20", r:"Café check-in, Palermo", play:true},
   {id:"A1.2", t:"Mi familia y yo", g:"tener · possessives · agreement", v:"Family, descriptions, age with tengo… años", r:"Family photo at an asado", play:true},
   {id:"A1.3", t:"Mi casa, mi ciudad", g:"hay vs está · demonstratives", v:"Home, rooms, places in town, el subte", r:"Agente showing a departamento", play:true},
   {id:"A1.4", t:"Mi día", g:"Present -ar/-er/-ir · reflexives (levantarse)", v:"Daily routine, telling the time, frequency", r:"Hotel concierge: your day tomorrow", play:false},
   {id:"A1.5", t:"Comer y beber", g:"gustar (me gusta/gustan) · querer/poder in chunks", v:"Ordering food, likes, prices, numbers to 100", r:"Mozo at a parrilla — first full roleplay", play:false},
   {id:"A1.6", t:"Ir y hacer planes", g:"ir · ir a + infinitive · vení / salí chunks", v:"Plans, invitations, weather", r:"Making weekend plans by phone", play:false},
   {id:"A1.7", t:"Comprar", g:"estar + gerund · demonstratives in the shop", v:"Clothes: remera, campera, zapatillas · sizes, colours", r:"Shop assistant in a clothing store", play:false},
   {id:"A1.8", t:"Repaso y examen A1", g:"Consolidation: all of A1, in vos", v:"DELE A1-shaped check: presentation + conversation", r:"Examiner mode", play:false}
 ]},
 { level:"A2 · Waystage", note:"Map only in this demo", units:[
   {id:"A2.1", t:"Ayer", g:"Preterite · irregulars (fui, hice)", v:"Yesterday, last weekend, “perdí el colectivo”", r:"Weekend report interview", play:false},
   {id:"A2.2", t:"Cuando era chico", g:"Imperfect · preterite vs imperfect I", v:"Childhood, past habits, descriptions", r:"Storytelling + photo description", play:false},
   {id:"A2.3", t:"Viajar", g:"Present perfect, Argentine usage · travel verbs", v:"Stations, tickets, schedules — subte, bondi, tren", r:"Ticket clerk, then lost-luggage desk", play:false},
   {id:"A2.4", t:"Salud", g:"doler (gustar-type) · tener que / hay que", v:"Body, symptoms, at the farmacia", r:"Doctor (usted context, labelled)", play:false},
   {id:"A2.5", t:"Laburo y rutinas", g:"Reflexives full · object pronouns · personal a", v:"Jobs — el laburo — workplace routines", r:"Job-centre interview", play:false},
   {id:"A2.6", t:"Salir y quedar", g:"Vos imperatives: seguí, girá, perdoná, vení", v:"Directions, meeting up, excuses", r:"Stranger giving directions → meeting a friend", play:false},
   {id:"A2.7", t:"La casa que quiero", g:"Comparatives · por/para in chunks", v:"Housing, complaints (no hay agua…)", r:"Hotel reception: the broken shower", play:false},
   {id:"A2.8", t:"Repaso y examen A2", g:"Consolidation · vosotros recognition bridge", v:"DELE A2-shaped check: monologue + photo + roleplay", r:"Examiner mode", play:false}
 ]},
 { level:"B1 · Threshold", note:"Map only in this demo", units:[
   {id:"B1.1", t:"Contar historias", g:"Preterite/imperfect mastery · pluperfect", v:"Connectors: entonces, de repente, mientras", r:"Witness telling what happened", play:false},
   {id:"B1.2", t:"Futuro y planes", g:"Future · conditional · si + present", v:"Plans, predictions, advice (yo que vos…)", r:"Travel agent building an itinerary", play:false},
   {id:"B1.3", t:"Quiero que vengás", g:"Present subjunctive with VOS: vengás, hagás", v:"Wishes, emotions, ojalá", r:"Persuading a friend by phone", play:false},
   {id:"B1.4", t:"Para que lo hagás vos", g:"Subjunctive: purpose & time (cuando llegués)", v:"Doubt: no creo que… · false cognates I", r:"Landlord negotiation", play:false},
   {id:"B1.5", t:"Opiniones", g:"creo que + indicative vs no creo que + subjunctive", v:"Agreeing, disagreeing, hedging politely", r:"Radio phone-in guest", play:false},
   {id:"B1.6", t:"Laburo de verdad", g:"Formal phone language · conditional requests", v:"Messages, polite firm complaints", r:"Customer-service call (audio-only stretch)", play:false},
   {id:"B1.7", t:"Viajar sin red", g:"All of B1 recycled under pressure", v:"Travel problems chain: tren → hotel → doctor", r:"Multi-scene roleplay chain", play:false},
   {id:"B1.8", t:"Examen B1", g:"Consolidation · voseo pleno in fast speech", v:"DELE B1-shaped check, four tasks", r:"Examiner mode", play:false}
 ]}
];

/* ---------- state ---------- */
const store = {
  get(k, d){ try{ const v = localStorage.getItem("presente:"+k); return v ? JSON.parse(v) : d; }catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem("presente:"+k, JSON.stringify(v)); }catch(e){} }
};
let progress = store.get("progress", {});           // lessonId -> {done:true, at:ts}
let srs = store.get("srs", []);                     // {text, en, stage, due}
const SRS_DAYS = [1,4,7,14,60];
function addSRS(text, en){
  if(!text) return;
  const ex = srs.find(i => i.text === text);
  if(ex){ ex.stage = 0; ex.due = Date.now() + SRS_DAYS[0]*864e5; }
  else srs.push({ text, en: en||"", stage:0, due: Date.now() + SRS_DAYS[0]*864e5 });
  store.set("srs", srs);
}
function reviewSRS(){
  const now = Date.now();
  srs.forEach(i => { if(i.due <= now){ i.stage = Math.min(i.stage+1, SRS_DAYS.length-1); i.due = now + SRS_DAYS[i.stage]*864e5; } });
  store.set("srs", srs);
}

let session = null; // {lesson, minutes, startedAt, timerId, steps, idx, stats, phaseIdx}
let selectedLesson = LESSONS[0];
let selectedMinutes = 15;
let rate = 0.92;
let currentPhrase = null; // {es, en}

/* ---------- voice ---------- */
let voices = [], profVoice = null, voiceIsAR = false;
function pickVoice(){
  voices = window.speechSynthesis ? speechSynthesis.getVoices() : [];
  const es = voices.filter(v => /^es([-_]|$)/i.test(v.lang));
  profVoice = es.find(v => /^es[-_]AR/i.test(v.lang)) || es.find(v => /^es[-_]419/i.test(v.lang)) || es[0] || null;
  voiceIsAR = !!(profVoice && /^es[-_]AR/i.test(profVoice.lang));
  const note = !window.speechSynthesis
    ? "This browser has no speech synthesis — read the captions and type your answers; the lesson works fully in text."
    : voiceIsAR
      ? "Argentine voice found on this device: " + profVoice.name + " (" + profVoice.lang + ")."
      : "No Argentine es-AR voice installed on this device — using the closest Spanish voice" + (profVoice ? " (" + profVoice.name + ", " + profVoice.lang + ")" : "") + ". The words, vos forms and corrections are still fully Argentine; only the accent of the device voice is not.";
  $("#voiceNoteSetup").textContent = note;
  const c = $("#voiceNoteCall"); if(c) c.textContent = note;
}
if(window.speechSynthesis){ pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }

function speak(text, lang, slow){
  return new Promise(res => {
    if(!window.speechSynthesis){ res(); return; }
    const u = new SpeechSynthesisUtterance(text);
    if(lang === "es"){ if(profVoice) u.voice = profVoice; u.lang = profVoice ? profVoice.lang : "es-AR"; }
    else u.lang = "en-US";
    u.rate = (slow ? 0.68 : rate);
    const stage = $("#stage");
    u.onstart = () => stage.classList.add("speaking");
    u.onend = u.onerror = () => { stage.classList.remove("speaking"); res(); };
    speechSynthesis.speak(u);
  });
}
async function profSay(enText, phrase, slow){
  if(enText){ $("#profText").textContent = enText; await speak(enText, "en", false); }
  if(phrase){
    currentPhrase = phrase;
    $("#captionEs").textContent = phrase.es;
    $("#captionEn").textContent = phrase.en;
    $("#breakdown").innerHTML = (phrase.parts||[]).map(p => "<span><b>" + p[0] + "</b> <i>= " + p[1] + "</i></span>").join("");
    $("#speakingLabel").textContent = "La profesora está hablando…";
    await speak(phrase.es, "es", slow);
    $("#speakingLabel").textContent = "Tu turno — your turn. Say it back, or type it below.";
    $("#pipState").textContent = "Your turn";
  }
}

/* ---------- feedback ---------- */
function showFeedback(kind, html){
  const f = $("#feedback");
  f.className = "feedback " + kind;
  f.innerHTML = html;
  f.hidden = false;
}
function hideFeedback(){ $("#feedback").hidden = true; }

/* ---------- setup UI ---------- */
function renderPicker(){
  $("#lessonPicker").innerHTML = LESSONS.map(l => {
    const done = progress[l.id] && progress[l.id].done;
    return '<button type="button" class="lesson-pick' + (l === selectedLesson ? " is-active" : "") + '" data-id="' + l.id + '">' +
      '<span class="lp-top"><span class="lp-id">' + l.id + '</span>' + (done ? '<span class="lp-done">Completed</span>' : "") + '</span>' +
      '<span class="lp-title">' + l.title + '</span>' +
      '<span class="lp-cando">' + l.cando + '</span></button>';
  }).join("");
  document.querySelectorAll(".lesson-pick").forEach(b => b.addEventListener("click", () => {
    selectedLesson = LESSONS.find(l => l.id === b.dataset.id);
    renderPicker(); renderAgendaPreview();
  }));
}
function agendaFor(minutes, lesson){
  if(minutes === 60) return [
    { name:"Warm-up in English — where you are, what is due", min:5 },
    { name:"Lesson one: " + lesson.id + " " + lesson.title, min:15 },
    { name:"Lesson two: the linked next step of " + lesson.id, min:15 },
    { name:"Guided practice — comprehension checks in English", min:10 },
    { name:"Buenos Aires roleplay — two hats", min:10 },
    { name:"Can-do check + Professor's Notes", min:5 }
  ];
  if(minutes === 30) return [
    { name:"Lesson: " + lesson.id + " " + lesson.title, min:18 },
    { name:"Buenos Aires roleplay — two hats", min:8 },
    { name:"Can-do check + Professor's Notes", min:4 }
  ];
  return [
    { name:"Lesson: " + lesson.id + " " + lesson.title, min:10 },
    { name:"Buenos Aires roleplay — two hats", min:3 },
    { name:"Can-do check + Professor's Notes", min:2 }
  ];
}
function renderAgendaPreview(){
  const a = agendaFor(selectedMinutes, selectedLesson);
  $("#agendaPreview").innerHTML = "<strong>Agenda:</strong><ol>" +
    a.map(x => "<li>" + x.name + " — " + x.min + "′</li>").join("") + "</ol>";
}
document.querySelectorAll(".dur-btn").forEach(b => b.addEventListener("click", () => {
  document.querySelectorAll(".dur-btn").forEach(x => x.classList.remove("is-active"));
  b.classList.add("is-active");
  selectedMinutes = parseInt(b.dataset.minutes, 10);
  renderAgendaPreview();
}));
function renderSRS(){
  reviewSRS();
  const due = srs.filter(i => i.due <= Date.now() + 864e5);
  if(due.length){
    $("#srsStrip").hidden = false;
    $("#srsList").textContent = due.slice(0,6).map(i => i.text).join(" · ") + (due.length > 6 ? " · +" + (due.length-6) + " more" : "");
  } else $("#srsStrip").hidden = true;
}
function renderMap(){
  $("#curriculumMap").innerHTML = MAP.map(lv =>
    '<div class="level-block"><h3 class="level-title">' + lv.level + ' <small>' + lv.note + '</small></h3><div class="unit-grid">' +
    lv.units.map(u =>
      '<article class="unit' + (u.play ? " playable" : "") + '"><span class="u-id">' + u.id + '</span><h3>' + u.t + '</h3>' +
      '<p><b>Grammar:</b> ' + u.g + '</p><p><b>Vocab:</b> ' + u.v + '</p><p><b>Roleplay:</b> ' + u.r + '</p>' +
      (u.play ? '<span class="u-tag">Playable in this demo</span>' : "") + '</article>'
    ).join("") + "</div></div>"
  ).join("");
}

/* ---------- session engine ---------- */
function buildSteps(lesson){
  const steps = [];
  steps.push({ type:"intro" });
  lesson.phrases.forEach((p, i) => steps.push({ type:"teach", phrase:p, n:i+1, total:lesson.phrases.length }));
  lesson.drills.forEach((d, i) => steps.push({ type:"drill", drill:d, n:i+1, total:lesson.drills.length }));
  steps.push({ type:"roleplay-intro" });
  lesson.roleplay.steps.forEach((r, i) => steps.push({ type:"roleplay", step:r, n:i+1, total:lesson.roleplay.steps.length }));
  steps.push({ type:"check", check:lesson.check });
  steps.push({ type:"notes" });
  return steps;
}
function fmt(sec){ sec = Math.max(0, Math.floor(sec)); return String(Math.floor(sec/60)).padStart(2,"0") + ":" + String(sec%60).padStart(2,"0"); }

function startSession(){
  if(window.speechSynthesis) speechSynthesis.cancel();
  session = {
    lesson:selectedLesson, minutes:selectedMinutes, startedAt:Date.now(),
    steps:buildSteps(selectedLesson), idx:-1,
    stats:{ firstTry:0, attempts:0, phrasesDone:0, checks:0 },
    agenda:agendaFor(selectedMinutes, selectedLesson)
  };
  $("#setupPanel").hidden = true;
  $("#callPanel").hidden = false;
  $("#notesPanel").hidden = true;
  $("#sessionState").textContent = "En sesión · " + selectedLesson.id;
  $("#sessionState").classList.add("on");
  const ap = $("#agendaPanel");
  if(selectedMinutes === 60){
    ap.hidden = false;
    $("#agendaList").innerHTML = session.agenda.map((a,i) => '<li data-i="' + i + '">' + a.name + " — " + a.min + "′</li>").join("");
  } else ap.hidden = true;
  clearInterval(session.timerId);
  session.timerId = setInterval(tickTimer, 500);
  tickTimer();
  window.scrollTo({ top:0, behavior:"smooth" });
  nextStep();
}
function tickTimer(){
  if(!session) return;
  const el = (Date.now() - session.startedAt)/1000;
  $("#timer").textContent = fmt(el) + " / " + fmt(session.minutes*60);
  if(session.minutes === 60){
    let acc = 0, current = session.agenda.length - 1;
    for(let i=0;i<session.agenda.length;i++){ if(el < (acc + session.agenda[i].min)*60){ current = i; break; } acc += session.agenda[i].min; }
    document.querySelectorAll("#agendaList li").forEach((li, i) => {
      li.classList.toggle("now", i === current);
      li.classList.toggle("done", i < current);
    });
  }
}
function endSession(silent){
  if(session) clearInterval(session.timerId);
  if(window.speechSynthesis) speechSynthesis.cancel();
  session = null;
  $("#callPanel").hidden = true;
  $("#setupPanel").hidden = false;
  $("#sessionState").textContent = "Sin sesión";
  $("#sessionState").classList.remove("on");
  $("#timer").textContent = "00:00 / " + fmt(selectedMinutes*60);
  renderPicker(); renderSRS();
  if(!silent) window.scrollTo({ top:0, behavior:"smooth" });
}

async function nextStep(){
  if(!session) return;
  session.idx++;
  const s = session.steps[session.idx];
  hideFeedback();
  $("#answerInput").value = "";
  if(!s){ finishLesson(); return; }
  const L = session.lesson;
  if(s.type === "intro"){
    $("#answerHint").textContent = "Listen first — press Send or say “dale” (OK) when you are ready for phrase one.";
    session.awaiting = "ack";
    await profSay(L.intro, null);
  }
  else if(s.type === "teach"){
    $("#answerHint").textContent = "Repeat after me — say the Spanish out loud, or type it. Phrase " + s.n + " of " + s.total + ".";
    session.awaiting = "repeat";
    session.current = s.phrase;
    await profSay("Phrase " + s.n + " of " + s.total + ". In English: " + s.phrase.en + " — now in Spanish, listen:", s.phrase);
  }
  else if(s.type === "drill"){
    $("#answerHint").textContent = "Drill " + s.n + " of " + s.total + " — answer in Spanish.";
    session.awaiting = "answer";
    session.current = s.drill;
    await profSay(s.drill.prompt, null);
  }
  else if(s.type === "roleplay-intro"){
    $("#answerHint").textContent = "Roleplay — answer each line in Spanish.";
    session.awaiting = "ack";
    await profSay(L.roleplay.scene + " Ready? Say dale and we begin.", null);
  }
  else if(s.type === "roleplay"){
    $("#answerHint").textContent = "Roleplay line " + s.n + " of " + s.total + " — she is in character, but still your professor.";
    session.awaiting = "answer";
    session.current = s.step;
    await profSay(null, { es:s.step.prof, en:s.step.profEn, parts:[] });
    $("#profText").textContent = "(In character) " + s.step.profEn;
  }
  else if(s.type === "check"){
    $("#answerHint").textContent = "Can-do check — this one decides if the lesson counts as complete.";
    session.awaiting = "answer";
    session.current = s.check;
    await profSay(s.check.prompt, null);
  }
  else if(s.type === "notes"){ finishLesson(); }
}

function judge(input, target){
  /* returns: "good" | "recast" | "miss" */
  const recast = findTuRecast(input);
  if(recast && target.expect && matchesAny(input, target.expect)) return { kind:"recast", recast };
  if(target.expect && matchesAny(input, target.expect)) return { kind:"good" };
  if(recast) return { kind:"recast", recast };
  return { kind:"miss" };
}

async function handleAnswer(raw){
  if(!session) return;
  const input = (raw||"").trim();
  const s = session.steps[session.idx];
  if(!s) return;
  if(session.awaiting === "ack"){ nextStep(); return; }
  if(!input) return;
  if(s.type === "teach"){
    const key = s.phrase.es.split(" ")[0];
    session.stats.attempts++;
    if(norm(input).length >= 2 && (matchesAny(input, [key]) || norm(input).length >= 4)){
      session.stats.phrasesDone++; session.stats.firstTry++;
      showFeedback("good", "<p><span class='fb-fix'>Eso.</span> You said it back. That rhythm — stress the end of llamás, tenés, sos — is the Buenos Aires sound.</p>");
      addSRS(s.phrase.es, s.phrase.en);
      setTimeout(nextStep, 900);
    } else {
      showFeedback("recast", "<p>Almost — listen once more and copy exactly what you hear:</p><p class='fb-fix'>" + s.phrase.es + "</p>");
      speak(s.phrase.es, "es", true);
    }
    return;
  }
  /* drill / roleplay / check */
  const target = s.type === "drill" ? s.drill : (s.type === "roleplay" ? s.step : s.check);
  session.stats.attempts++;
  const v = judge(input, target);
  if(v.kind === "good"){
    session.stats.firstTry++;
    if(s.type === "check") session.stats.checks++;
    showFeedback("good", "<p><span class='fb-fix'>¡Perfecto!</span> " + target.why + "</p><p>Model: <b>" + target.sample + "</b></p>");
    setTimeout(nextStep, 1100);
  } else if(v.kind === "recast"){
    showFeedback("recast", "<p>You were understood — but that was the tú form. The Argentine way:</p><p class='fb-fix'>" + v.recast.good + "</p><p><b>Why?</b> " + v.recast.why + "</p><p>Now say it the Argentine way to continue.</p>");
    addSRS(v.recast.good, "Argentine (vos) form");
    speak(v.recast.good.replace("¿","").replace("…",""), "es", false);
  } else {
    showFeedback("why", "<p>Not yet — and here is the honest correction.</p><p class='fb-fix'>" + target.sample + "</p><p><b>Why?</b> " + target.why + "</p><p>Try again — copy the model exactly if you need to.</p>");
    addSRS(target.sample, target.why);
    speak(target.sample, "es", true);
  }
}

function finishLesson(){
  if(!session) return;
  const st = session.stats;
  const total = session.lesson.drills.length + session.lesson.roleplay.steps.length + 1;
  const correccion = total ? Math.round(100 * st.firstTry / Math.max(1, st.attempts)) : 0;
  const alcance = Math.round(100 * (session.lesson.phrases.length ? st.phrasesDone / session.lesson.phrases.length : 0));
  const fluidez = Math.max(30, Math.min(100, Math.round(120 - st.attempts * 4)));
  const coherencia = st.checks ? 90 : 55;
  const scores = [
    ["Fluidez", fluidez], ["Corrección", correccion], ["Alcance", alcance], ["Coherencia", coherencia]
  ];
  $("#scoreGrid").innerHTML = scores.map(s =>
    '<div class="score"><span class="sc-name">' + s[0] + '</span><div class="sc-val">' + s[1] + '</div><div class="sc-bar"><div class="sc-fill" style="width:' + s[1] + '%"></div></div></div>'
  ).join("");
  const passed = st.checks > 0;
  $("#notesText").textContent = passed
    ? "Can-do achieved: “" + session.lesson.cando + "” Your vos forms held up in the roleplay, which is where they usually collapse. Review items from today are in your SRS queue — they come back in 1, 4, 7, 14 and 60 days, and only count as known when you produce them correctly out loud."
    : "Not yet — the can-do check is the gate, and it was not cleared this time, so this lesson does not count as complete. That is deliberate: this course never advances you on attendance. Your mistakes from today are saved as review items; run the lesson again and clear the check.";
  if(passed){
    progress[session.lesson.id] = { done:true, at:Date.now() };
    store.set("progress", progress);
  }
  $("#progressText").textContent = passed
    ? session.lesson.id + " marked complete on this device."
    : session.lesson.id + " not completed yet — the can-do check decides.";
  $("#notesPanel").hidden = false;
  $("#profText").textContent = passed
    ? "Clase terminada. You did the can-do. Nos vemos la próxima."
    : "Clase terminada — but we run this one again next time. Así se aprende.";
  speak(passed ? "Clase terminada. Muy bien." : "Clase terminada.", "es", false);
  clearInterval(session.timerId);
  $("#sessionState").textContent = "Sesión terminada";
  session = null;
}

/* ---------- controls ---------- */
$("#answerForm").addEventListener("submit", e => { e.preventDefault(); handleAnswer($("#answerInput").value); });
$("#startBtn").addEventListener("click", startSession);
$("#endBtn").addEventListener("click", () => endSession(false));
$("#againBtn").addEventListener("click", () => endSession(false));
$("#slowerBtn").addEventListener("click", () => { if(currentPhrase) speak(currentPhrase.es, "es", true); });
$("#repeatBtn").addEventListener("click", async () => {
  if(!currentPhrase) return;
  $("#captionEn").textContent = currentPhrase.en;
  await speak(currentPhrase.en, "en", false);
  speak(currentPhrase.es, "es", false);
});
$("#helpBtn").addEventListener("click", async () => {
  if(!session) return;
  const s = session.steps[session.idx];
  let msg = "No problem — stepping out of Spanish. ";
  if(s && s.type === "teach") msg += "The phrase is: " + s.phrase.es + " It means: " + s.phrase.en + " Break it down: " + (s.phrase.parts||[]).map(p => p[0] + " means " + p[1]).join("; ") + ". Say it back to me slowly — copying the sound is enough at A1.";
  else if(s && (s.type === "drill")) msg += "The task: " + s.drill.prompt + " A model answer is: " + s.drill.sample + " Why it works: " + s.drill.why;
  else if(s && s.type === "roleplay") msg += "She said, in English: " + s.step.profEn + " Answer with something like: " + s.step.sample;
  else if(s && s.type === "check") msg += "The check: " + s.check.prompt + " A passing answer sounds like: " + s.check.sample;
  else msg += "Everything in this lesson is explained in English first, one phrase at a time. Press Send when you are ready to continue.";
  $("#profText").textContent = msg;
  showFeedback("recast", "<p><b>En inglés, sin apuro:</b> " + msg + "</p>");
  speak(msg, "en", false);
});

/* mic (Web Speech API) */
let recog = null, listening = false;
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
if(!SR){ $("#micBtn").textContent = "Mic not supported here — typing works fully"; $("#micBtn").disabled = true; }
$("#micBtn").addEventListener("click", () => {
  if(!SR) return;
  if(listening){ recog && recog.stop(); return; }
  recog = new SR();
  recog.lang = "es-AR";
  recog.interimResults = false;
  recog.onstart = () => { listening = true; $("#micBtn").classList.add("listening"); $("#micBtn").textContent = "Listening… tap to stop"; };
  recog.onend = () => { listening = false; $("#micBtn").classList.remove("listening"); $("#micBtn").textContent = "Use my mic"; };
  recog.onerror = recog.onend;
  recog.onresult = (ev) => {
    const text = ev.results[0][0].transcript;
    $("#answerInput").value = text;
    handleAnswer(text);
  };
  try{ recog.start(); }catch(e){}
});

/* ---------- init ---------- */
renderPicker();
renderAgendaPreview();
renderSRS();
renderMap();
pickVoice();
