// Come si fa ogni esercizio della scheda: breve = riga durante l'allenamento,
// presa = attrezzo, mani, altezza del cavo o della panca; come = posizione e movimento.

export const TECNICA = {
  "Trazioni": {
    breve: "Maniglie parallele, larghe come le spalle. Meno di 5 pulite? Pull-down con 57,5 kg.",
    presa: "Maniglie parallele larghe come le spalle, palmi uno verso l'altro.",
    come: "Se non ci sono: palmi in avanti, mani poco più larghe delle spalle. Da braccia tese tira i gomiti verso le tasche finché il mento supera le mani. Scendi in 3 secondi, gambe ferme.",
  },
  "Rematore alla macchina": {
    breve: "Presa larga a due mani, palmi in giù, petto sul cuscino.",
    presa: "Presa larga, due mani, palmi in giù. Sedile: maniglie alla parte bassa del petto.",
    come: "Petto sempre sul cuscino, gomiti a 45-60° dal busto. Tira finché i gomiti superano la schiena, fermo 1 secondo, torna piano.",
  },
  "Pullover ai cavi (braccia dritte)": {
    breve: "Barra dritta a due mani, cavo tutto in alto, busto inclinato.",
    presa: "Barra dritta, due mani larghe come le spalle, palmi in giù. Cavo tutto in alto.",
    come: "Di fronte alla torre, un passo e mezzo indietro, busto inclinato di 30-45°. Braccia quasi tese: fai un arco dalla fronte alle cosce.",
  },
  "Alzate laterali": {
    breve: "Due manubri insieme, in piedi, fino all'altezza delle spalle.",
    presa: "Un manubrio per mano, due braccia insieme, in piedi.",
    come: "Palmi verso le gambe, gomiti appena piegati, braccia un po' davanti al busto. Sali fino all'altezza delle spalle. Al cavo: un braccio alla volta, maniglia singola, cavo all'altezza della mano, metà peso.",
  },
  "Curl inclinato manubri": {
    breve: "Panca a 60°, due manubri insieme, palmi in su.",
    presa: "Schienale a 60°. Un manubrio per mano, due braccia insieme, palmi in su.",
    come: "Schiena e testa appoggiate, braccia che pendono dritte. Sali senza portare avanti i gomiti, scendi fino a braccia tese.",
  },
  "Pushdown ai cavi": {
    breve: "Barra corta a due mani, cavo tutto in alto, palmi in giù.",
    presa: "Barra corta, dritta o a V, due mani, palmi in giù. Cavo tutto in alto.",
    come: "Di fronte alla torre, mezzo passo indietro, busto appena inclinato. Gomiti fermi ai fianchi, dal petto fino a braccia tese.",
  },
  "Military press manubri": {
    breve: "Schienale a 75-80°, due manubri insieme, palmi in avanti.",
    presa: "Schienale a 75-80°. Un manubrio per mano, due braccia insieme, palmi in avanti.",
    come: "È uno scatto prima del verticale. Parti dall'altezza delle orecchie, gomiti poco davanti al busto, spingi finché le braccia sono quasi tese.",
  },
  "Panca inclinata manubri": {
    breve: "Panca a 30°. Arrivi dal military: farai 1 o 2 ripetizioni in meno di adesso.",
    presa: "Schienale a 30°. Un manubrio per mano, due braccia insieme, palmi verso i piedi.",
    come: "Di solito è il secondo scatto. Scapole strette, gomiti a 45-60° dal busto. Scendi fino ai lati del petto, spingi in alto.",
  },
  "Croci ai cavi": {
    breve: "Due maniglie, due braccia insieme, cavi all'altezza delle spalle.",
    presa: "Due maniglie singole, due braccia insieme. Cavi all'altezza delle spalle.",
    come: "Al centro, un passo avanti, un piede davanti all'altro. Gomiti un po' piegati e fermi: apri finché le mani sono in linea col petto, chiudi davanti allo sterno.",
  },
  "Estensione tricipiti sopra la testa": {
    breve: "Corda, due mani insieme, di spalle alla torre. Cavo all'altezza dei fianchi.",
    presa: "Corda, una cima per mano, palmi uno verso l'altro. Carrucola all'altezza dei fianchi, o più in basso se riesci a portare la corda dietro la testa.",
    come: "Porta le mani vicino alla testa, girati di spalle alla torre e fai un passo avanti, un piede davanti all'altro, busto inclinato e pancia stretta. Gomiti fermi vicino alle orecchie: scendi dietro la nuca in 3 secondi, poi stendi le braccia. Non inarcare la schiena. Se gomito o spalla danno fastidio, fermati.",
  },
  "Estensione sopra la testa (un braccio)": {
    breve: "Pallina del cavo, una mano, di spalle alla torre. Prima il sinistro.",
    presa: "Pallina del cavo, una mano. Carrucola tra ginocchia e fianchi, o tutta in basso.",
    come: "Prima il sinistro. Mano alla spalla, girati di spalle alla torre, gomito vicino all'orecchio, un passo avanti. Busto inclinato: 20-30° col cavo in basso, 35-50° se è più alto. Stendi dalla nuca, gomito fermo.",
  },
  "Alzate posteriori (reverse pec deck)": {
    breve: "Maniglie all'altezza delle spalle, palmi uno verso l'altro.",
    presa: "Due braccia insieme, palmi uno verso l'altro. Sedile: maniglie all'altezza delle spalle.",
    come: "Petto sul cuscino, gomiti appena piegati. Apri fino in linea con le spalle, fermo 1 secondo.",
  },
  "Rematore al cavo basso": {
    breve: "Triangolo a due mani, tira all'ombelico.",
    presa: "Triangolo a due mani, cavo in basso, da seduto.",
    come: "Palmi uno verso l'altro, ginocchia un po' piegate, busto fermo. Allungati in avanti con le spalle, poi tira all'ombelico coi gomiti stretti ai fianchi.",
  },
  "Panca piana manubri": {
    breve: "Panca a 0°, due manubri insieme. Nell'ultima serie fatti assistere.",
    presa: "Panca piatta. Un manubrio per mano, due braccia insieme, palmi verso i piedi.",
    come: "Piedi a terra, scapole strette, gomiti a 45-60° dal busto. Scendi fino ai lati del petto, spingi in alto.",
  },
  "Lat machine presa stretta": {
    breve: "Triangolo a due mani, tira alla parte alta del petto.",
    presa: "Triangolo a due mani, cavo in alto.",
    come: "Palmi uno verso l'altro, cuscini stretti sulle cosce, busto indietro di 10-20°. Da braccia tese tira fino alla parte alta del petto, gomiti verso i fianchi.",
  },
  "Curl alla panca Scott (un braccio)": {
    breve: "Un manubrio, un braccio alla volta, ascella sul bordo alto del cuscino. Prima il sinistro.",
    presa: "Un manubrio solo, una mano, palmo in su. Sedile: l'ascella appoggia sul bordo alto del cuscino.",
    come: "Prima il sinistro, poi stesso peso e stesse ripetizioni col destro. Tutto il retro del braccio sul cuscino. Scendi in 3 secondi fino a braccio quasi dritto, senza bloccare il gomito, poi sali senza slancio. Segna il peso di un manubrio.",
  },
  "Curl alla panca Scott (bilanciere EZ)": {
    breve: "Bilanciere EZ a due mani, ascelle sul bordo alto del cuscino.",
    presa: "Bilanciere EZ, due mani larghe come le spalle.",
    come: "Palmi in su. Regola il sedile finché le ascelle appoggiano sul bordo alto del cuscino. Scendi in 3 secondi fino a gomiti quasi tesi, sali senza staccare le braccia. Conta il peso come fai adesso nel curl EZ.",
  },
  "Curl a martello": {
    breve: "Due manubri insieme, in piedi, palmi uno verso l'altro.",
    presa: "Un manubrio per mano, due braccia insieme, palmi uno verso l'altro.",
    come: "In piedi, gomiti fermi ai fianchi. Sali fino alla spalla senza dondolare e senza girare i polsi, scendi fino a braccia tese.",
  },
  "Wrist curl con manubri": {
    breve: "Seduto, avambracci sulle cosce, due manubri insieme.",
    presa: "Un manubrio per mano, due braccia insieme, palmi in su.",
    come: "Seduto, avambracci sulle cosce, polsi appena fuori dalle ginocchia. Scendi aprendo un po' le dita, poi chiudi la mano e piega il polso verso di te.",
  },
  "Reverse wrist curl": {
    breve: "Stessa posizione, palmi in giù: qui si usa poco peso.",
    presa: "Un manubrio per mano, due braccia insieme, palmi in giù.",
    come: "Seduto, avambracci sulle cosce, polsi appena fuori dalle ginocchia. Alza il dorso della mano verso di te, fermo 1 secondo, torna piano. Gli avambracci non si staccano.",
  },
  "Tenuta con due manubri": {
    breve: "In piedi, un manubrio per mano, braccia lungo i fianchi.",
    presa: "Un manubrio da 20 kg per mano, palmi verso le gambe.",
    come: "In piedi, braccia lungo i fianchi, polsi dritti, spalle basse. Stringi forte per 30-40 secondi, poi posali piegando le gambe.",
  },
  "Squat": {
    breve: "Bilanciere sui trapezi, cosce almeno parallele, fermi montati.",
    presa: "Bilanciere sui trapezi, sotto il collo. Fermi poco sotto dove arriva il bilanciere.",
    come: "Mani poco oltre le spalle, piedi larghi come le spalle, punte in fuori di 15-30°. Scendi finché l'anca è all'altezza del ginocchio, sali spingendo con tutto il piede.",
  },
  "Stacco rumeno": {
    breve: "Mani larghe come le spalle, giù fino a poco sotto le ginocchia.",
    presa: "Bilanciere a due mani, palmi verso di te.",
    come: "Mani larghe come le spalle, piedi come i fianchi, ginocchia poco piegate. Porta indietro il sedere col bilanciere contro le gambe, fino a poco sotto le ginocchia, schiena dritta.",
  },
  "Leg press": {
    breve: "Piedi a metà pedana, ginocchia fino a 90°.",
    presa: "Due gambe insieme, piedi a metà pedana.",
    come: "Piedi larghi come le spalle, punte poco in fuori. Scendi fino a ginocchia a 90° o poco più, sedere incollato al sedile. Sali senza bloccare le ginocchia.",
  },
  "Leg curl": {
    breve: "Due gambe insieme, rullo poco sopra i talloni.",
    presa: "Due gambe insieme. Rullo poco sopra i talloni, ginocchio in linea col perno.",
    come: "Cuscino stretto sulle cosce. Piega fino in fondo, torna in 3 secondi. Va bene anche la macchina da sdraiato.",
  },
  "Leg extension": {
    breve: "Due gambe insieme, un secondo fermo a gamba tesa.",
    presa: "Due gambe insieme. Rullo appena sopra il collo del piede, ginocchio in linea col perno.",
    come: "Stendi del tutto, fermo 1 secondo, scendi in 3 secondi.",
  },
  "Calf raise in piedi": {
    breve: "Due gambe insieme, ginocchia tese, tallone sotto il gradino.",
    presa: "Due gambe insieme. Calf machine o multipower.",
    come: "Avampiedi sul gradino, larghi come i fianchi, ginocchia tese. Tallone sotto il gradino, fermo 1 secondo, sali più che puoi.",
  },
  "Crunch ai cavi": {
    breve: "Corda a due mani, cavo tutto in alto, in ginocchio.",
    presa: "Corda, due mani ai lati della testa. Cavo tutto in alto.",
    come: "In ginocchio di fronte alla torre, mezzo metro indietro. Anche ferme: arrotola la schiena portando i gomiti verso le cosce.",
  },
  "Pulldown alla macchina (due maniglie)": {
    breve: "Una maniglia per mano, due braccia insieme, palmi uno verso l'altro. Segna il peso caricato sulla macchina, non l'assistenza.",
    presa: "Due maniglie singole, due braccia insieme, palmi uno verso l'altro. Cavo in alto.",
    come: "Mani larghe come le spalle, cuscini stretti sulle cosce, busto indietro di 10-20°. Da braccia tese tira finché le mani sono ai lati del petto.",
  },
  "Rematore manubri (petto appoggiato)": {
    breve: "Panca a 30-45°, pancia in giù, due manubri insieme.",
    presa: "Schienale a 30-45°. Un manubrio per mano, due braccia insieme, palmi uno verso l'altro.",
    come: "Pancia in giù, petto sul bordo alto della panca. Da braccia tese tira i gomiti verso i fianchi finché superano la schiena, fermo 1 secondo.",
  },
  "Curl con manubrio (un braccio)": {
    breve: "In piedi, palmo in su. Prima il sinistro.",
    presa: "Un manubrio solo, una mano, palmo in su.",
    come: "In piedi. Tutte le ripetizioni col sinistro, poi col destro. Gomito fermo al fianco, sali fino alla spalla, scendi in 3 secondi fino a braccio teso.",
  },
  "Pushdown con la corda": {
    breve: "Corda a due mani, cavo tutto in alto.",
    presa: "Corda, due mani insieme, palmi uno verso l'altro. Cavo tutto in alto.",
    come: "Di fronte alla torre, mezzo passo indietro, busto appena inclinato. Gomiti fermi ai fianchi, stendi del tutto e in fondo apri un po' la corda.",
  },
  "Spinte per le spalle (presa neutra)": {
    breve: "Schienale a 75-80°, due manubri insieme, palmi uno verso l'altro.",
    presa: "Schienale a 75-80°. Un manubrio per mano, due braccia insieme, palmi uno verso l'altro.",
    come: "È uno scatto prima del verticale. Parti dall'altezza delle orecchie, gomiti davanti al busto, spingi finché le braccia sono quasi tese.",
  },
  "Panca inclinata manubri (presa semi-neutra)": {
    breve: "Panca a 30°, due manubri insieme, girati di 45°.",
    presa: "Schienale a 30°. Un manubrio per mano, due braccia insieme, girati di 45°.",
    come: "Girati di 45° vuol dire a metà tra palmi verso i piedi e palmi che si guardano. Scapole strette, gomiti a 45° dal busto. Scendi ai lati del petto, spingi in alto.",
  },
  "Estensione incrociata al cavo (un braccio)": {
    breve: "Maniglia singola, cavo tutto in alto dal lato opposto. Prima il sinistro.",
    presa: "Maniglia singola, una mano, cavo tutto in alto.",
    come: "Prima il sinistro. Di fianco alla torre: se lavora il sinistro, la torre è alla tua destra. Gomito fermo a una spanna dal fianco. Dalla spalla opposta stendi in basso e in fuori.",
  },
  "Panca piana manubri (presa semi-neutra)": {
    breve: "Panca a 0°, manubri girati di 45°. Nell'ultima serie fatti assistere.",
    presa: "Panca piatta. Un manubrio per mano, due braccia insieme, girati di 45°.",
    come: "A metà tra palmi verso i piedi e palmi che si guardano. Gomiti a 45° dal busto, scendi ai lati del petto.",
  },
  "Curl al cavo basso (un braccio)": {
    breve: "Maniglia singola, cavo tutto in basso. Prima il sinistro.",
    presa: "Maniglia singola, una mano, cavo tutto in basso.",
    come: "Prima il sinistro, palmo in su. Di fronte alla torre, un passo indietro. Gomito fermo al fianco, sali fino alla spalla, scendi in 3 secondi.",
  },
  "Pushdown (un braccio)": {
    breve: "Una cima della corda, cavo tutto in alto. Prima il sinistro.",
    presa: "Una cima della corda, una mano, cavo tutto in alto.",
    come: "Prima il sinistro, palmo verso l'interno. Di fronte alla torre, mezzo passo indietro, l'altra mano sul fianco. Gomito fermo, stendi del tutto.",
  },
};
