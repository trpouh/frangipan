// Everyday conversation sentences built around the small words that hold spoken French together.
// [brackets] mark the filler / connecting word – it becomes the gap in cloze exercises.

export interface Everyday {
  fr: string
  de: string
  /** what the bracketed word means / how it is used */
  tip: string
  /** other accepted words for the gap */
  or?: string[]
  /** other accepted complete sentences */
  alt?: string[]
}

export const EVERYDAY: Everyday[] = [
  // --- wie sehr? ---
  { fr: "C'est [très] bon !", de: 'Das ist sehr gut!', tip: 'très = sehr (vor Adjektiven und Adverbien)' },
  { fr: "C'est [trop] cher pour moi.", de: 'Das ist zu teuer für mich.', tip: 'trop = zu / zu viel' },
  { fr: "J'ai [trop] mangé.", de: 'Ich habe zu viel gegessen.', tip: 'trop = zu viel; steht vor dem Partizip' },
  { fr: 'Il y a [trop de] monde ici.', de: 'Hier sind zu viele Leute.', tip: 'trop de + Nomen = zu viel(e)', alt: ['Ici, il y a trop de monde.'] },
  { fr: "J'ai [beaucoup de] travail aujourd'hui.", de: 'Ich habe heute viel Arbeit.', tip: 'beaucoup de + Nomen = viel(e) – immer « de », nie « des »', alt: ["Aujourd'hui, j'ai beaucoup de travail."] },
  { fr: 'Merci [beaucoup] pour ton aide !', de: 'Vielen Dank für deine Hilfe!', tip: 'beaucoup = viel / sehr (bei Verben)' },
  { fr: 'Je parle [un peu] français.', de: 'Ich spreche ein bisschen Französisch.', tip: 'un peu = ein bisschen' },
  { fr: "C'est [assez] loin d'ici.", de: 'Das ist ziemlich weit von hier.', tip: 'assez = ziemlich / genug', or: ['plutôt'] },
  { fr: "Je n'ai pas [assez] dormi.", de: 'Ich habe nicht genug geschlafen.', tip: 'assez = genug' },
  { fr: "C'est [vraiment] gentil, merci.", de: 'Das ist wirklich nett, danke.', tip: 'vraiment = wirklich' },
  { fr: "C'est [tellement] beau ici !", de: 'Es ist so schön hier!', tip: 'tellement = so (sehr)', or: ['si', 'trop'] },
  { fr: 'Tu peux parler [plus] lentement ?', de: 'Kannst du langsamer sprechen?', tip: 'plus + Adverb = Steigerung (lentement → plus lentement)' },

  // --- qui / que / où ---
  { fr: "C'est [qui] ?", de: 'Wer ist das?', tip: 'qui = wer', alt: ["Qui est-ce ?", "Qui c'est ?"] },
  { fr: 'Tu viens avec [qui] ?', de: 'Mit wem kommst du?', tip: 'qui = wer / wen / wem', alt: ['Avec qui tu viens ?', 'Avec qui viens-tu ?', 'Avec qui est-ce que tu viens ?'] },
  { fr: "J'ai un ami [qui] habite à Paris.", de: 'Ich habe einen Freund, der in Paris wohnt.', tip: 'qui = der / die / das (Subjekt); danach kommt das Verb' },
  { fr: "C'est moi [qui] paie.", de: 'Ich bin es, der zahlt.', tip: "c'est … qui hebt das Subjekt hervor" },
  { fr: "Le film [que] je regarde est super.", de: 'Der Film, den ich schaue, ist super.', tip: 'que = den / die / das (Objekt); danach kommt ein Subjekt' },
  { fr: "C'est [ce que] je voulais dire.", de: 'Das ist es, was ich sagen wollte.', tip: 'ce que = (das), was' },
  { fr: "Je pense [que] c'est une bonne idée.", de: 'Ich denke, dass das eine gute Idee ist.', tip: 'que = dass – im Französischen nie weglassen', alt: ["Je crois que c'est une bonne idée."] },
  { fr: 'Le café [où] je travaille est calme.', de: 'Das Café, in dem ich arbeite, ist ruhig.', tip: 'où = wo / in dem' },
  { fr: "Je ne sais pas [où] il est.", de: 'Ich weiß nicht, wo er ist.', tip: 'où = wo (mit Akzent!)' },

  // --- verbinden ---
  { fr: "Je reste à la maison [parce que] je suis malade.", de: 'Ich bleibe zu Hause, weil ich krank bin.', tip: 'parce que = weil' },
  { fr: "Je voudrais venir, [mais] je n'ai pas le temps.", de: 'Ich würde gern kommen, aber ich habe keine Zeit.', tip: 'mais = aber' },
  { fr: "Il pleut, [donc] je prends le bus.", de: 'Es regnet, also nehme ich den Bus.', tip: 'donc = also / deshalb', or: ['du coup', 'alors'] },
  { fr: "[Du coup], on fait quoi ?", de: 'Was machen wir also?', tip: 'du coup = also / dann – sehr häufig im gesprochenen Französisch', or: ['Alors', 'Donc'] },
  { fr: "[Si] tu veux, on peut manger ensemble.", de: 'Wenn du willst, können wir zusammen essen.', tip: 'si = wenn / falls', alt: ['On peut manger ensemble si tu veux.'] },
  { fr: "Appelle-moi [quand] tu arrives.", de: 'Ruf mich an, wenn du ankommst.', tip: 'quand = wenn / wann (zeitlich)' },
  { fr: "Je mange [pendant que] tu travailles.", de: 'Ich esse, während du arbeitest.', tip: 'pendant que = während' },
  { fr: "[D'abord], je mange, et après je sors.", de: 'Zuerst esse ich, und danach gehe ich raus.', tip: "d'abord = zuerst" },
  { fr: "On mange et [après] on va au cinéma.", de: 'Wir essen und danach gehen wir ins Kino.', tip: 'après = danach', or: ['ensuite', 'puis'] },
  { fr: "Je prends un café [sans] sucre.", de: 'Ich nehme einen Kaffee ohne Zucker.', tip: 'sans = ohne' },
  { fr: "J'apprends le français [pour] parler avec mes amis.", de: 'Ich lerne Französisch, um mit meinen Freunden zu sprechen.', tip: 'pour + Infinitiv = um … zu' },

  // --- Füllwörter ---
  { fr: "[En fait], je ne sais pas.", de: 'Eigentlich weiß ich es nicht.', tip: 'en fait = eigentlich / tatsächlich' },
  { fr: "[Bon], on y va ?", de: 'Na gut, gehen wir?', tip: 'bon = na gut / also', or: ['Bon ben', 'Allez'] },
  { fr: "[Alors], tu viens ou pas ?", de: 'Also, kommst du oder nicht?', tip: 'alors = also / na', or: ['Bon', 'Du coup'] },
  { fr: "[Franchement], je ne suis pas d'accord.", de: 'Ehrlich gesagt bin ich nicht einverstanden.', tip: 'franchement = ehrlich gesagt' },
  { fr: "[Tu sais], c'est pas facile.", de: 'Weißt du, das ist nicht leicht.', tip: 'tu sais = weißt du; in der Umgangssprache fällt « ne » oft weg', alt: ["Tu sais, ce n'est pas facile."] },
  { fr: "C'est [quand même] bizarre.", de: 'Das ist trotzdem komisch.', tip: 'quand même = trotzdem / doch' },
  { fr: "C'est [genre] dix euros.", de: 'Das sind so ungefähr zehn Euro.', tip: 'genre = so ungefähr (umgangssprachlich)', or: ['environ', 'à peu près'] },
  { fr: "[Ben], je ne sais pas.", de: 'Naja, ich weiß nicht.', tip: 'ben = naja / tja (von « bien »)', or: ['Bah', 'Eh bien'] },
  { fr: "C'est bon, [hein] ?", de: 'Das ist gut, gell?', tip: 'hein ? = gell? / oder?', or: ['non'] },
  { fr: "[Par contre], le dessert est excellent.", de: 'Die Nachspeise ist dagegen ausgezeichnet.', tip: 'par contre = dagegen / allerdings', or: ['En revanche'] },
  { fr: "[Au fait], tu t'appelles comment ?", de: 'Übrigens, wie heißt du?', tip: 'au fait = übrigens – nicht mit « en fait » (eigentlich) verwechseln', alt: ["Au fait, comment tu t'appelles ?"] },
  { fr: "[Bien sûr], pas de problème !", de: 'Natürlich, kein Problem!', tip: 'bien sûr = natürlich', or: ['Évidemment'] },
  { fr: "[Voilà], c'est tout.", de: 'So, das ist alles.', tip: 'voilà = so / da haben wir es' },

  // --- wann / wie oft ---
  { fr: "Tu as [déjà] mangé ?", de: 'Hast du schon gegessen?', tip: 'déjà = schon' },
  { fr: "Je n'ai [pas encore] mangé.", de: 'Ich habe noch nicht gegessen.', tip: 'pas encore = noch nicht' },
  { fr: "Tu es [encore] là ?", de: 'Bist du noch da?', tip: 'encore = noch / noch einmal', or: ['toujours'] },
  { fr: "Je suis [toujours] en retard.", de: 'Ich bin immer zu spät.', tip: 'toujours = immer (auch: immer noch)' },
  { fr: "Je ne bois [jamais] de café.", de: 'Ich trinke nie Kaffee.', tip: 'ne … jamais = nie' },
  { fr: "Je ne travaille [plus] ici.", de: 'Ich arbeite nicht mehr hier.', tip: 'ne … plus = nicht mehr' },
  { fr: "On se voit [souvent].", de: 'Wir sehen uns oft.', tip: 'souvent = oft' },
  { fr: "[Parfois], je mange au restaurant.", de: 'Manchmal esse ich im Restaurant.', tip: 'parfois = manchmal', or: ['Des fois', 'Quelquefois'] },
  { fr: "J'arrive [tout de suite].", de: 'Ich komme sofort.', tip: 'tout de suite = sofort' },
  { fr: "Je suis là [depuis] deux jours.", de: 'Ich bin seit zwei Tagen hier.', tip: 'depuis = seit (mit Präsens)' },
  { fr: "Je dois partir [maintenant].", de: 'Ich muss jetzt gehen.', tip: 'maintenant = jetzt' },
  { fr: "À [bientôt] !", de: 'Bis bald!', tip: 'bientôt = bald' },

  // --- reagieren und mitreden ---
  { fr: "Moi [aussi], j'aime bien.", de: 'Ich mag das auch.', tip: 'moi aussi = ich auch' },
  { fr: "Moi [non plus], je ne comprends pas.", de: 'Ich verstehe das auch nicht.', tip: 'non plus = auch nicht' },
  { fr: "[Peut-être], je ne suis pas sûr.", de: 'Vielleicht, ich bin nicht sicher.', tip: 'peut-être = vielleicht', alt: ['Peut-être, je ne suis pas sûre.'] },
  { fr: "Ça [dépend].", de: 'Das kommt darauf an.', tip: 'ça dépend = es kommt darauf an' },
  { fr: "Ça [me] va.", de: 'Das passt mir.', tip: 'ça me va = das passt mir' },
  { fr: "Je n'ai [rien] compris.", de: 'Ich habe nichts verstanden.', tip: 'ne … rien = nichts' },
  { fr: "Je ne connais [personne] ici.", de: 'Ich kenne hier niemanden.', tip: 'ne … personne = niemand', alt: ['Ici, je ne connais personne.'] },
  { fr: "Tu veux [quelque chose] à boire ?", de: 'Willst du etwas zu trinken?', tip: 'quelque chose = etwas' },
  { fr: "Il y a [quelqu'un] ?", de: 'Ist jemand da?', tip: "quelqu'un = jemand" },
  { fr: "Tu peux répéter, [s'il te plaît] ?", de: 'Kannst du das bitte wiederholen?', tip: "s'il te plaît = bitte (per du)" },
  { fr: "[Pourquoi] tu ne viens pas ?", de: 'Warum kommst du nicht?', tip: 'pourquoi = warum', alt: ['Pourquoi est-ce que tu ne viens pas ?', 'Pourquoi ne viens-tu pas ?'] },
  { fr: "[Comment] ça marche ?", de: 'Wie funktioniert das?', tip: 'comment = wie', alt: ['Ça marche comment ?'] },
  { fr: "On [y] va ?", de: 'Gehen wir?', tip: 'y = dorthin; on y va = gehen wir / los geht’s' },
  { fr: "J'[en] veux bien un peu.", de: 'Ich möchte gern ein bisschen davon.', tip: 'en = davon' },
  { fr: "Il reste [seulement] deux places.", de: 'Es sind nur zwei Plätze übrig.', tip: 'seulement = nur', or: ['juste'] },
  { fr: "Je voudrais [juste] un café.", de: 'Ich möchte nur einen Kaffee.', tip: 'juste = nur / bloß', or: ['seulement'] },
]
